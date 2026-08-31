"use server"

import { db } from "@/lib/db"
import { eventos as eventosTable, type EventoRow } from "@/lib/db/schema"
import { asc, eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import type { Evento } from "@/lib/eventos-data"
import {
  ESTADO_META,
  type EstadoCode,
  COSTOS_DIRECTOS,
  COSTOS_INDIRECTOS,
} from "@/lib/constants"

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
    mes: row.mes,
    ejercicio: row.ejercicio,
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
  const rows = await db
    .select()
    .from(eventosTable)
    .orderBy(asc(eventosTable.orden), asc(eventosTable.id))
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

function parseForm(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "").trim()
  const num = (k: string) => Math.round(Number(formData.get(k) ?? 0)) || 0
  const fechaInicio = get("fechaInicio")
  const fechaFin = get("fechaFin")
  const horaInicio = get("horaInicio")
  const horaFin = get("horaFin")
  const { mes, ejercicio } = derivarMesEjercicio(fechaInicio)
  const nombreCorto = get("nombreCorto")

  // Detalle de costos línea por línea → fuente de verdad del total 24-25.
  const directos: Record<string, number> = {}
  const indirectos: Record<string, number> = {}
  for (const it of COSTOS_DIRECTOS) {
    const v = num(`dir_${it.key}`)
    if (v > 0) directos[it.key] = v
  }
  for (const it of COSTOS_INDIRECTOS) {
    const v = num(`ind_${it.key}`)
    if (v > 0) indirectos[it.key] = v
  }
  const costoDirecto = Object.values(directos).reduce((a, b) => a + b, 0)
  const costoIndirecto = Object.values(indirectos).reduce((a, b) => a + b, 0)
  const totalDetalle = costoDirecto + costoIndirecto
  // Si aún no se cargó el detalle, conserva el total previo del evento.
  const costoTotal = totalDetalle > 0 ? totalDetalle : num("costoTotalPrev")

  return {
    nombre: get("nombre"),
    nombreCorto: nombreCorto === "" ? null : nombreCorto,
    fecha: fechaDisplay(fechaInicio, fechaFin),
    fechaInicio: fechaInicio === "" ? null : fechaInicio,
    fechaFin: fechaFin === "" ? null : fechaFin,
    mes,
    ejercicio,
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
    costo2324: num("costo2324"),
    costo2526: num("costo2526"),
    web: get("web"),
    estado: get("estado") || "planned",
    cats: get("primaryCat") ? [get("primaryCat")] : [],
    primaryCat: get("primaryCat"),
    descripcion: get("descripcion"),
    propuesta: get("propuesta"),
    perfilAsistentes: get("perfilAsistentes"),
    auspiciantes: get("auspiciantes"),
    contacto: {
      nombre: get("contactoNombre"),
      email: get("contactoEmail"),
      cargo: get("contactoCargo"),
    },
    outlookLink: get("outlookLink"),
    formsLink: get("formsLink"),
    spLink: get("spLink"),
    powerBiLink: get("powerBiLink"),
    orden: num("orden"),
  }
}

export async function createEvento(formData: FormData) {
  const data = parseForm(formData)
  if (!data.nombre) return { ok: false, error: "El nombre es obligatorio." }

  if (!data.primaryCat && data.cats.length > 0) data.primaryCat = data.cats[0]

  if (data.orden === 0) {
    const [{ max }] = await db
      .select({ max: sql<number>`coalesce(max(${eventosTable.orden}), 0)` })
      .from(eventosTable)
    data.orden = Number(max) + 1
  }

  await db.insert(eventosTable).values(data)
  revalidatePath("/")
  revalidatePath("/admin")
  return { ok: true }
}

export async function updateEvento(id: number, formData: FormData) {
  const data = parseForm(formData)
  if (!data.nombre) return { ok: false, error: "El nombre es obligatorio." }
  if (!data.primaryCat && data.cats.length > 0) data.primaryCat = data.cats[0]

  await db
    .update(eventosTable)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(eventosTable.id, id))
  revalidatePath("/")
  revalidatePath("/admin")
  return { ok: true }
}

export async function deleteEvento(id: number) {
  await db.delete(eventosTable).where(eq(eventosTable.id, id))
  revalidatePath("/")
  revalidatePath("/admin")
  return { ok: true }
}
