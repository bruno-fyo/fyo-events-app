// ──────────────────────────────────────────────────────────────────────────
// TIPOS Y HELPERS DE DERIVACIÓN — Centro de Recursos · fyo
// Los datos reales viven en la base Neon (ver app/actions/eventos.ts).
// ──────────────────────────────────────────────────────────────────────────

import type { EstadoCode } from "@/lib/constants"
import type { Contacto, CostoDetalle, Lead } from "@/lib/db/schema"

export type { EstadoCode, Contacto, CostoDetalle, Lead }

export interface Evento {
  id: number
  nombre: string
  nombreCorto: string | null
  fecha: string // texto de visualización, ej: "4-8 Oct 2025"
  fechaInicio: string | null // "YYYY-MM-DD" para calendario y agrupación
  mes: string // "YYYY-MM"
  ejercicio: string // "25-26"
  horario: string
  ubicacion: string
  tipoAccion: string
  participacion: string[]
  costoTotal: number
  costoDirecto: number
  costoIndirecto: number
  costo2324: number
  costoDetalle: CostoDetalle
  web: string
  estado: EstadoCode
  cats: string[]
  primaryCat: string
  descripcion: string
  propuesta: string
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

export interface ComparativoCosto {
  categoria: string
  temporada2324: number
  temporada2425: number
}

export interface Metricas {
  totalEventos: number
  inversionTotal: number
  eventosConCosto: number
  totalCosto2324: number
  variacionPct: number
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

// Comparativo de costos (eventos con costo en alguna temporada)
export function deriveComparativo(eventos: Evento[]): ComparativoCosto[] {
  return eventos
    .filter((e) => e.costoTotal > 0 || e.costo2324 > 0)
    .map((e) => ({
      categoria: e.nombreCorto || e.nombre,
      temporada2324: e.costo2324,
      temporada2425: e.costoTotal,
    }))
}

// Métricas del ejercicio
export function deriveMetricas(eventos: Evento[]): Metricas {
  const totalEventos = eventos.length
  const inversionTotal = eventos.reduce((acc, e) => acc + e.costoTotal, 0)
  const totalCosto2324 = eventos.reduce((acc, e) => acc + e.costo2324, 0)
  const eventosConCosto = eventos.filter((e) => e.costoTotal > 0).length
  const variacionPct =
    totalCosto2324 > 0
      ? Math.round(((inversionTotal - totalCosto2324) / totalCosto2324) * 100)
      : 0
  return { totalEventos, inversionTotal, eventosConCosto, totalCosto2324, variacionPct }
}

// Métricas del banner de Inicio
export function deriveInicioStats(eventos: Evento[]) {
  const planificados = eventos.filter((e) => e.estado !== "no").length
  const realizados = eventos.filter((e) => e.estado === "done").length
  const proximos = eventos.filter(
    (e) => e.estado === "planned" || e.estado === "process",
  ).length
  return { planificados, realizados, proximos }
}
