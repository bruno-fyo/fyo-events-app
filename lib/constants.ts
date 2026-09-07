// ──────────────────────────────────────────────────────────────────────────
// CONSTANTES — colores, categorías, estados, navegación y labels
// Centro de Recursos · fyo
// ──────────────────────────────────────────────────────────────────────────

export const BRAND = {
  main: "#008EAA",
  dark: "#006880",
  light: "#E0F4F8",
  sidebar: "#1A2B35",
  loginGradient:
    "linear-gradient(135deg, #006880 0%, #008EAA 40%, #00C1D4 70%, #6CC24A 100%)",
}

// ── Categorías: main / dark / light + label legible ────────────────────────
export interface CategoriaMeta {
  label: string
  main: string
  dark: string
  light: string
}

export const CATEGORIAS: Record<string, CategoriaMeta> = {
  sector: { label: "Sector fyo", main: "#3B9AB8", dark: "#2A7A96", light: "#DCF0F7" },
  amauta: { label: "Amauta", main: "#8B6E5A", dark: "#6B5144", light: "#F0E8E3" },
  talleres: { label: "Talleres", main: "#C4A84F", dark: "#A08A35", light: "#FBF5DC" },
  jjunior: { label: "Jornadas Junior", main: "#5B8FD4", dark: "#3D70B8", light: "#E0EBFA" },
  jsenior: { label: "Jornadas Senior", main: "#7B68B8", dark: "#5E4EA0", light: "#EAE8F5" },
  charlas: { label: "Charlas en el marco del congreso", main: "#6B8FA3", dark: "#4A6E82", light: "#E8F0F5" },
  internos: { label: "Eventos Internos", main: "#D4845A", dark: "#B8663E", light: "#FAE8DE" },
  webinars: { label: "Webinars", main: "#9B7EC4", dark: "#7A5DA8", light: "#EDE8F7" },
  "webinars-mercado": { label: "Webinars Análisis de Mercado", main: "#9B7EC4", dark: "#7A5DA8", light: "#EDE8F7" },
  "webinars-capital": { label: "Webinars fyoCapital", main: "#4A7FAA", dark: "#2F618E", light: "#DDE9F5" },
  "webinars-foods": { label: "Webinars fyoFoods", main: "#6BAF7E", dark: "#4D9062", light: "#E2F3E8" },
  fyofoods: { label: "Sector fyoFoods", main: "#6BAF7E", dark: "#4D9062", light: "#E2F3E8" },
  fyocapital: { label: "Sector fyoCapital", main: "#4A7FAA", dark: "#2F618E", light: "#DDE9F5" },
  capacitaciones: { label: "Capacitaciones especiales", main: "#D4845A", dark: "#B8663E", light: "#FAE8DE" },
  "charlas-clientes": { label: "Charlas a clientes", main: "#5B8FD4", dark: "#3D70B8", light: "#E0EBFA" },
}

export const DEFAULT_CAT: CategoriaMeta = {
  label: "Evento",
  main: "#008EAA",
  dark: "#006880",
  light: "#E0F4F8",
}

export function catMeta(key: string | null | undefined): CategoriaMeta {
  if (!key) return DEFAULT_CAT
  return CATEGORIAS[key] ?? DEFAULT_CAT
}

// ── Estados (códigos) ──────────────────────────────────────────────────────
export type EstadoCode = "done" | "process" | "planned" | "no"

export interface EstadoMeta {
  code: EstadoCode
  label: string
  bg: string
  text: string
  dot: string
}

export const ESTADO_META: Record<EstadoCode, EstadoMeta> = {
  done: { code: "done", label: "Realizado", bg: "bg-emerald-100", text: "text-emerald-800", dot: "bg-emerald-500" },
  process: { code: "process", label: "En proceso", bg: "bg-sky-100", text: "text-sky-800", dot: "bg-sky-500" },
  planned: { code: "planned", label: "Planificado", bg: "bg-amber-100", text: "text-amber-800", dot: "bg-amber-500" },
  no: { code: "no", label: "No participamos", bg: "bg-rose-100", text: "text-rose-800", dot: "bg-rose-500" },
}

export const ESTADO_CODES: EstadoCode[] = ["planned", "process", "done", "no"]

export function estadoMeta(code: string): EstadoMeta {
  return ESTADO_META[(code as EstadoCode) in ESTADO_META ? (code as EstadoCode) : "planned"]
}

