// ──────────────────────────────────────────────────────────────────────────
// DATOS DE EVENTOS DE TERCEROS — fyo · ejercicio 2025·2026
// ──────────────────────────────────────────────────────────────────────────

export type EstadoEvento =
  | "Planificado"
  | "En proceso"
  | "Realizado"
  | "No participamos"

export interface Evento {
  id: string
  nombre: string
  fecha: string // texto de visualización, ej: "4-8 Oct 2025"
  ubicacion: string
  tipoAccion: string
  costoTotal: number // temporada 24-25, 0 si aún no asignado
  costo2324: number // temporada 23-24
  web: string // puede estar vacío
  estado: EstadoEvento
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

export const eventos: Evento[] = [
  { id: "1", nombre: "ANUGA", fecha: "4-8 Oct 2025", ubicacion: "Colonia, Alemania", tipoAccion: "Stand de fyoFoods", costoTotal: 13535000, costo2324: 2969050, web: "https://www.anuga.com/", estado: "Realizado" },
  { id: "2", nombre: "CREA Santa Isabel", fecha: "4 Nov 2025", ubicacion: "MSU S.A. Villa Cañás", tipoAccion: "Disertación", costoTotal: 0, costo2324: 0, web: "", estado: "Realizado" },
  { id: "3", nombre: "AILAT25", fecha: "6 Nov 2025", ubicacion: "Centro de Convenciones BsAs", tipoAccion: "Disertación", costoTotal: 0, costo2324: 0, web: "https://ai-lat.com/", estado: "Realizado" },
  { id: "4", nombre: "GULFOOD", fecha: "26-30 Ene 2026", ubicacion: "Dubai World Trade Center", tipoAccion: "Stand fyoFoods + Biond + BrasilAgro", costoTotal: 30417036, costo2324: 0, web: "https://www.gulfood.com/", estado: "Realizado" },
  { id: "5", nombre: "EXPOAGRO", fecha: "10-13 Mar 2026", ubicacion: "San Nicolás, Buenos Aires", tipoAccion: "Merchandising + Charla de mercados", costoTotal: 547130, costo2324: 0, web: "https://www.expoagro.com.ar/", estado: "Realizado" },
  { id: "6", nombre: "EXPO PROGRANO", fecha: "8-9 Abr 2026", ubicacion: "Las Lajitas, Salta", tipoAccion: "Sponsoreo Plata", costoTotal: 1391500, costo2324: 815340, web: "https://prograno.org/expo/", estado: "Realizado" },
  { id: "7", nombre: "CDA", fecha: "21 Abr 2026", ubicacion: "GoldenCenter, CABA", tipoAccion: "Sponsoreo Platino + Disertación fyoCapital", costoTotal: 53806460, costo2324: 20639524, web: "https://cda.enfasis.com/", estado: "Realizado" },
  { id: "8", nombre: "A TODO TRIGO", fecha: "14-15 May 2026", ubicacion: "Sheraton, Mar del Plata", tipoAccion: "Sponsoreo Preferencial + Charla fyoCapital", costoTotal: 36865210, costo2324: 9227190, web: "https://www.atodotrigo.com.ar/", estado: "Realizado" },
  { id: "9", nombre: "APAS SHOW", fecha: "18-21 May 2026", ubicacion: "Expo Center Norte, São Paulo", tipoAccion: "A definir", costoTotal: 0, costo2324: 0, web: "https://apasshow.com/", estado: "No participamos" },
  { id: "10", nombre: "MAIZAR", fecha: "27 May 2026", ubicacion: "GoldenCenter, CABA", tipoAccion: "Sponsoreo Elite", costoTotal: 26186300, costo2324: 8381640, web: "https://www.congresomaizar.org.ar/", estado: "Realizado" },
  { id: "11", nombre: "AGROACTIVA", fecha: "3-6 Jun 2026", ubicacion: "Armstrong, Santa Fe", tipoAccion: "A definir", costoTotal: 0, costo2324: 789320, web: "https://agroactiva.com/", estado: "No participamos" },
  { id: "12", nombre: "PURO GIRASOL", fecha: "11 Jun 2026", ubicacion: "Trenque Lauquen, Buenos Aires", tipoAccion: "A definir", costoTotal: 0, costo2324: 0, web: "https://www.purogirasol.com.ar/", estado: "No participamos" },
  { id: "13", nombre: "ALIMENTEC", fecha: "9-12 Jun 2026", ubicacion: "Corferias, Bogotá", tipoAccion: "Caminantes", costoTotal: 0, costo2324: 0, web: "https://feriaalimentec.com/", estado: "En proceso" },
  { id: "14", nombre: "SEMINARIO ACSOJA", fecha: "30 Jun 2026", ubicacion: "Bolsa de Comercio Rosario", tipoAccion: "Sponsoreo Oro + Disertación de mercados", costoTotal: 7200000, costo2324: 3486500, web: "https://www.seminarioacsoja.org.ar/", estado: "En proceso" },
  { id: "15", nombre: "CLERA", fecha: "1 Jul 2026", ubicacion: "Hotel Alejandro 1° - Salta", tipoAccion: "Sponsoreo General", costoTotal: 969500, costo2324: 1384746, web: "https://www.cleraonline.com.ar/", estado: "En proceso" },
  { id: "16", nombre: "AAPRESID", fecha: "4-6 Ago 2026", ubicacion: "Metropolitano, Rosario", tipoAccion: "-", costoTotal: 0, costo2324: 0, web: "https://congreso.aapresid.org.ar/", estado: "Planificado" },
  { id: "17", nombre: "EXPO RURAL SALTA", fecha: "20-23 Ago 2026", ubicacion: "Salta", tipoAccion: "-", costoTotal: 0, costo2324: 0, web: "", estado: "Planificado" },
  { id: "18", nombre: "CONGRESO INTERNACIONAL DE MAIZ", fecha: "30 Sep - 1 Oct 2026", ubicacion: "Metropolitano, Rosario", tipoAccion: "-", costoTotal: 0, costo2324: 0, web: "https://congresointernacionaldemaiz.com.ar/", estado: "No participamos" },
  { id: "19", nombre: "SIAL", fecha: "17-21 Oct 2026", ubicacion: "Parc Nord Villepinte, París", tipoAccion: "-", costoTotal: 0, costo2324: 0, web: "https://www.sialparis.com/", estado: "Planificado" },
  { id: "20", nombre: "CONGRESO NACIONAL DE TRIGO", fecha: "21-23 Oct 2026", ubicacion: "Bolsa de Comercio, Rosario", tipoAccion: "-", costoTotal: 0, costo2324: 0, web: "", estado: "No participamos" },
  { id: "21", nombre: "AV2040", fecha: "A confirmar", ubicacion: "Plaza Galicia, CABA", tipoAccion: "-", costoTotal: 0, costo2324: 0, web: "", estado: "Planificado" },
]

// ──────────────────────────────────────────────────────────────────────────
// COMPARATIVO DE COSTOS POR EVENTO (temporada 23-24 vs 24-25)
// ──────────────────────────────────────────────────────────────────────────

export interface ComparativoCosto {
  categoria: string
  temporada2324: number
  temporada2425: number
}

export const comparativoCostos: ComparativoCosto[] = [
  { categoria: "ANUGA", temporada2324: 2969050, temporada2425: 13535000 },
  { categoria: "EXPO PROGRANO", temporada2324: 815340, temporada2425: 1391500 },
  { categoria: "CDA", temporada2324: 20639524, temporada2425: 53806460 },
  { categoria: "A TODO TRIGO", temporada2324: 9227190, temporada2425: 36865210 },
  { categoria: "MAIZAR", temporada2324: 8381640, temporada2425: 26186300 },
  { categoria: "AGROACTIVA", temporada2324: 789320, temporada2425: 0 },
  { categoria: "CLERA", temporada2324: 1384746, temporada2425: 969500 },
  { categoria: "ACSOJA", temporada2324: 3486500, temporada2425: 7200000 },
  { categoria: "GULFOOD", temporada2324: 0, temporada2425: 30417036 },
  { categoria: "EXPOAGRO", temporada2324: 0, temporada2425: 547130 },
]

// ──────────────────────────────────────────────────────────────────────────
// MÉTRICAS DEL EJERCICIO
// ──────────────────────────────────────────────────────────────────────────

export const metricas = {
  totalEventos: 21,
  inversionTotal: 170918136,
  eventosConCosto: 9,
  totalCosto2324: 47693310,
  variacionPct: 258,
}
