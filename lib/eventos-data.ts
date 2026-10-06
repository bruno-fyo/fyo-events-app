// ──────────────────────────────────────────────────────────────────────────
// TIPOS Y HELPERS DE DERIVACIÓN — Centro de Recursos · fyo
// Los datos reales viven en la base Neon (ver app/actions/eventos.ts).
// ──────────────────────────────────────────────────────────────────────────

import type { EstadoCode } from "@/lib/constants"
import { EJERCICIOS, empresasDeEvento } from "@/lib/constants"
import type { Contacto, CostoDetalle, Lead, DiaEvento } from "@/lib/db/schema"

export type { EstadoCode, Contacto, CostoDetalle, Lead, DiaEvento }

export interface Evento {
  id: number
  nombre: string
  nombreCorto: string | null
  fecha: string // texto de visualización derivado, ej: "4 al 8 Oct 2025"
  fechaInicio: string | null // "YYYY-MM-DD" para calendario y agrupación
  fechaFin: string | null // "YYYY-MM-DD" para eventos de más de un día
  dias: DiaEvento[] // cronograma día por día
  mes: string // "YYYY-MM"
  ejercicio: string // "25-26" (derivado de la fecha)
  ejercicioCostos: string // ejercicio al que se imputan los costos
  horario: string // texto derivado, ej: "09:00 a 18:00 h"
  horaInicio: string // "HH:MM"
  horaFin: string // "HH:MM"
  ubicacion: string
  tipoAccion: string
  participacion: string[]
  costoTotal: number // total del evento imputado a ejercicioCostos
  costoDirecto: number
  costoIndirecto: number
  costo2324: number // histórico dormido
  costo2526: number // temporada 25-26
  costoDetalle: CostoDetalle
  web: string
  estado: EstadoCode
  cats: string[]
  primaryCat: string
  descripcion: string
  propuesta: string // participación de fyo
  propuestaAmauta: string // participación de Amauta
  empresas: string[] // "fyo" | "amauta" (vacío = se deduce de la categoría)
  perfilAsistentes: string
  auspiciantes: string
  contacto: Contacto
  outlookLink: string
  formsLink: string
  spLink: string
  powerBiLink: string
  leads: Lead[]
  encuestasRespuestas: string[]
  orden: number
}

// Total invertido por ejercicio (uno por cada ejercicio de EJERCICIOS).
export interface TotalPorEjercicio {
  ejercicio: string // "24-25" | "25-26" | "26-27"
  total: number
  eventos: number
}

// Fila de detalle: un evento con costo y el ejercicio al que se imputa.
export interface CostoEventoRow {
  id: number
  nombre: string
  ejercicioCostos: string
  directo: number
  indirecto: number
  total: number
}

export interface Metricas {
  totalEventos: number
  inversionPorEjercicio: TotalPorEjercicio[]
  eventosConCosto: number
}

// Ejercicio de costos efectivo del evento (cae al ejercicio de la fecha si no se cargó).
export function ejercicioDeCostos(e: Evento): string {
  return e.ejercicioCostos || e.ejercicio
}

// Texto de participación según la empresa que mira el evento. Los eventos
// viejos solo de Amauta tienen su participación en `propuesta`.
export function participacionDe(e: Evento, marca: "fyo" | "amauta"): string {
  if (marca === "fyo") return e.propuesta
  if (e.propuestaAmauta) return e.propuestaAmauta
  return empresasDeEvento(e).includes("fyo") ? "" : e.propuesta
}

// Día del mes a partir de fechaInicio (para los chips del calendario)
export function diaDeEvento(e: Evento): string {
  if (!e.fechaInicio) return "—"
  const d = Number(e.fechaInicio.slice(8, 10))
  return Number.isFinite(d) ? String(d) : "—"
}

// Filtra por categoría (aparece en cats o es la primaria)
export function eventosDeCategoria(eventos: Evento[], cat: string): Evento[] {
  return eventos.filter((e) => e.primaryCat === cat || e.cats.includes(cat))
}

// Detalle de eventos con costo, imputados a su ejercicio.
export function deriveCostoEventos(eventos: Evento[]): CostoEventoRow[] {
  return eventos
    .filter((e) => e.costoTotal > 0)
    .map((e) => ({
      id: e.id,
      nombre: e.nombre,
      ejercicioCostos: ejercicioDeCostos(e),
      directo: e.costoDirecto,
      indirecto: e.costoIndirecto,
      total: e.costoTotal,
    }))
    .sort((a, b) => b.total - a.total)
}

// Total invertido por cada ejercicio (24-25 / 25-26 / 26-27).
export function deriveTotalesPorEjercicio(eventos: Evento[]): TotalPorEjercicio[] {
  return EJERCICIOS.map((ej) => {
    const conCosto = eventos.filter(
      (e) => ejercicioDeCostos(e) === ej && e.costoTotal > 0,
    )
    return {
      ejercicio: ej,
      total: conCosto.reduce((acc, e) => acc + e.costoTotal, 0),
      eventos: conCosto.length,
    }
  })
}

// Métricas de la comparativa de costos.
export function deriveMetricas(eventos: Evento[]): Metricas {
  const inversionPorEjercicio = deriveTotalesPorEjercicio(eventos)
  const eventosConCosto = eventos.filter((e) => e.costoTotal > 0).length
  return {
    totalEventos: eventos.length,
    inversionPorEjercicio,
    eventosConCosto,
  }
}

// Métricas del banner de Inicio
export function deriveInicioStats(eventos: Evento[]) {
  const planificados = eventos.filter((e) => e.estado !== "no").length
  const realizados = eventos.filter((e) => e.estado === "done").length
  const proximos = eventos.filter((e) => e.estado === "planned").length
  return { planificados, realizados, proximos }
}
