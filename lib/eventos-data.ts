// ──────────────────────────────────────────────────────────────────────────
// TIPOS Y HELPERS DE DERIVACIÓN — Centro de Recursos · fyo
// Los datos reales viven en la base Neon (ver app/actions/eventos.ts).
// ──────────────────────────────────────────────────────────────────────────

import type { EstadoCode, FiltroCategoria } from "@/lib/constants"
import { EJERCICIOS, categoriasDeNav, empresasDeEvento } from "@/lib/constants"
import type { Contacto, CostoDetalle, Lead, DiaEvento, Comunicaciones, ComunicacionLinks } from "@/lib/db/schema"
import { COMUNICACION_VACIA } from "@/lib/db/schema"

export type { EstadoCode, Contacto, CostoDetalle, Lead, DiaEvento, Comunicaciones, ComunicacionLinks }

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
  participacion: string[] // tipos de participación de fyo
  participacionAmauta: string[] // tipos de participación de Amauta
  costoTotal: number // total del evento (fyo + Amauta) imputado a ejercicioCostos
  costoDirecto: number
  costoIndirecto: number
  costo2324: number // histórico dormido
  costo2526: number // temporada 25-26
  costoDetalle: CostoDetalle // costos de fyo
  costoDetalleAmauta: CostoDetalle // costos de Amauta
  web: string
  estado: EstadoCode
  cats: string[]
  primaryCat: string
  descripcion: string
  propuesta: string // participación de fyo
  propuestaAmauta: string // participación de Amauta
  empresas: string[] // "fyo" | "amauta" (vacío = se deduce de la categoría)
  subtipo: string // tipo / localidad / modalidad según la categoría (ver SUBTIPOS)
  provincia: string // provincia del evento (se carga en la sección de Amauta)
  perfilAsistentes: string
  auspiciantes: string
  contacto: Contacto // responsable de fyo
  contactoAmauta: Contacto // responsable de Amauta
  outlookLink: string
  formsLink: string
  spLink: string
  powerBiLink: string
  comunicaciones: Comunicaciones // links de placas, flyers, redes y prensa por empresa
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

const soloAmauta = (e: Evento) => !empresasDeEvento(e).includes("fyo")

// Tipos de participación de cada empresa (mismo respaldo que el texto).
export function tiposParticipacionDe(e: Evento, marca: "fyo" | "amauta"): string[] {
  if (marca === "fyo") return soloAmauta(e) ? [] : e.participacion
  if (e.participacionAmauta.length > 0) return e.participacionAmauta
  return soloAmauta(e) ? e.participacion : []
}

// Links de comunicación de cada empresa.
export function comunicacionDe(e: Evento, marca: "fyo" | "amauta"): ComunicacionLinks {
  return { ...COMUNICACION_VACIA, ...(e.comunicaciones?.[marca] ?? {}) }
}

export function tieneComunicacion(e: Evento, marca: "fyo" | "amauta"): boolean {
  return Object.values(comunicacionDe(e, marca)).some(Boolean)
}

// Responsable de cada empresa. Los eventos viejos solo de Amauta lo tienen en `contacto`.
export function contactoDe(e: Evento, marca: "fyo" | "amauta"): Contacto {
  const vacio: Contacto = { nombre: "", email: "" }
  if (marca === "fyo") return soloAmauta(e) ? vacio : e.contacto
  const c = e.contactoAmauta
  if (c && (c.nombre || c.email)) return c
  return soloAmauta(e) ? e.contacto : vacio
}

const sumar = (r: Record<string, number>) =>
  Object.values(r ?? {}).reduce((a, v) => a + (Number(v) || 0), 0)

const tieneLineas = (d: CostoDetalle) => sumar(d.directos) + sumar(d.indirectos) > 0

export interface CostosEmpresa {
  detalle: CostoDetalle
  directo: number
  indirecto: number
  total: number
}

// Costos de cada empresa. Los eventos viejos solo de Amauta los tienen en `costoDetalle`.
export function costosDe(e: Evento, marca: "fyo" | "amauta"): CostosEmpresa {
  const vacio: CostoDetalle = { directos: {}, indirectos: {} }
  let detalle: CostoDetalle
  if (marca === "fyo") detalle = soloAmauta(e) ? vacio : e.costoDetalle
  else detalle = tieneLineas(e.costoDetalleAmauta) ? e.costoDetalleAmauta : soloAmauta(e) ? e.costoDetalle : vacio
  const directo = sumar(detalle.directos)
  const indirecto = sumar(detalle.indirectos)
  return { detalle, directo, indirecto, total: directo + indirecto }
}

// La empresa tiene algo cargado en este evento (texto, tipos o costos).
export function tieneInfoDe(e: Evento, marca: "fyo" | "amauta", conCostos: boolean): boolean {
  return (
    !!participacionDe(e, marca) ||
    tiposParticipacionDe(e, marca).length > 0 ||
    tieneComunicacion(e, marca) ||
    (conCostos && costosDe(e, marca).total > 0)
  )
}

// El evento ya ocurrió (su último día quedó atrás o está marcado como realizado).
export function eventoRealizado(e: Evento, hoy = new Date()): boolean {
  if (e.estado === "done") return true
  const ultimo = e.dias.length > 0 ? e.dias[e.dias.length - 1].fecha : e.fechaFin || e.fechaInicio
  if (!ultimo) return false
  const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`
  return ultimo < hoyIso
}

// Día del mes a partir de fechaInicio (para los chips del calendario)
export function diaDeEvento(e: Evento): string {
  if (!e.fechaInicio) return "—"
  const d = Number(e.fechaInicio.slice(8, 10))
  return Number.isFinite(d) ? String(d) : "—"
}

// Filtra por ítem de la barra lateral (que puede juntar varias categorías).
export function eventosDeCategoria(eventos: Evento[], navId: string): Evento[] {
  const cats = categoriasDeNav(navId)
  return eventos.filter(
    (e) => cats.includes(e.primaryCat) || e.cats.some((c) => cats.includes(c)),
  )
}

const sinAcentos = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

// Valor del filtro propio de la categoría. Los talleres viejos sin localidad
// cargada se reconocen por la ubicación.
export function cumpleFiltroCategoria(e: Evento, filtro: FiltroCategoria, valor: string): boolean {
  if (filtro.fuente === "cats") return e.primaryCat === valor || e.cats.includes(valor)
  if (e.subtipo) return e.subtipo === valor
  return sinAcentos(e.ubicacion).includes(sinAcentos(valor))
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
