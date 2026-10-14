"use server"

import { db } from "@/lib/db"
import {
  eventos as eventosTable,
  type EventoRow,
  type DiaEvento,
} from "@/lib/db/schema"
import {
  supabaseAdmin,
  usaSupabaseRest,
  toSnakeRow,
  toCamelRow,
} from "@/lib/db/supabase"
import { asc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import type { Evento } from "@/lib/eventos-data"
import { ESTADO_META, normalizarParticipacion, type EstadoCode } from "@/lib/constants"
import type { CostoDetalle, Comunicaciones, ComunicacionLinks } from "@/lib/db/schema"
import { getSesionConPermisos } from "@/lib/auth/permisos"

const SIN_PERMISO = { ok: false, error: "No tenés permiso para modificar eventos." }

async function puedeAdministrar() {
  const sesion = await getSesionConPermisos()
  return Boolean(sesion?.permisos.administrar)
}

// Los costos no deben llegar al navegador de quien no tiene acceso a verlos.
function sinCostos(e: Evento): Evento {
  return {
    ...e,
    costoTotal: 0,
    costoDirecto: 0,
    costoIndirecto: 0,
    costo2324: 0,
    costo2526: 0,
    costoDetalle: { directos: {}, indirectos: {} },
    costoDetalleAmauta: { directos: {}, indirectos: {} },
  }
}

function rowToEvento(row: EventoRow): Evento {
  const estado: EstadoCode =
    (row.estado as EstadoCode) in ESTADO_META
      ? (row.estado as EstadoCode)
      : "planned"
  return {
    id: row.id,
    nombre: row.nombre,
    nombreCorto: row.nombreCorto,
    fecha: row.fecha,
    fechaInicio: row.fechaInicio,
    fechaFin: row.fechaFin,
    dias: row.dias ?? [],
    mes: row.mes,
    ejercicio: row.ejercicio,
    ejercicioCostos: row.ejercicioCostos || row.ejercicio,
    horario: row.horario,
    horaInicio: row.horaInicio,
    horaFin: row.horaFin,
    ubicacion: row.ubicacion,
    tipoAccion: row.tipoAccion,
    participacion: normalizarParticipacion(row.participacion ?? []),
    // Hasta que se corra el script 006 estas columnas no existen: quedan vacías.
    participacionAmauta: normalizarParticipacion(
      Array.isArray(row.participacionAmauta) ? row.participacionAmauta : [],
    ),
    costoTotal: row.costoTotal,
    costoDirecto: row.costoDirecto,
    costoIndirecto: row.costoIndirecto,
    costo2324: row.costo2324,
    costo2526: row.costo2526,
    costoDetalle: row.costoDetalle ?? { directos: {}, indirectos: {} },
    costoDetalleAmauta: row.costoDetalleAmauta ?? { directos: {}, indirectos: {} },
    web: row.web,
    estado,
    cats: row.cats ?? [],
    primaryCat: row.primaryCat,
    descripcion: row.descripcion,
    propuesta: row.propuesta,
    // Hasta que se corra el script 005 estas columnas no existen: quedan vacías.
    propuestaAmauta: row.propuestaAmauta ?? "",
    empresas: Array.isArray(row.empresas) ? row.empresas : [],
    // Hasta que se corra el script 007 la columna no existe: queda vacía.
    subtipo: row.subtipo ?? "",
    // Hasta que se corra el script 010 la columna no existe: queda vacía.
    provincia: row.provincia ?? "",
    perfilAsistentes: row.perfilAsistentes,
    auspiciantes: row.auspiciantes,
    contacto: row.contacto ?? { nombre: "", email: "" },
    // Hasta que se corra el script 008 la columna no existe: queda vacía.
    contactoAmauta: row.contactoAmauta ?? { nombre: "", email: "" },
    outlookLink: row.outlookLink,
    formsLink: row.formsLink,
    spLink: row.spLink,
    powerBiLink: row.powerBiLink,
    // Hasta que se corra el script 009 la columna no existe: queda vacía.
    comunicaciones: parseComunicaciones(row.comunicaciones),
    leads: row.leads ?? [],
    encuestasRespuestas: row.encuestasRespuestas ?? [],
    orden: row.orden,
  }
}

export async function getEventos(): Promise<Evento[]> {
  const sesion = await getSesionConPermisos()
  if (!sesion) return []
  const eventos = await leerEventos()
  return sesion.permisos.verCostos ? eventos : eventos.map(sinCostos)
}

async function leerEventos(): Promise<Evento[]> {
  // Vía API REST de Supabase (base corporativa).
  if (usaSupabaseRest && supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from("eventos")
      .select("*")
      // Orden cronológico: por fecha de inicio (los sin fecha, al final).
      .order("fecha_inicio", { ascending: true, nullsFirst: false })
      .order("id", { ascending: true })
    if (error) throw new Error(`Supabase getEventos: ${error.message}`)
    return (data ?? []).map((r) =>
      rowToEvento(toCamelRow(r) as unknown as EventoRow),
    )
  }

  // Respaldo: Drizzle/Neon (base del preview de v0).
  const rows = await db
    .select()
    .from(eventosTable)
    // Orden cronológico automático: por fecha de inicio (los sin fecha, al final).
    .orderBy(asc(eventosTable.fechaInicio), asc(eventosTable.id))
  return rows.map(rowToEvento)
}

// Deriva "YYYY-MM" y ejercicio ("25-26") a partir de la fecha de inicio.
function derivarMesEjercicio(fechaInicio: string) {
  if (!fechaInicio) return { mes: "", ejercicio: "25-26" }
  const [yStr, mStr] = fechaInicio.split("-")
  const year = Number(yStr)
  const month = Number(mStr)
  const mes = `${yStr}-${mStr}`
  // Ejercicio agropecuario: Oct → Sep. Oct-Dic pertenece al año en curso.
  const startYear = month >= 10 ? year : year - 1
  const ejercicio = `${String(startYear).slice(2)}-${String(startYear + 1).slice(2)}`
  return { mes, ejercicio }
}

function splitList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

const MES_ES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

// Texto de visualización a partir de fecha inicio/fin.
// "4 al 8 Oct 2025", "10 Mar 2026", "28 Feb al 3 Mar 2026".
function fechaDisplay(inicio: string, fin: string): string {
  if (!inicio) return ""
  const [y1, m1, d1] = inicio.split("-").map(Number)
  const iniTxt = `${d1} ${MES_ES[m1 - 1]} ${y1}`
  if (!fin || fin === inicio) return iniTxt
  const [y2, m2, d2] = fin.split("-").map(Number)
  if (y1 === y2 && m1 === m2) return `${d1} al ${d2} ${MES_ES[m1 - 1]} ${y1}`
  if (y1 === y2) return `${d1} ${MES_ES[m1 - 1]} al ${d2} ${MES_ES[m2 - 1]} ${y1}`
  return `${d1} ${MES_ES[m1 - 1]} ${y1} al ${d2} ${MES_ES[m2 - 1]} ${y2}`
}

// Texto de horario a partir de hora inicio/fin. "09:00 a 18:00 h".
function horarioDisplay(ini: string, fin: string): string {
  if (ini && fin) return `${ini} a ${fin} h`
  if (ini) return `Desde ${ini} h`
  return ""
}

function parseDias(raw: string): DiaEvento[] {
  let arr: unknown[] = []
  try {
    const parsed = JSON.parse(raw || "[]")
    if (Array.isArray(parsed)) arr = parsed
  } catch {
    arr = []
  }
  return arr
    .map((d) => d as Record<string, unknown>)
    .filter((d) => d && typeof d.fecha === "string" && d.fecha)
    .map((d) => ({
      fecha: String(d.fecha),
      horaInicio: typeof d.horaInicio === "string" ? d.horaInicio : "",
      horaFin: typeof d.horaFin === "string" ? d.horaFin : "",
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}

function sumar(r: Record<string, number>) {
  return Object.values(r).reduce((a, b) => a + b, 0)
}

function parseLineas(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!raw || typeof raw !== "object") return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Math.round(Number(v) || 0)
    if (n > 0) out[k] = n
  }
  return out
}

function parseCostoDetalle(raw: string): CostoDetalle {
  try {
    const p = JSON.parse(raw || "{}") as Record<string, unknown>
    return { directos: parseLineas(p.directos), indirectos: parseLineas(p.indirectos) }
  } catch {
    return { directos: {}, indirectos: {} }
  }
}

function linksDe(raw: unknown): ComunicacionLinks {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
  const url = (v: unknown) => {
    const t = typeof v === "string" ? v.trim() : ""
    return /^https?:\/\//i.test(t) ? t : ""
  }
  // Los eventos cargados antes tenían placas / flyers / redes / prensa por separado.
  return {
    carpeta: url(o.carpeta) || url(o.placas) || url(o.flyers) || url(o.redes) || url(o.prensa),
  }
}

function parseComunicaciones(raw: unknown): Comunicaciones {
  let o: unknown = raw
  if (typeof raw === "string") {
    try {
      o = JSON.parse(raw || "{}")
    } catch {
      o = {}
    }
  }
  const r = o && typeof o === "object" ? (o as Record<string, unknown>) : {}
  return { fyo: linksDe(r.fyo), amauta: linksDe(r.amauta) }
}

function parseForm(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "").trim()
  const num = (k: string) => Math.round(Number(formData.get(k) ?? 0)) || 0

  // Cronograma día por día → fuente de verdad de fechas y horarios.
  const dias = parseDias(get("dias"))
  const fechaInicio = dias[0]?.fecha ?? ""
  const fechaFin = dias.length > 1 ? dias[dias.length - 1].fecha : ""
  const horaInicio = dias[0]?.horaInicio ?? ""
  const horaFin = dias[0]?.horaFin ?? ""
  const { mes, ejercicio } = derivarMesEjercicio(fechaInicio)
  const ejercicioCostos = get("ejercicioCostos") || ejercicio

  // Detalle de costos de cada empresa → fuente de verdad del total del evento.
  const costoDetalle = parseCostoDetalle(get("costoDetalleFyo"))
  const costoDetalleAmauta = parseCostoDetalle(get("costoDetalleAmauta"))
  const costoDirecto = sumar(costoDetalle.directos) + sumar(costoDetalleAmauta.directos)
  const costoIndirecto = sumar(costoDetalle.indirectos) + sumar(costoDetalleAmauta.indirectos)
  const totalDetalle = costoDirecto + costoIndirecto
  // Si aún no se cargó el detalle, conserva el total previo del evento.
  const costoTotal = totalDetalle > 0 ? totalDetalle : num("costoTotalPrev")

  return {
    nombre: get("nombre"),
    nombreCorto: null,
    fecha: fechaDisplay(fechaInicio, fechaFin),
    fechaInicio: fechaInicio === "" ? null : fechaInicio,
    fechaFin: fechaFin === "" ? null : fechaFin,
    dias,
    mes,
    ejercicio,
    ejercicioCostos,
    horario: horarioDisplay(horaInicio, horaFin),
    horaInicio,
    horaFin,
    ubicacion: get("ubicacion"),
    tipoAccion: get("tipoAccion"),
    participacion: splitList(get("participacion")),
    participacionAmauta: splitList(get("participacionAmauta")),
    costoTotal,
    costoDirecto,
    costoIndirecto,
    costoDetalle,
    costoDetalleAmauta,
    web: get("web"),
    estado: get("estado") || "planned",
    cats: (() => {
      const lista = splitList(get("cats"))
      if (lista.length > 0) return lista
      return get("primaryCat") ? [get("primaryCat")] : []
    })(),
    primaryCat: get("primaryCat"),
    descripcion: get("descripcion"),
    propuesta: get("propuesta"),
    propuestaAmauta: get("propuestaAmauta"),
    empresas: splitList(get("empresas")).filter((x) => x === "fyo" || x === "amauta"),
    subtipo: get("subtipo"),
    provincia: splitList(get("empresas")).includes("amauta") ? get("provincia") : "",
    perfilAsistentes: get("perfilAsistentes"),
    auspiciantes: get("auspiciantes"),
    // Solo los webinars envían el campo: así el resto de los eventos se guarda
    // aunque la columna todavía no exista en la base corporativa.
    contacto: {
      nombre: get("contactoNombre"),
      email: get("contactoEmail"),
      cargo: get("contactoCargo"),
    },
    contactoAmauta: {
      nombre: get("contactoAmautaNombre"),
      email: get("contactoAmautaEmail"),
      cargo: get("contactoAmautaCargo"),
    },
    outlookLink: get("outlookLink"),
    formsLink: get("formsLink"),
    spLink: get("spLink"),
    powerBiLink: get("powerBiLink"),
    comunicaciones: (() => {
      const c = parseComunicaciones(get("comunicaciones"))
      const emps = splitList(get("empresas"))
      if (!emps.includes("fyo")) c.fyo = linksDe({})
      if (!emps.includes("amauta")) c.amauta = linksDe({})
      return c
    })(),
  }
}

type ResultadoAccion = { ok: boolean; error?: string; aviso?: string }
type DatosEvento = ReturnType<typeof parseForm>

// Si la base todavía no tiene las columnas del script 005, se guarda sin ellas.
// En eventos solo de Amauta la participación va a `propuesta` para no perderla.
const AVISO_SIN_COLUMNAS =
  "Guardado. Faltan correr los scripts 005 a 010 en la base para guardar la información de Amauta, el tipo/localidad, los links de comunicaciones y la provincia."

function faltanColumnasNuevas(msg: string) {
  return /empresas|propuesta_amauta|participacion_amauta|costo_detalle_amauta|subtipo|contacto_amauta|comunicaciones|provincia/i.test(msg)
}

// Sin las columnas nuevas, en eventos solo de Amauta su info va a los campos generales.
function sinColumnasNuevas(data: DatosEvento) {
  const {
    empresas,
    propuestaAmauta,
    participacionAmauta,
    costoDetalleAmauta,
    contactoAmauta,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    subtipo,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    comunicaciones,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    provincia,
    ...resto
  } = data
  const soloAmauta = empresas.length > 0 && !empresas.includes("fyo")
  if (soloAmauta) {
    if (propuestaAmauta) resto.propuesta = propuestaAmauta
    if (contactoAmauta.nombre || contactoAmauta.email) resto.contacto = contactoAmauta
    resto.participacion = participacionAmauta
    resto.costoDetalle = costoDetalleAmauta
  } else {
    // Los costos de Amauta no se pueden guardar todavía: el total queda solo con fyo.
    resto.costoDirecto = sumar(resto.costoDetalle.directos)
    resto.costoIndirecto = sumar(resto.costoDetalle.indirectos)
    const total = resto.costoDirecto + resto.costoIndirecto
    if (total > 0) resto.costoTotal = total
  }
  return resto
}

function normalizar(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
}

export async function createEvento(formData: FormData): Promise<ResultadoAccion> {
  if (!(await puedeAdministrar())) return SIN_PERMISO
  const data = parseForm(formData)
  if (!data.nombre) return { ok: false, error: "El nombre es obligatorio." }

  if (!data.primaryCat && data.cats.length > 0) data.primaryCat = data.cats[0]

  // fyo y Amauta comparten la base: un mismo evento se carga una sola vez.
  const existentes = await leerEventos()
  const duplicado = existentes.find(
    (e) =>
      normalizar(e.nombre) === normalizar(data.nombre) &&
      (e.fechaInicio ?? "") === (data.fechaInicio ?? ""),
  )
  if (duplicado) {
    return {
      ok: false,
      error: `"${duplicado.nombre}" ya está cargado para esa fecha. Editalo y marcá las dos empresas en lugar de crearlo de nuevo.`,
    }
  }

  if (usaSupabaseRest && supabaseAdmin) {
    let { error } = await supabaseAdmin
      .from("eventos")
      .insert(toSnakeRow(data))
    if (error && faltanColumnasNuevas(error.message)) {
      ;({ error } = await supabaseAdmin
        .from("eventos")
        .insert(toSnakeRow(sinColumnasNuevas(data))))
      if (!error) {
        revalidatePath("/")
        revalidatePath("/admin")
        return { ok: true, aviso: AVISO_SIN_COLUMNAS }
      }
    }
    if (error) return { ok: false, error: error.message }
  } else {
    await db.insert(eventosTable).values(data)
  }
  revalidatePath("/")
  revalidatePath("/admin")
  return { ok: true }
}

export async function updateEvento(
  id: number,
  formData: FormData,
): Promise<ResultadoAccion> {
  if (!(await puedeAdministrar())) return SIN_PERMISO
  const data = parseForm(formData)
  if (!data.nombre) return { ok: false, error: "El nombre es obligatorio." }
  if (!data.primaryCat && data.cats.length > 0) data.primaryCat = data.cats[0]

  if (usaSupabaseRest && supabaseAdmin) {
    const updatedAt = new Date().toISOString()
    let { error } = await supabaseAdmin
      .from("eventos")
      .update(toSnakeRow({ ...data, updatedAt }))
      .eq("id", id)
    if (error && faltanColumnasNuevas(error.message)) {
      ;({ error } = await supabaseAdmin
        .from("eventos")
        .update(toSnakeRow({ ...sinColumnasNuevas(data), updatedAt }))
        .eq("id", id))
      if (!error) {
        revalidatePath("/")
        revalidatePath("/admin")
        return { ok: true, aviso: AVISO_SIN_COLUMNAS }
      }
    }
    if (error) return { ok: false, error: error.message }
  } else {
    await db
      .update(eventosTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(eventosTable.id, id))
  }
  revalidatePath("/")
  revalidatePath("/admin")
  return { ok: true }
}

export async function deleteEvento(id: number): Promise<ResultadoAccion> {
  if (!(await puedeAdministrar())) return SIN_PERMISO
  if (usaSupabaseRest && supabaseAdmin) {
    const { error } = await supabaseAdmin.from("eventos").delete().eq("id", id)
    if (error) return { ok: false, error: error.message }
  } else {
    await db.delete(eventosTable).where(eq(eventosTable.id, id))
  }
  revalidatePath("/")
  revalidatePath("/admin")
  return { ok: true }
}
