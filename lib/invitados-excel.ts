import * as XLSX from "xlsx"
import { CONFIRMADO_VACIO, normalizarTexto, type Colaborador, type Confirmado } from "@/lib/invitacion-html"

const MAX_FILAS = 5000

type Campo = keyof Confirmado | "email" | "apellido" | "confirmacion"

// Encabezados exactos (sin tildes ni mayúsculas) de la planilla de invitados.
// Solo se lee la columna cuyo título coincide completo, nunca por aproximación.
const ENCABEZADOS: [Campo, string[]][] = [
  ["grupo", ["grupo economico"]],
  ["desarrollo", ["desarrollo comercial"]],
  ["categoria", ["categoria"]],
  ["actividad", ["actividad"]],
  ["asesor", ["asesor comercial", "asesor"]],
  ["nombre", ["nombre y apellido", "nombre"]],
  ["apellido", ["apellido"]],
  ["posicion", ["posicion"]],
  ["email", ["email", "mail", "correo"]],
  ["confirmacion", ["confirmacion"]],
]

type Fila = Partial<Record<Campo, string>>

function mapearColumnas(encabezados: string[]): Map<Campo, number> {
  const norm = encabezados.map((h) => normalizarTexto(h).trim())
  const mapa = new Map<Campo, number>()
  for (const [campo, nombres] of ENCABEZADOS) {
    const idx = norm.findIndex((h) => nombres.includes(h))
    if (idx >= 0) mapa.set(campo, idx)
  }
  return mapa
}

// Los Excel con formato aplicado a columnas enteras declaran rangos de cientos de
// miles de filas vacías; leerlos así congela el navegador. Se recorta el rango a
// las celdas que realmente tienen datos.
function matrizDeHoja(hoja: XLSX.WorkSheet | undefined): string[][] {
  if (!hoja) return []
  let maxR = -1
  let maxC = -1
  for (const ref of Object.keys(hoja)) {
    if (ref.startsWith("!")) continue
    const celda = hoja[ref] as XLSX.CellObject
    if (celda?.v == null || celda.v === "") continue
    const { r, c } = XLSX.utils.decode_cell(ref)
    if (r > maxR) maxR = r
    if (c > maxC) maxC = c
  }
  if (maxR < 0) return []
  return XLSX.utils.sheet_to_json<string[]>(hoja, {
    header: 1,
    raw: false,
    defval: "",
    range: { s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } },
  })
}

// Elige la hoja y la fila de encabezado que mejor coinciden con las columnas
// esperadas (puede haber títulos arriba del encabezado).
// Toma la primera hoja (en orden) cuyo encabezado tenga la columna "Confirmación".
function leerFilas(libro: XLSX.WorkBook): { filas: Fila[]; tieneConfirmacion: boolean } {
  for (const nombreHoja of libro.SheetNames) {
    if (esHojaColaboradores(nombreHoja)) continue
    const matriz = matrizDeHoja(libro.Sheets[nombreHoja])
    for (let r = 0; r < Math.min(15, matriz.length); r++) {
      const mapa = mapearColumnas((matriz[r] ?? []).map(String))
      if (!mapa.has("confirmacion")) continue
      const filas = matriz
        .slice(r + 1)
        .map((fila) => {
          const o: Fila = {}
          mapa.forEach((col, campo) => {
            o[campo] = String(fila[col] ?? "").replace(/\s+/g, " ").trim()
          })
          return o
        })
        .filter((o) => o.grupo || o.nombre)
      return { filas, tieneConfirmacion: true }
    }
  }
  return { filas: [], tieneConfirmacion: false }
}

// "Si", "Sí", "SI", "Si, confirmó al comercial"… cuentan; vacío, "No" u otros textos no.
function esSi(valor: string): boolean {
  return /^(si|x)\b/.test(normalizarTexto(valor).trim())
}

// Hoja con el equipo propio que va al evento (pestaña "fyo", "amauta" o "colaboradores").
function esHojaColaboradores(nombre: string): boolean {
  const n = normalizarTexto(nombre)
  return n === "fyo" || n === "amauta" || n.includes("colaborador")
}

function leerColaboradores(libro: XLSX.WorkBook): Colaborador[] {
  const hoja = libro.SheetNames.find(esHojaColaboradores)
  if (!hoja) return []
  const matriz = matrizDeHoja(libro.Sheets[hoja])

  for (let r = 0; r < Math.min(15, matriz.length); r++) {
    const enc = (matriz[r] ?? []).map((h) => normalizarTexto(String(h)).trim())
    const col = (...nombres: string[]) => enc.findIndex((h) => nombres.includes(h))
    const iNombre = col("colaborador", "nombre y apellido", "nombre")
    if (iNombre < 0) continue
    const iApellido = col("apellido")
    const iArea = col("area")
    const iDisertante = col("disertante")
    const iConf = col("confirmacion")

    const vistos = new Set<string>()
    const lista: Colaborador[] = []
    for (const fila of matriz.slice(r + 1)) {
      const celda = (i: number) => (i >= 0 ? String(fila[i] ?? "").replace(/\s+/g, " ").trim() : "")
      const nombre = [celda(iNombre), celda(iApellido)].filter(Boolean).join(" ").trim()
      if (!nombre) continue
      if (iConf >= 0 && !esSi(celda(iConf))) continue
      const clave = normalizarTexto(nombre)
      if (vistos.has(clave)) continue
      vistos.add(clave)
      lista.push({ area: celda(iArea), nombre, disertante: esSi(celda(iDisertante)) })
    }
    return lista
  }
  return []
}

export type LecturaListado = {
  confirmados: Confirmado[]
  colaboradores: Colaborador[]
  totalInvitados: number
  tieneConfirmacion: boolean
}

// Del Excel de invitados toma solo las filas con "Si" en la columna Confirmación.
export function confirmadosDelListado(datos: ArrayBuffer): LecturaListado {
  // sheetRows corta el parseo del XML: los Excel de SharePoint con formato en
  // columnas enteras declaran ~1M de filas y sin tope el navegador se congela.
  const libro = XLSX.read(datos, {
    type: "array",
    sheetRows: MAX_FILAS,
    cellStyles: false,
    cellFormula: false,
    cellHTML: false,
    bookVBA: false,
  })
  const { filas, tieneConfirmacion } = leerFilas(libro)
  const vistos = new Set<string>()
  const confirmados: Confirmado[] = []

  for (const f of filas) {
    if (!esSi(f.confirmacion ?? "")) continue
    const c: Confirmado = {
      ...CONFIRMADO_VACIO,
      grupo: f.grupo ?? "",
      desarrollo: f.desarrollo ?? "",
      categoria: f.categoria ?? "",
      actividad: f.actividad ?? "",
      asesor: f.asesor ?? "",
      nombre: [f.nombre, f.apellido].filter(Boolean).join(" ").trim(),
      posicion: f.posicion ?? "",
    }
    if (!c.grupo && !c.nombre) continue
    const clave = f.email?.toLowerCase() || `${normalizarTexto(c.nombre)}|${normalizarTexto(c.grupo)}`
    if (vistos.has(clave)) continue
    vistos.add(clave)
    confirmados.push(c)
  }

  return {
    confirmados,
    colaboradores: leerColaboradores(libro),
    totalInvitados: filas.filter((f) => f.grupo || f.nombre).length,
    tieneConfirmacion,
  }
}
