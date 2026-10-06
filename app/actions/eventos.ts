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
import { ESTADO_META, type EstadoCode } from "@/lib/constants"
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
    participacion: row.participacion ?? [],
    costoTotal: row.costoTotal,
    costoDirecto: row.costoDirecto,
    costoIndirecto: row.costoIndirecto,
    costo2324: row.costo2324,
    costo2526: row.costo2526,
    costoDetalle: row.costoDetalle ?? { directos: {}, indirectos: {} },
    web: row.web,
    estado,
    cats: row.cats ?? [],
    primaryCat: row.primaryCat,
    descripcion: row.descripcion,
    propuesta: row.propuesta,
    // Hasta que se corra el script 005 estas columnas no existen: quedan vacías.
    propuestaAmauta: row.propuestaAmauta ?? "",
    empresas: Array.isArray(row.empresas) ? row.empresas : [],
    perfilAsistentes: row.perfilAsistentes,
    auspiciantes: row.auspiciantes,
    contacto: row.contacto ?? { nombre: "", email: "" },
    outlookLink: row.outlookLink,
    formsLink: row.formsLink,
    spLink: row.spLink,
    powerBiLink: row.powerBiLink,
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

  // Detalle de costos línea por línea → fuente de verdad del total del evento.
  // Recorremos todos los campos dir_*/ind_* presentes, sin depender de un
  // esquema fijo: cada categoría envía su propio set de líneas de costo.
  const directos: Record<string, number> = {}
  const indirectos: Record<string, number> = {}
  for (const [k, raw] of formData.entries()) {
    if (typeof k !== "string") continue
    if (k.startsWith("dir_")) {
      const v = Math.round(Number(raw) || 0)
      if (v > 0) directos[k.slice(4)] = v
    } else if (k.startsWith("ind_")) {
      const v = Math.round(Number(raw) || 0)
      if (v > 0) indirectos[k.slice(4)] = v
    }
  }
  const costoDirecto = Object.values(directos).reduce((a, b) => a + b, 0)
  const costoIndirecto = Object.values(indirectos).reduce((a, b) => a + b, 0)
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
    costoTotal,
    costoDirecto,
    costoIndirecto,
    costoDetalle: { directos, indirectos },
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
    perfilAsistentes: get("perfilAsistentes"),
    auspiciantes: get("auspiciantes"),
    // Solo los webinars envían el campo: así el resto de los eventos se guarda
    // aunque la columna todavía no exista en la base corporativa.
    contacto: {
      nombre: get("contactoNombre"),
      email: get("contactoEmail"),
      cargo: get("contactoCargo"),
    },
    outlookLink: get("outlookLink"),
    formsLink: get("formsLink"),
    spLink: get("spLink"),
    powerBiLink: get("powerBiLink"),
  }
}

type ResultadoAccion = { ok: boolean; error?: string; aviso?: string }
type DatosEvento = ReturnType<typeof parseForm>

// Si la base todavía no tiene las columnas del script 005, se guarda sin ellas.
// En eventos solo de Amauta la participación va a `propuesta` para no perderla.
const AVISO_SIN_COLUMNAS =
  "Guardado. Falta correr el script 005 en la base para guardar la empresa y la participación de Amauta por separado."

function faltanColumnasNuevas(msg: string) {
  return /empresas|propuesta_amauta/i.test(msg)
}

function sinColumnasNuevas(data: DatosEvento) {
  const { empresas, propuestaAmauta, ...resto } = data
  if (empresas.length > 0 && !empresas.includes("fyo") && propuestaAmauta) {
    resto.propuesta = propuestaAmauta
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
