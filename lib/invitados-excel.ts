import { CONFIRMADO_VACIO, normalizarTexto, type Confirmado } from "@/lib/invitacion-html"

type Campo = keyof Confirmado | "email" | "apellido"

// Orden de detección: los campos más específicos primero, así "cliente" no se
// queda con la columna del asesor ni "nombre" con "nombre y apellido".
const SINONIMOS: [Campo, string[]][] = [
  ["email", ["correo", "email", "e mail", "mail"]],
  ["asesor", ["asesor", "comercial a cargo", "ejecutivo", "responsable comercial"]],
  ["desarrollo", ["desarrollo comercial", "desarrollo"]],
  ["categoria", ["categoria"]],
  ["actividad", ["actividad"]],
  ["posicion", ["posicion", "cargo", "puesto"]],
  ["nombre", ["nombre y apellido", "apellido y nombre", "nombre completo", "nombre"]],
  ["apellido", ["apellido"]],
  ["grupo", ["grupo economico", "razon social", "empresa", "compania", "cliente"]],
]

type Fila = Partial<Record<Campo, string>>

const ANONIMO = /^(anonymous|anonimo|an[oó]nimo)$/i

function mapearColumnas(encabezados: string[]): Map<Campo, number> {
  const norm = encabezados.map(normalizarTexto)
  const usadas = new Set<number>()
  const mapa = new Map<Campo, number>()
  for (const [campo, sinonimos] of SINONIMOS) {
    for (const s of sinonimos) {
      let idx = -1
      // Nos quedamos con la última coincidencia: en Forms las preguntas van
      // después de las columnas automáticas (correo / nombre de quien respondió).
      norm.forEach((h, i) => {
        if (usadas.has(i) || !h.includes(s)) return
        if (campo === "apellido" && h.includes("nombre")) return
        idx = i
      })
      if (idx >= 0) {
        mapa.set(campo, idx)
        usadas.add(idx)
        break
      }
    }
  }
  return mapa
}

async function leerFilas(file: File): Promise<Fila[]> {
  const XLSX = await import("xlsx")
  const libro = XLSX.read(await file.arrayBuffer(), { type: "array" })
  let mejor: { filas: Fila[]; puntaje: number } = { filas: [], puntaje: 0 }

  for (const nombreHoja of libro.SheetNames) {
    const matriz = XLSX.utils.sheet_to_json<string[]>(libro.Sheets[nombreHoja], {
      header: 1,
      raw: false,
      defval: "",
    })
    // El encabezado puede no estar en la primera fila (títulos arriba).
    for (let r = 0; r < Math.min(15, matriz.length); r++) {
      const mapa = mapearColumnas((matriz[r] ?? []).map(String))
      if (mapa.size <= mejor.puntaje) continue
      const filas = matriz
        .slice(r + 1)
        .map((fila) => {
          const o: Fila = {}
          mapa.forEach((col, campo) => {
            const v = String(fila[col] ?? "").trim()
            o[campo] = ANONIMO.test(v) ? "" : v
          })
          return o
        })
        .filter((o) => Object.values(o).some(Boolean))
      mejor = { filas, puntaje: mapa.size }
    }
  }
  return mejor.filas
}

const SUFIJOS = /\b(s ?a ?i ?c ?(f ?i ?a)?|s ?a ?s|s ?r ?l|s ?a|s ?c ?a|y cia|hnos|hermanos|ltda|inc)\b/g

function claveEmpresa(s: string): string {
  return normalizarTexto(s).replace(/[.@]/g, " ").replace(SUFIJOS, " ").replace(/\s+/g, " ").trim()
}

function parecido(a: string, b: string): number {
  if (!a || !b) return 0
  if (a === b) return 1
  if (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))) return 0.9
  const ta = new Set(a.split(" ").filter((t) => t.length > 2))
  const tb = new Set(b.split(" ").filter((t) => t.length > 2))
  if (!ta.size || !tb.size) return 0
  let comunes = 0
  ta.forEach((t) => tb.has(t) && comunes++)
  return comunes / Math.max(ta.size, tb.size)
}

export type ConfirmadoCruzado = Confirmado & { cruzado: boolean }

function nombreDe(f: Fila): string {
  return [f.nombre, f.apellido].filter(Boolean).join(" ").trim()
}

// Cruza las respuestas del formulario con el Excel de invitados: primero por
// mail, después por grupo económico (tolerando S.A., SRL, mayúsculas, tildes).
export async function cruzarConfirmados(
  respuestas: File,
  invitados: File | null,
): Promise<{ confirmados: ConfirmadoCruzado[]; sinCruzar: number }> {
  const filasForms = await leerFilas(respuestas)
  const filasInv = invitados ? await leerFilas(invitados) : []

  const porMail = new Map<string, Fila>()
  for (const f of filasInv) if (f.email) porMail.set(f.email.toLowerCase(), f)
  const empresas = filasInv
    .filter((f) => f.grupo)
    .map((f) => ({ clave: claveEmpresa(f.grupo ?? ""), fila: f }))

  const vistos = new Set<string>()
  const confirmados: ConfirmadoCruzado[] = []

  for (const r of filasForms) {
    const porEmail = r.email ? porMail.get(r.email.toLowerCase()) : undefined
    let match = porEmail
    if (!match && r.grupo) {
      const clave = claveEmpresa(r.grupo)
      let mejor = 0
      for (const e of empresas) {
        const p = parecido(clave, e.clave)
        if (p > mejor && p >= 0.6) {
          mejor = p
          match = e.fila
        }
      }
    }

    const c: ConfirmadoCruzado = {
      ...CONFIRMADO_VACIO,
      grupo: match?.grupo || r.grupo || "",
      desarrollo: r.desarrollo || match?.desarrollo || "",
      categoria: r.categoria || match?.categoria || "",
      actividad: r.actividad || match?.actividad || "",
      asesor: r.asesor || match?.asesor || "",
      // Nombre y posición son de la persona: del invitado solo si cruzó por mail.
      nombre: nombreDe(r) || (porEmail ? nombreDe(porEmail) : ""),
      posicion: r.posicion || porEmail?.posicion || "",
      cruzado: !!match || !invitados,
    }
    if (!c.grupo && !c.nombre) continue
    const clave = r.email?.toLowerCase() || `${normalizarTexto(c.nombre)}|${claveEmpresa(c.grupo)}`
    if (vistos.has(clave)) continue
    vistos.add(clave)
    confirmados.push(c)
  }

  confirmados.sort((a, b) => a.grupo.localeCompare(b.grupo, "es"))
  return { confirmados, sinCruzar: invitados ? confirmados.filter((c) => !c.cruzado).length : 0 }
}
