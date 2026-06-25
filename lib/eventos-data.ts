// ──────────────────────────────────────────────────────────────────────────
// TIPOS, CONSTANTES Y HELPERS DE DERIVACIÓN — fyo · Eventos de terceros
// (Los datos reales viven en la base de datos; ver app/actions/eventos.ts)
// ──────────────────────────────────────────────────────────────────────────

export type EstadoEvento =
  | "Planificado"
  | "En proceso"
  | "Realizado"
  | "No participamos"

export interface Evento {
  id: number
  nombre: string
  nombreCorto: string | null
  fecha: string // texto de visualización, ej: "4-8 Oct 2025"
  ubicacion: string
  tipoAccion: string
  costoTotal: number // temporada 24-25, 0 si aún no asignado
  costo2324: number // temporada 23-24
  web: string // puede estar vacío
  estado: EstadoEvento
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

export const ESTADOS: EstadoEvento[] = [
  "Planificado",
  "En proceso",
  "Realizado",
  "No participamos",
]

// Colores de badge por estado (clases utilitarias de Tailwind)
export const ESTADO_STYLES: Record<
  EstadoEvento,
  { bg: string; text: string; dot: string }
> = {
  Planificado: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
  },
  "En proceso": {
    bg: "bg-fyo-light",
    text: "text-fyo-dark",
    dot: "bg-fyo",
  },
  Realizado: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    dot: "bg-emerald-500",
  },
  "No participamos": {
    bg: "bg-rose-50",
    text: "text-rose-700",
    dot: "bg-rose-500",
  },
}

// Deriva el comparativo de costos (eventos con costo en alguna temporada)
export function deriveComparativo(eventos: Evento[]): ComparativoCosto[] {
  return eventos
    .filter((e) => e.costoTotal > 0 || e.costo2324 > 0)
    .map((e) => ({
      categoria: e.nombreCorto || e.nombre,
      temporada2324: e.costo2324,
      temporada2425: e.costoTotal,
    }))
}

// Deriva las métricas del ejercicio a partir de los eventos
export function deriveMetricas(eventos: Evento[]): Metricas {
  const totalEventos = eventos.length
  const inversionTotal = eventos.reduce((acc, e) => acc + e.costoTotal, 0)
  const totalCosto2324 = eventos.reduce((acc, e) => acc + e.costo2324, 0)
  const eventosConCosto = eventos.filter((e) => e.costoTotal > 0).length
  const variacionPct =
    totalCosto2324 > 0
      ? Math.round(((inversionTotal - totalCosto2324) / totalCosto2324) * 100)
      : 0
  return {
    totalEventos,
    inversionTotal,
    eventosConCosto,
    totalCosto2324,
    variacionPct,
  }
}
