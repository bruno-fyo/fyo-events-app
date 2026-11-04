import { ejecutarDax, normalizarClave, type FilaPbi } from "./client"

// Nombres del modelo de Power BI. Si en el tablero cambia algún nombre,
// alcanza con ajustarlo acá.
const TABLA_EVENTOS = "FACT_EVENTOS PRESENCIALES"
const TABLAS_GRUPO = ["Grupo Económico", "Grupo Economico"]
const TABLA_CONTACTOS = "Contactos"
export const LINEA_SERVICIO = "Granos Vendedor"

// Candidatos de columna (se comparan normalizados).
const COL = {
  idEvento: ["ID_Evento"],
  idGrupo: ["ID_GE", "IDGE", "ID_Grupo", "ID_GrupoEconomico", "ID_Grupo_Economico"],
  nombreGrupo: ["Descripcion_Grupos", "Grupo económico", "Grupo"],
  categoria: ["Categoria_Grupo"],
  linea: ["Descripcion_Lineaservicio"],
  presupuesto: ["Presupuesto"],
  real: ["Real"],
  email: ["Email", "Mail", "Correo"],
  idContacto: ["ID_Contacto", "IDContacto"],
  nombre: ["Nombre y Apellido", "NombreApellido", "Nombre"],
  puesto: ["Puesto"],
}

function valor(f: FilaPbi, candidatos: string[]): unknown {
  for (const c of candidatos) {
    const v = f[normalizarClave(c)]
    if (v !== undefined && v !== null && v !== "") return v
  }
  return undefined
}
const texto = (f: FilaPbi, c: string[]) => {
  const v = valor(f, c)
  return v === undefined ? "" : String(v).trim()
}
const numero = (f: FilaPbi, c: string[]) => {
  const n = Number(valor(f, c))
  return Number.isFinite(n) ? n : 0
}
const clave = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase()

// Las tablas de grupos y contactos son las mismas para todos los eventos:
// se cachean unos minutos para no consultar Power BI en cada apertura.
const TTL = 10 * 60 * 1000
const cache = new Map<string, { ts: number; filas: FilaPbi[] }>()

async function tablaCompleta(nombres: string[], forzar: boolean): Promise<FilaPbi[]> {
  const cacheKey = nombres[0]
  const hit = cache.get(cacheKey)
  if (!forzar && hit && Date.now() - hit.ts < TTL) return hit.filas
  let ultimoError: unknown
  for (const n of nombres) {
    try {
      const filas = await ejecutarDax(`EVALUATE '${n.replace(/'/g, "''")}'`)
      cache.set(cacheKey, { ts: Date.now(), filas })
      return filas
    } catch (e) {
      ultimoError = e
    }
  }
  throw ultimoError
}

export type Encuentro = { grupo: string; categoria: string; nombre: string; puesto: string }
export type EncuentrosData = {
  encuentros: Encuentro[]
  porCategoria: { categoria: string; grupos: number }[]
  cartera: {
    linea: string
    grupos: number
    presupuestoGrupos: number
    presupuestoTotal: number
    realGrupos: number
    realTotal: number
  }
  actualizadoAt: string
}

export async function obtenerEncuentros(idEvento: number, forzar = false): Promise<EncuentrosData> {
  const t = `'${TABLA_EVENTOS}'`
  const [filasEvento, grupos, contactos] = await Promise.all([
    ejecutarDax(`EVALUATE FILTER(${t}, ${t}[ID_Evento] & "" = "${Math.trunc(idEvento)}")`),
    tablaCompleta(TABLAS_GRUPO, forzar),
    tablaCompleta([TABLA_CONTACTOS], forzar),
  ])

  // Índices de grupos: datos generales (cualquier línea) y montos de la línea elegida.
  type InfoGrupo = { id: string; nombre: string; categoria: string; presupuesto: number; real: number }
  const porId = new Map<string, InfoGrupo>()
  const porNombre = new Map<string, InfoGrupo>()
  let presupuestoTotal = 0
  let realTotal = 0
  for (const g of grupos) {
    const id = texto(g, COL.idGrupo)
    const nombre = texto(g, COL.nombreGrupo)
    const k = id || clave(nombre)
    if (!k) continue
    const info = porId.get(k) ?? { id, nombre, categoria: texto(g, COL.categoria), presupuesto: 0, real: 0 }
    if (!info.categoria) info.categoria = texto(g, COL.categoria)
    if (clave(texto(g, COL.linea)) === clave(LINEA_SERVICIO)) {
      const p = numero(g, COL.presupuesto)
      const r = numero(g, COL.real)
      info.presupuesto += p
      info.real += r
      presupuestoTotal += p
      realTotal += r
    }
    porId.set(k, info)
    if (nombre) porNombre.set(clave(nombre), info)
  }

  const contactoPorEmail = new Map<string, FilaPbi>()
  const contactoPorId = new Map<string, FilaPbi>()
  for (const c of contactos) {
    const email = clave(texto(c, COL.email))
    const id = texto(c, COL.idContacto)
    if (email) contactoPorEmail.set(email, c)
    if (id) contactoPorId.set(id, c)
  }

  const encuentros: Encuentro[] = []
  const gruposDelEvento = new Map<string, InfoGrupo>()
  const vistos = new Set<string>()
  for (const f of filasEvento) {
    const idGe = texto(f, COL.idGrupo)
    const nombreGe = texto(f, COL.nombreGrupo)
    const g = (idGe && porId.get(idGe)) || (nombreGe && porNombre.get(clave(nombreGe))) || null
    const grupo = g?.nombre || nombreGe
    if (!grupo) continue
    const c =
      contactoPorEmail.get(clave(texto(f, COL.email))) ?? contactoPorId.get(texto(f, COL.idContacto))
    const nombre = (c && texto(c, COL.nombre)) || texto(f, COL.nombre)
    const puesto = (c && texto(c, COL.puesto)) || texto(f, COL.puesto)
    const k = `${clave(grupo)}|${clave(nombre)}`
    if (vistos.has(k)) continue
    vistos.add(k)
    encuentros.push({ grupo, categoria: g?.categoria || "Sin categoría", nombre, puesto })
    gruposDelEvento.set(clave(grupo), g ?? { id: "", nombre: grupo, categoria: "Sin categoría", presupuesto: 0, real: 0 })
  }
  encuentros.sort((a, b) => a.grupo.localeCompare(b.grupo, "es") || a.nombre.localeCompare(b.nombre, "es"))

  const cats = new Map<string, number>()
  for (const g of gruposDelEvento.values()) {
    const cat = g.categoria || "Sin categoría"
    cats.set(cat, (cats.get(cat) ?? 0) + 1)
  }
  const unicos = [...gruposDelEvento.values()]

  return {
    encuentros,
    porCategoria: [...cats].map(([categoria, n]) => ({ categoria, grupos: n })).sort((a, b) => b.grupos - a.grupos),
    cartera: {
      linea: LINEA_SERVICIO,
      grupos: unicos.length,
      presupuestoGrupos: unicos.reduce((s, g) => s + g.presupuesto, 0),
      presupuestoTotal,
      realGrupos: unicos.reduce((s, g) => s + g.real, 0),
      realTotal,
    },
    actualizadoAt: new Date().toISOString(),
  }
}
