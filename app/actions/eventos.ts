"use server"

import { db } from "@/lib/db"
import { eventos as eventosTable } from "@/lib/db/schema"
import { asc, eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import type { Evento, EstadoEvento } from "@/lib/eventos-data"
import { ESTADOS } from "@/lib/eventos-data"

function rowToEvento(row: typeof eventosTable.$inferSelect): Evento {
  return {
    id: row.id,
    nombre: row.nombre,
    nombreCorto: row.nombreCorto,
    fecha: row.fecha,
    ubicacion: row.ubicacion,
    tipoAccion: row.tipoAccion,
    costoTotal: row.costoTotal,
    costo2324: row.costo2324,
    web: row.web,
    estado: (ESTADOS.includes(row.estado as EstadoEvento)
      ? row.estado
      : "Planificado") as EstadoEvento,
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

// Normaliza el payload del formulario (FormData) a un objeto tipado
function parseForm(formData: FormData) {
  const nombreCorto = String(formData.get("nombreCorto") ?? "").trim()
  return {
    nombre: String(formData.get("nombre") ?? "").trim(),
    nombreCorto: nombreCorto === "" ? null : nombreCorto,
    fecha: String(formData.get("fecha") ?? "").trim(),
    ubicacion: String(formData.get("ubicacion") ?? "").trim(),
    tipoAccion: String(formData.get("tipoAccion") ?? "").trim(),
    costoTotal: Math.round(Number(formData.get("costoTotal") ?? 0)) || 0,
    costo2324: Math.round(Number(formData.get("costo2324") ?? 0)) || 0,
    web: String(formData.get("web") ?? "").trim(),
    estado: String(formData.get("estado") ?? "Planificado"),
    orden: Math.round(Number(formData.get("orden") ?? 0)) || 0,
  }
}

export async function createEvento(formData: FormData) {
  const data = parseForm(formData)
  if (!data.nombre) return { ok: false, error: "El nombre es obligatorio." }

  // Si no se especifica orden, lo coloca al final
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
