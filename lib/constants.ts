// ──────────────────────────────────────────────────────────────────────────
// CONSTANTES — colores, categorías, estados, navegación y labels
// Centro de Recursos · fyo
// ──────────────────────────────────────────────────────────────────────────

export const BRAND = {
  // CSS vars so the Amauta theme (html[data-marca="amauta"]) can swap them.
  main: "var(--marca-main)",
  dark: "#006880",
  light: "#E0F4F8",
  sidebar: "var(--marca-sidebar)",
  loginGradient:
    "linear-gradient(135deg, #006880 0%, #008EAA 40%, #00C1D4 70%, #6CC24A 100%)",
}

// ── Categorías: main / dark / light + label legible ────────────────────────
export interface CategoriaMeta {
  label: string
  main: string
  dark: string
  light: string
  /** Imagen de fondo del encabezado del detalle del evento (reemplaza el degradé). */
  imagen?: string
  /** object-position CSS de la imagen (default "center"). */
  imagenPos?: string
}

export const CATEGORIAS: Record<string, CategoriaMeta> = {
  sector: { label: "Fyo", main: "#3B9AB8", dark: "#2A7A96", light: "#DCF0F7", imagen: "/images/categorias/sector.jpg", imagenPos: "center 55%" },
  amauta: { label: "Amauta", main: "#8B6E5A", dark: "#6B5144", light: "#F0E8E3", imagen: "/images/categorias/amauta.jpg" },
  talleres: { label: "Talleres", main: "#C4A84F", dark: "#A08A35", light: "#FBF5DC", imagen: "/images/categorias/talleres.jpg", imagenPos: "center 15%" },
  jjunior: { label: "Jornadas Junior", main: "#5B8FD4", dark: "#3D70B8", light: "#E0EBFA", imagen: "/images/categorias/jjunior.jpg" },
  jsenior: { label: "Jornadas Senior", main: "#7B68B8", dark: "#5E4EA0", light: "#EAE8F5", imagen: "/images/categorias/jsenior.jpg" },
  charlas: { label: "Charlas en el marco del congreso", main: "#6B8FA3", dark: "#4A6E82", light: "#E8F0F5", imagen: "/images/categorias/charlas.jpg" },
  internos: { label: "Eventos Internos", main: "#D4845A", dark: "#B8663E", light: "#FAE8DE", imagen: "/images/categorias/internos.jpg", imagenPos: "center 80%" },
  institucionales: { label: "Eventos Institucionales", main: "#A66A8E", dark: "#844F70", light: "#F2E6EE", imagen: "/images/categorias/institucionales.jpg" },
  webinars: { label: "Webinars", main: "#9B7EC4", dark: "#7A5DA8", light: "#EDE8F7" },
  "webinars-mercado": { label: "Webinars Análisis de Mercado", main: "#9B7EC4", dark: "#7A5DA8", light: "#EDE8F7", imagen: "/images/categorias/webinars-mercado.jpg", imagenPos: "center 40%" },
  "webinars-capital": { label: "Webinars fyoCapital", main: "#4A7FAA", dark: "#2F618E", light: "#DDE9F5", imagen: "/images/categorias/webinars-capital.jpg" },
  "webinars-foods": { label: "Webinars fyoFoods", main: "#6BAF7E", dark: "#4D9062", light: "#E2F3E8", imagen: "/images/categorias/webinars-foods.jpg" },
  "webinars-usda": { label: "Webinars Usda en 15", main: "#9B7EC4", dark: "#7A5DA8", light: "#EDE8F7", imagen: "/images/categorias/webinars-mercado.jpg", imagenPos: "center 40%" },
  "webinars-news": { label: "Webinars News en 15", main: "#9B7EC4", dark: "#7A5DA8", light: "#EDE8F7", imagen: "/images/categorias/webinars-mercado.jpg", imagenPos: "center 40%" },
  fyofoods: {
    label: "fyoFoods",
    main: "#6BAF7E",
    dark: "#4D9062",
    light: "#E2F3E8",
    imagen: "/images/categorias/fyofoods.jpg",
  },
  fyocapital: { label: "fyoCapital", main: "#4A7FAA", dark: "#2F618E", light: "#DDE9F5", imagen: "/images/categorias/sector-fyocapital.png", imagenPos: "center 70%" },
  capacitaciones: { label: "Capacitaciones especiales", main: "#D4845A", dark: "#B8663E", light: "#FAE8DE", imagen: "/images/categorias/capacitaciones.jpg" },
  propios: { label: "Eventos propios", main: "#2E9E8F", dark: "#1F7A6E", light: "#DDF2EF", imagen: "/images/categorias/internos.jpg", imagenPos: "center 80%" },
  "charlas-clientes": { label: "Charlas solicitadas por clientes", main: "#5B8FD4", dark: "#3D70B8", light: "#E0EBFA", imagen: "/images/categorias/charlas-clientes.jpg" },
  jornadas: { label: "Jornadas", main: "#A8834F", dark: "#7F6038", light: "#F5ECDF", imagen: "/images/categorias/amauta-campo.jpg", imagenPos: "center 60%" },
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
export type EstadoCode = "done" | "planned" | "no"

export interface EstadoMeta {
  code: EstadoCode
  label: string
  bg: string
  text: string
  dot: string
}

export const ESTADO_META: Record<EstadoCode, EstadoMeta> = {
  done: { code: "done", label: "Realizado", bg: "bg-emerald-100", text: "text-emerald-800", dot: "bg-emerald-500" },
  planned: { code: "planned", label: "Planificado", bg: "bg-amber-100", text: "text-amber-800", dot: "bg-amber-500" },
  no: { code: "no", label: "No participamos", bg: "bg-rose-100", text: "text-rose-800", dot: "bg-rose-500" },
}

export const ESTADO_CODES: EstadoCode[] = ["planned", "done", "no"]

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
  section?: string // subtítulo dentro del grupo del sidebar
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export const CATEGORIAS_AMAUTA = new Set([
  "sector", "amauta", "internos", "institucionales",
  "propios", "charlas", "charlas-clientes", "jornadas",
])

// Categorías que solo ve Amauta (fyo no las ve ni en la barra lateral ni en el inicio).
export const CATEGORIAS_SOLO_AMAUTA = new Set(["jornadas"])

export function esSoloAmauta(e: { primaryCat: string; cats: string[] }): boolean {
  return CATEGORIAS_SOLO_AMAUTA.has(e.primaryCat) || e.cats.some((c) => CATEGORIAS_SOLO_AMAUTA.has(c))
}

// ── Línea de servicio (derivada de la categoría, sin columna en la base) ──
export type LineaServicio = "fyofoods" | "granos" | "fyocapital" | "amauta"

export const LINEAS_SERVICIO: { value: LineaServicio; label: string }[] = [
  { value: "fyofoods", label: "fyoFoods" },
  { value: "granos", label: "Granos" },
  { value: "fyocapital", label: "fyoCapital" },
  { value: "amauta", label: "Amauta" },
]

const LINEA_POR_CATEGORIA: Record<string, LineaServicio> = {
  fyofoods: "fyofoods",
  "webinars-foods": "fyofoods",
  fyocapital: "fyocapital",
  "webinars-capital": "fyocapital",
  amauta: "amauta",
  jornadas: "amauta",
}

// Todo lo que no es fyoFoods, fyoCapital ni Amauta pertenece a Granos.
export function lineasDeEvento(e: {
  primaryCat: string
  cats: string[]
  empresas?: string[] | null
}): Set<LineaServicio> {
  const cats = [e.primaryCat, ...e.cats].filter(Boolean)
  const out = new Set<LineaServicio>(
    cats.length === 0 ? ["granos"] : cats.map((c) => LINEA_POR_CATEGORIA[c] ?? "granos"),
  )
  // Un evento compartido (o solo de Amauta) cargado en otra categoría también es de Amauta.
  if (e.empresas?.includes("amauta")) out.add("amauta")
  if (e.empresas && e.empresas.length > 0 && !e.empresas.includes("fyo") && cats.some((c) => c !== "amauta")) {
    out.delete("granos")
  }
  return out
}

export function lineasPorDefecto(marca: "fyo" | "amauta"): LineaServicio[] {
  return marca === "amauta" ? ["amauta"] : ["fyofoods", "granos", "fyocapital"]
}

export const NAV: NavGroup[] = [
  {
    title: "",
    items: [{ id: "inicio", label: "Inicio", kind: "home" }],
  },
  {
    title: "Acciones para clientes",
    items: (
      [
        { id: "sector", label: "Eventos del sector", cat: "sector", kind: "category" },
        { id: "webinars", label: "Webinars", cat: "webinars", kind: "category" },
        { id: "talleres", label: "Talleres", cat: "talleres", kind: "category" },
        { id: "jornadas", label: "Jornadas", cat: "jornadas", kind: "category" },
        { id: "jjunior", label: "Jornadas Junior", cat: "jjunior", kind: "category" },
        { id: "jsenior", label: "Jornadas Senior", cat: "jsenior", kind: "category" },
        { id: "capacitaciones", label: "Capacitaciones especiales", cat: "capacitaciones", kind: "category" },
        { id: "charlas", label: "Charlas", cat: "charlas", kind: "category" },
        { id: "propios", label: "Eventos propios", cat: "propios", kind: "category" },
      ] satisfies NavItem[]
    ).sort((a, b) => a.label.localeCompare(b.label, "es")),
  },
  {
    title: "Acciones para colaboradores",
    items: (
      [
        { id: "internos", label: "Eventos internos", cat: "internos", kind: "category" },
        { id: "institucionales", label: "Eventos institucionales", cat: "institucionales", kind: "category" },
      ] satisfies NavItem[]
    ).sort((a, b) => a.label.localeCompare(b.label, "es")),
  },
  {
    title: "Reportes",
    items: [
      { id: "costos", label: "Comparativa de costos", kind: "report" },
      { id: "agenda", label: "Agenda del mes", kind: "report" },
  { id: "invitacion", label: "Comunicaciones internas", kind: "report" },
    ],
  },
]

// Ítems de la barra lateral que juntan varias categorías guardadas.
export const NAV_CATEGORIAS: Record<string, string[]> = {
  sector: ["sector", "amauta", "fyofoods", "fyocapital"],
  webinars: ["webinars", "webinars-mercado", "webinars-capital", "webinars-foods", "webinars-usda", "webinars-news"],
  charlas: ["charlas", "charlas-clientes"],
}

export function categoriasDeNav(id: string): string[] {
  return NAV_CATEGORIAS[id] ?? [id]
}

// ── Subtipo del evento (tipo / localidad / modalidad según la categoría) ──
export interface SubtipoConfig {
  label: string
  opciones: string[]
}

const MODALIDAD: SubtipoConfig = { label: "Tipo", opciones: ["Presencial", "Online"] }

export const SUBTIPOS: Record<string, SubtipoConfig> = {
  propios: { label: "Tipo", opciones: ["Cocktails", "Experiencias", "Inauguración de oficina", "Viajes"] },
  jornadas: { label: "Tipo", opciones: ["A campo", "Con distribuidores"] },
  talleres: {
    label: "Localidad",
    opciones: [
      "Bahía Blanca", "Buenos Aires", "Charata", "Córdoba", "Entre Ríos",
      "Necochea", "Río Cuarto", "Tucumán", "Villa María",
    ],
  },
  jjunior: MODALIDAD,
  capacitaciones: MODALIDAD,
}

export function subtipoDeCategoria(cat: string | null | undefined): SubtipoConfig | null {
  return (cat && SUBTIPOS[cat]) || null
}

// Filtro extra que aparece solo dentro de cada categoría de la barra lateral.
// "cats" filtra por la categoría guardada; "subtipo" por el campo subtipo.
export interface FiltroCategoria {
  label: string
  fuente: "cats" | "subtipo"
  opciones: { value: string; label: string }[]
}

export function filtroDeNav(id: string): FiltroCategoria | null {
  if (id === "charlas") {
    return {
      label: "Tipo",
      fuente: "cats",
      opciones: [
        { value: "charlas", label: "En congresos" },
        { value: "charlas-clientes", label: "Solicitadas por clientes" },
      ],
    }
  }
  const sub = SUBTIPOS[id]
  if (!sub) return null
  return { label: sub.label, fuente: "subtipo", opciones: sub.opciones.map((o) => ({ value: o, label: o })) }
}

// ── Opciones de participación ──────────────────────────────────────────────
export const PARTICIPACION_OPCIONES = [
  "Sponsoreo con stand",
  "Auspicio",
  "Disertación",
  "Merchandising",
  "Caminante",
] as const

// Los eventos cargados antes usaban "Sponsoreo", "Stand" y "Caminantes".
const PARTICIPACION_VIEJA: Record<string, string> = {
  Sponsoreo: "Sponsoreo con stand",
  Stand: "Sponsoreo con stand",
  Caminantes: "Caminante",
}

export function normalizarParticipacion(tipos: string[]): string[] {
  return Array.from(new Set(tipos.map((t) => PARTICIPACION_VIEJA[t] ?? t)))
}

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
  { nombre: "Lucia Ceccerelli", email: "lceccarelli@amauta.ag", cargo: "Analista de Marketing" },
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

// Diccionario maestro de ítems de costo (todas las categorías), por key.
// Permite buscar el label/desc de cualquier costo guardado sin depender del
// esquema activo (útil para el modal de detalle).
export const COSTO_ITEMS: Record<string, CostoItem> = {
  // — Genéricos (esquema por defecto) —
  sponsoreo: { key: "sponsoreo", label: "Sponsoreo", desc: "Costo del paquete de sponsoreo o auspicio contratado con la organización del evento." },
  cocktail: { key: "cocktail", label: "Cocktail", desc: "Catering, bebidas y servicio para el cocktail o agasajo a clientes." },
  merchandising: { key: "merchandising", label: "Merchandising", desc: "Producción de material promocional: folletería, regalería y artículos de marca." },
  activacion: { key: "activacion", label: "Activación", desc: "Dinámicas, juegos o experiencias de marca dentro del stand o evento." },
  coberturaAv: { key: "coberturaAv", label: "Cobertura AV", desc: "Fotografía, video y cobertura audiovisual del evento." },
  promotoras: { key: "promotoras", label: "Promotoras", desc: "Contratación de personal promotor y de atención en el stand." },
  traslado: { key: "traslado", label: "Traslado", desc: "Pasajes, combustible y movilidad del equipo hacia y desde el evento." },
  hospedaje: { key: "hospedaje", label: "Hospedaje", desc: "Alojamiento del equipo durante los días del evento." },
  comida: { key: "comida", label: "Comida", desc: "Viáticos y comidas del equipo durante el evento." },
  otros: { key: "otros", label: "Otros", desc: "Cualquier otro gasto del evento no contemplado en las categorías anteriores." },
  // — Eventos internos / institucionales —
  salon: { key: "salon", label: "Salón", desc: "Alquiler del salón o espacio del evento." },
  catering: { key: "catering", label: "Catering", desc: "Servicio de comida y catering del evento." },
  bebidas: { key: "bebidas", label: "Bebidas", desc: "Bebidas del evento." },
  recepcionistas: { key: "recepcionistas", label: "Recepcionistas", desc: "Personal de recepción y atención." },
  ambientacion: { key: "ambientacion", label: "Ambientación", desc: "Decoración y ambientación del espacio." },
  bandaDj: { key: "bandaDj", label: "Banda en vivo / DJ", desc: "Música en vivo o DJ para el evento." },
  servicioTecnico: { key: "servicioTecnico", label: "Servicio técnico", desc: "Sonido, iluminación y servicio técnico." },
  segurosSeguridad: { key: "segurosSeguridad", label: "Seguros/seguridad", desc: "Seguros y personal de seguridad." },
  impuestosSadaic: { key: "impuestosSadaic", label: "Impuestos Sadaic y Aadicapif", desc: "Cargas de Sadaic y Aadicapif por música." },
  cotillon: { key: "cotillon", label: "Cotillón", desc: "Cotillón y artículos de fiesta." },
  sorteos: { key: "sorteos", label: "Sorteos", desc: "Premios y artículos para sorteos." },
  traslados: { key: "traslados", label: "Traslados", desc: "Traslados vinculados al evento." },
  fotografo: { key: "fotografo", label: "Fotógrafo", desc: "Cobertura fotográfica del evento." },
  impresiones: { key: "impresiones", label: "Impresiones", desc: "Impresiones, cartelería y gráfica." },
  extras: { key: "extras", label: "Extras", desc: "Gastos extra no contemplados." },
  regalos: { key: "regalos", label: "Regalos", desc: "Regalos para invitados o clientes." },
  experiencia: { key: "experiencia", label: "Experiencia", desc: "Experiencias, actividades o salidas contratadas para los invitados." },
  // — Talleres —
  tecnica: { key: "tecnica", label: "Técnica", desc: "Equipamiento técnico del taller." },
  coffee: { key: "coffee", label: "Coffee", desc: "Coffee break del taller." },
  disertanteExterno: { key: "disertanteExterno", label: "Disertante externo", desc: "Honorarios del disertante o expositor externo." },
  // — Jornadas Junior / Senior —
  desayunoCoffee: { key: "desayunoCoffee", label: "Desayuno + coffee", desc: "Desayuno y coffee break de la jornada." },
  almuerzoBcr: { key: "almuerzoBcr", label: "Almuerzo en BCR", desc: "Almuerzo en la Bolsa de Comercio de Rosario." },
  almuerzoFyo: { key: "almuerzoFyo", label: "Almuerzo en fyo", desc: "Almuerzo en fyo." },
  cocktailFyo: { key: "cocktailFyo", label: "Cocktail en fyo", desc: "Cocktail en fyo." },
  carne: { key: "carne", label: "Carne", desc: "Carne para el asado / comida." },
  picadas: { key: "picadas", label: "Picadas", desc: "Picadas y entradas." },
  chopp: { key: "chopp", label: "Chopp", desc: "Chopp y cerveza." },
  otrasCompras: { key: "otrasCompras", label: "Otras compras", desc: "Otras compras de la jornada." },
  trasladoBcr: { key: "trasladoBcr", label: "Traslado a la BCR", desc: "Traslado hacia la Bolsa de Comercio de Rosario." },
  trasladoPuerto: { key: "trasladoPuerto", label: "Traslado al puerto", desc: "Traslado hacia el puerto." },
  segurosClientes: { key: "segurosClientes", label: "Seguros clientes", desc: "Seguros de los clientes participantes." },
  coberturaAudiovisual: { key: "coberturaAudiovisual", label: "Cobertura audiovisual", desc: "Fotografía y video de la jornada." },
}

// Devuelve un CostoItem a partir de una lista de keys (en orden).
function itemsDe(keys: string[]): CostoItem[] {
  return keys.map((k) => COSTO_ITEMS[k])
}

export function costoLabel(key: string): string {
  return COSTO_ITEMS[key]?.label ?? key
}

export function costoDesc(key: string): string {
  return COSTO_ITEMS[key]?.desc ?? ""
}

// Esquema por defecto (eventos de terceros, sector, etc.)
export const COSTOS_DIRECTOS: CostoItem[] = itemsDe([
  "sponsoreo", "cocktail", "merchandising", "activacion", "coberturaAv", "promotoras", "otros",
])
export const COSTOS_INDIRECTOS: CostoItem[] = itemsDe([
  "traslado", "hospedaje", "comida", "otros",
])

export interface CostoScheme {
  directos: CostoItem[]
  indirectos: CostoItem[]
}

// Esquema de detalle de costos según la categoría principal del evento.
// Los costos no son los mismos en todos los eventos.
export function costScheme(catKey: string | null | undefined): CostoScheme {
  switch (catKey) {
    case "internos":
    case "institucionales":
      return {
        directos: itemsDe([
          "salon", "catering", "bebidas", "recepcionistas", "ambientacion",
          "bandaDj", "servicioTecnico", "segurosSeguridad", "impuestosSadaic",
          "cotillon", "sorteos", "traslados", "fotografo", "impresiones",
          "extras", "regalos",
        ]),
        indirectos: [],
      }
    case "talleres":
      return {
        directos: itemsDe([
          "salon", "tecnica", "coffee", "cocktail", "ambientacion", "disertanteExterno",
        ]),
        indirectos: [],
      }
    case "jjunior":
    case "jsenior":
      return {
        directos: itemsDe([
          "desayunoCoffee", "almuerzoBcr", "almuerzoFyo", "cocktailFyo", "carne",
          "picadas", "chopp", "bebidas", "otrasCompras", "trasladoBcr",
          "trasladoPuerto", "segurosClientes", "coberturaAudiovisual", "experiencia",
        ]),
        indirectos: [],
      }
    case "propios":
      return {
        directos: itemsDe([
          "sponsoreo", "cocktail", "merchandising", "activacion", "coberturaAv", "promotoras", "experiencia", "otros",
        ]),
        indirectos: COSTOS_INDIRECTOS,
      }
    case "webinars":
    case "webinars-mercado":
    case "webinars-capital":
    case "webinars-foods":
    case "webinars-usda":
    case "webinars-news":
      return {
        directos: itemsDe(["disertanteExterno"]),
        indirectos: [],
      }
    default:
      return { directos: COSTOS_DIRECTOS, indirectos: COSTOS_INDIRECTOS }
  }
}

// Webinars online: no tienen sponsors, ubicación ni tipo de participación.
const WEBINARS_SIN_DETALLE = new Set([
  "webinars-mercado", "webinars-capital", "webinars-foods", "webinars-usda", "webinars-news",
])

export function esWebinarSinDetalle(e: { primaryCat: string; cats: string[] }): boolean {
  return WEBINARS_SIN_DETALLE.has(e.primaryCat) || e.cats.some((c) => WEBINARS_SIN_DETALLE.has(c))
}

// Cualquier webinar (genérico o de mercado / fyoCapital / fyoFoods).
export function esWebinar(e: { primaryCat: string; cats: string[] }): boolean {
  return [e.primaryCat, ...e.cats].some((c) => !!c && c.startsWith("webinars"))
}

export function esJornada(e: { primaryCat: string; cats: string[] }): boolean {
  return [e.primaryCat, ...e.cats].some((c) => c === "jjunior" || c === "jsenior")
}

// ── Empresas que participan de un evento (fyo / Amauta / ambas) ───────────
export type Empresa = "fyo" | "amauta"

export const EMPRESAS: { value: Empresa; label: string }[] = [
  { value: "fyo", label: "fyo" },
  { value: "amauta", label: "Amauta" },
]

// Si la columna `empresas` aún no está cargada, se deduce de la categoría.
export function empresasDeEvento(e: {
  primaryCat: string
  cats: string[]
  empresas?: string[] | null
}): Empresa[] {
  const guardadas = (e.empresas ?? []).filter(
    (x): x is Empresa => x === "fyo" || x === "amauta",
  )
  if (guardadas.length > 0) return guardadas
  const cats = [e.primaryCat, ...e.cats].filter(Boolean)
  const out: Empresa[] = []
  if (cats.length === 0 || cats.some((c) => c !== "amauta")) out.push("fyo")
  if (cats.includes("amauta")) out.push("amauta")
  return out
}

// ── Categorías del panel de administración ────────────────────────────────
// Las 9 categorías principales. "Eventos del sector" y "Webinars" tienen un
// tipo que se guarda con la misma key de siempre (sector, fyofoods,
// webinars-mercado…), así la barra lateral y los filtros siguen funcionando.
export interface CategoriaForm {
  value: string
  label: string
  subs?: { key: string; label: string }[]
}

export const CATEGORIAS_FORM: CategoriaForm[] = [
  {
    value: "sector",
    label: "Eventos del sector",
    subs: [
      { key: "sector", label: "Granos" },
      { key: "fyofoods", label: "fyoFoods" },
      { key: "fyocapital", label: "fyoCapital" },
      { key: "charlas", label: "Charlas en el marco del congreso" },
    ],
  },
  {
    value: "webinars",
    label: "Webinars",
    subs: [
      { key: "webinars-mercado", label: "Análisis de Mercado" },
      { key: "webinars-capital", label: "fyoCapital" },
      { key: "webinars-foods", label: "fyoFoods" },
      { key: "webinars-usda", label: "Usda en 15" },
      { key: "webinars-news", label: "News en 15" },
    ],
  },
  { value: "talleres", label: "Talleres" },
  { value: "jjunior", label: "Jornadas Junior" },
  { value: "jsenior", label: "Jornadas Senior" },
  { value: "capacitaciones", label: "Capacitaciones especiales" },
  { value: "charlas-clientes", label: "Charlas de mercado" },
  { value: "propios", label: "Eventos propios" },
  { value: "jornadas", label: "Jornadas (solo Amauta)" },
  { value: "internos", label: "Eventos internos" },
  { value: "institucionales", label: "Eventos institucionales" },
]

// Categoría del panel a la que pertenece una key guardada ("fyofoods" → "sector").
export function grupoDeCategoria(key: string | null | undefined): string {
  if (!key) return ""
  if (key === "amauta") return "sector"
  const g = CATEGORIAS_FORM.find(
    (c) => c.value === key || c.subs?.some((s) => s.key === key),
  )
  return g?.value ?? ""
}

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

// El ejercicio arranca en Octubre: Oct 2026 → "26-27", Sep 2026 → "25-26".
// Si la fecha cae fuera de EJERCICIOS, usa el más cercano.
export function periodoActual(fecha: Date = new Date()): { ejercicio: string; mes: string } {
  const year = fecha.getFullYear()
  const month = fecha.getMonth()
  const startYear = month >= 9 ? year : year - 1
  const yy = startYear % 100
  const calculado = `${String(yy).padStart(2, "0")}-${String((yy + 1) % 100).padStart(2, "0")}`
  const mes = `${year}-${String(month + 1).padStart(2, "0")}`

  if ((EJERCICIOS as readonly string[]).includes(calculado)) return { ejercicio: calculado, mes }

  const primero = EJERCICIOS[0]
  const ultimo = EJERCICIOS[EJERCICIOS.length - 1]
  const ejercicio = calculado < primero ? primero : ultimo
  const meses = mesesDeEjercicio(ejercicio)
  return { ejercicio, mes: (calculado < primero ? meses[0] : meses[meses.length - 1]).value }
}

// Ubicaciones de eventos de Amauta: Uruguay primero y luego las provincias de Argentina.
export const PROVINCIAS_AR = [
  "Uruguay",
  "Buenos Aires",
  "CABA",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
] as const