// ── Navegación del sidebar ─────────────────────────────────────────────────
export interface NavItem {
  id: string // 'inicio' | cat key | 'costos' | 'agenda'
  label: string
  cat?: string // categoría asociada (para el punto de color y filtro)
  kind: "home" | "category" | "report"
  locked?: boolean // reservado para gating futuro por rol
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export const NAV: NavGroup[] = [
  {
    title: "Recursos",
    items: [{ id: "inicio", label: "Inicio", kind: "home" }],
  },
  {
    title: "Eventos del Sector",
    items: [
      { id: "sector", label: "Eventos del sector fyo", cat: "sector", kind: "category" },
      { id: "fyofoods", label: "Eventos del sector fyoFoods", cat: "fyofoods", kind: "category" },
      { id: "fyocapital", label: "Eventos del sector fyoCapital", cat: "fyocapital", kind: "category" },
      { id: "amauta", label: "Eventos del sector Amauta", cat: "amauta", kind: "category" },
      { id: "charlas", label: "Charlas en el marco del congreso", cat: "charlas", kind: "category" },
    ],
  },
  {
    title: "Eventos Propios y Capacitaciones",
    items: [
      { id: "talleres", label: "Talleres", cat: "talleres", kind: "category" },
      { id: "jjunior", label: "Jornadas Junior", cat: "jjunior", kind: "category" },
      { id: "jsenior", label: "Jornadas Senior", cat: "jsenior", kind: "category" },
      { id: "internos", label: "Eventos Internos", cat: "internos", kind: "category" },
      { id: "webinars-mercado", label: "Webinars Análisis de Mercado", cat: "webinars-mercado", kind: "category" },
      { id: "webinars-capital", label: "Webinars fyoCapital", cat: "webinars-capital", kind: "category" },
      { id: "webinars-foods", label: "Webinars fyoFoods", cat: "webinars-foods", kind: "category" },
      { id: "capacitaciones", label: "Capacitaciones especiales", cat: "capacitaciones", kind: "category" },
      { id: "charlas-clientes", label: "Charlas a clientes", cat: "charlas-clientes", kind: "category" },
    ],
  },
  {
    title: "Reportes",
    items: [
      { id: "costos", label: "Comparativa de costos", kind: "report" },
      { id: "agenda", label: "Generar agenda del mes", kind: "report" },
    ],
  },
]

// ── Opciones de participación ──────────────────────────────────────────────
export const PARTICIPACION_OPCIONES = [
  "Sponsoreo",
  "Stand",
  "Disertación",
  "Merchandising",
  "Caminantes",
] as const

// ── Contactos responsables (lista fija del equipo de Marketing) ────────────
export interface ContactoFijo {
  nombre: string
  email: string
  cargo: string
}

export const CONTACTOS_FIJOS: ContactoFijo[] = [
  { nombre: "Joaquin Montechiano", email: "jmontechiano@fyo.com", cargo: "Analista de Marketing" },
  { nombre: "Micaela Brescacín", email: "mbrescacin@fyo.com", cargo: "Analista de Marketing" },
  { nombre: "Rocio Bergero", email: "rbergero@fyo.com", cargo: "Analista de Comunicación" },
  { nombre: "Lucia Ceccerelli", email: "lceccarelli@fyo.com", cargo: "Analista de Marketing" },
]

// ── Horarios cada media hora (00:00 → 23:30) ───────────────────────────────
export const HORARIOS: string[] = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, "0")
  const m = i % 2 === 0 ? "00" : "30"
  return `${h}:${m}`
})

// ── Ítems de costo con tooltip descriptivo ─────────────────────────────────
export interface CostoItem {
  key: string
  label: string
  desc: string
}

export const COSTOS_DIRECTOS: CostoItem[] = [
  { key: "sponsoreo", label: "Sponsoreo", desc: "Costo del paquete de sponsoreo o auspicio contratado con la organización del evento." },
  { key: "cocktail", label: "Cocktail", desc: "Catering, bebidas y servicio para el cocktail o agasajo a clientes." },
  { key: "merchandising", label: "Merchandising", desc: "Producción de material promocional: folletería, regalería y artículos de marca." },
  { key: "activacion", label: "Activación", desc: "Dinámicas, juegos o experiencias de marca dentro del stand o evento." },
  { key: "coberturaAv", label: "Cobertura AV", desc: "Fotografía, video y cobertura audiovisual del evento." },
  { key: "promotoras", label: "Promotoras", desc: "Contratación de personal promotor y de atención en el stand." },
  { key: "otros", label: "Otros", desc: "Cualquier otro gasto directo del evento no contemplado en las categorías anteriores." },
]

export const COSTOS_INDIRECTOS: CostoItem[] = [
  { key: "traslado", label: "Traslado", desc: "Pasajes, combustible y movilidad del equipo hacia y desde el evento." },
  { key: "hospedaje", label: "Hospedaje", desc: "Alojamiento del equipo durante los días del evento." },
  { key: "comida", label: "Comida", desc: "Viáticos y comidas del equipo durante el evento." },
  { key: "otros", label: "Otros", desc: "Cualquier otro gasto indirecto del evento no contemplado en las categorías anteriores." },
]

// ── Ejercicios y meses ─────────────────────────────────────────────────────
// Los tres ejercicios donde tenemos (o tendremos) información.
export const EJERCICIOS = ["24-25", "25-26", "26-27"] as const
export type Ejercicio = (typeof EJERCICIOS)[number]

const MES_LABEL = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

// Nombres de mes completos (sin abreviar) para exportaciones y textos formales.
export const MES_LARGO = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
]

// "2026-05" → "Mayo"
export function mesNombreLargo(value: string): string {
  const m = Number(value.split("-")[1])
  return MES_LARGO[m - 1] ?? ""
}

// "2026-05" → "Mayo 2026"
export function mesLabelLargo(value: string): string {
  const [y, m] = value.split("-").map(Number)
  return `${MES_LARGO[m - 1] ?? ""} ${y}`
}

export interface MesOpcion {
  value: string // "YYYY-MM"
  label: string // "Oct 25"
}

// El ejercicio "25-26" arranca en Oct 2025 y corre 12 meses hasta Sep 2026.
export function mesesDeEjercicio(ej: string): MesOpcion[] {
  const startYear = 2000 + Number(ej.split("-")[0])
  const out: MesOpcion[] = []
  for (let i = 0; i < 12; i++) {
    const monthIdx = (9 + i) % 12 // arranca en Octubre (índice 9)
    const year = startYear + (9 + i >= 12 ? 1 : 0)
    const value = `${year}-${String(monthIdx + 1).padStart(2, "0")}`
    const label = `${MES_LABEL[monthIdx]} ${String(year).slice(2)}`
    out.push({ value, label })
  }
  return out
}
