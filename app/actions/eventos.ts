"use server"

import { db } from "@/lib/db"
import { eventos as eventosTable, type EventoRow } from "@/lib/db/schema"
import { asc, eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import type { Evento } from "@/lib/eventos-data"
import { ESTADO_META, type EstadoCode } from "@/lib/constants"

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
    mes: row.mes,
    ejercicio: row.ejercicio,
    horario: row.horario,
    ubicacion: row.ubicacion,
    tipoAccion: row.tipoAccion,
    participacion: row.participacion ?? [],
    costoTotal: row.costoTotal,
    costoDirecto: row.costoDirecto,
    costoIndirecto: row.costoIndirecto,
    costo2324: row.costo2324,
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

function parseForm(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "").trim()
  const num = (k: string) => Math.round(Number(formData.get(k) ?? 0)) || 0
  const fechaInicio = get("fechaInicio")
  const { mes, ejercicio } = derivarMesEjercicio(fechaInicio)
  const nombreCorto = get("nombreCorto")

  return {
    nombre: get("nombre"),
    nombreCorto: nombreCorto === "" ? null : nombreCorto,
    fecha: get("fecha"),
    fechaInicio: fechaInicio === "" ? null : fechaInicio,
    mes,
    ejercicio,
    horario: get("horario"),
    ubicacion: get("ubicacion"),
    tipoAccion: get("tipoAccion"),
    participacion: splitList(get("participacion")),
    costoTotal: num("costoTotal"),
    costoDirecto: num("costoDirecto"),
    costoIndirecto: num("costoIndirecto"),
    costo2324: num("costo2324"),
    web: get("web"),
    estado: get("estado") || "planned",
    cats: splitList(get("cats")),
    primaryCat: get("primaryCat"),
    descripcion: get("descripcion"),
    propuesta: get("propuesta"),
    perfilAsistentes: get("perfilAsistentes"),
    auspiciantes: get("auspiciantes"),
    contacto: { nombre: get("contactoNombre"), email: get("contactoEmail") },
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
