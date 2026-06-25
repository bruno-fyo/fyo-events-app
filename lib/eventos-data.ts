// ──────────────────────────────────────────────────────────────────────────
// DATOS DE EVENTOS — PLACEHOLDER
// Reemplazá el array `eventos` con el bloque de datos exacto que vas a pasar.
// Mantené la misma forma (interface Evento) para que todo siga funcionando.
// ──────────────────────────────────────────────────────────────────────────

export type EstadoEvento =
  | "Planificado"
  | "En proceso"
  | "Realizado"
  | "No participamos"

export interface Evento {
  id: string
  nombre: string
  fecha: string // ISO: "2025-09-12"
  ubicacion: string
  tipoAccion: string
  costoTotal: number // en pesos, 0 si aún no asignado
  web: string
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

// 21 eventos de ejemplo (datos ficticios — reemplazar)
export const eventos: Evento[] = [
  {
    id: "1",
    nombre: "Expoagro 2025",
    fecha: "2025-03-11",
    ubicacion: "San Nicolás, Buenos Aires",
    tipoAccion: "Stand institucional",
    costoTotal: 8500000,
    web: "https://www.expoagro.com.ar",
    estado: "Realizado",
  },
  {
    id: "2",
    nombre: "AgroActiva 2025",
    fecha: "2025-06-04",
    ubicacion: "Armstrong, Santa Fe",
    tipoAccion: "Auspicio",
    costoTotal: 4200000,
    web: "https://www.agroactiva.com",
    estado: "Realizado",
  },
  {
    id: "3",
    nombre: "Congreso Aapresid",
    fecha: "2025-08-06",
    ubicacion: "Rosario, Santa Fe",
    tipoAccion: "Charla técnica",
    costoTotal: 2100000,
    web: "https://www.aapresid.org.ar",
    estado: "En proceso",
  },
  {
    id: "4",
    nombre: "Jornada A Todo Trigo",
    fecha: "2025-05-15",
    ubicacion: "Mar del Plata, Buenos Aires",
    tipoAccion: "Patrocinio",
    costoTotal: 1800000,
    web: "https://www.atodotrigo.com.ar",
    estado: "Realizado",
  },
  {
    id: "5",
    nombre: "Expo Rural Palermo",
    fecha: "2025-07-24",
    ubicacion: "CABA",
    tipoAccion: "Stand institucional",
    costoTotal: 6300000,
    web: "https://exposicionrural.com.ar",
    estado: "Planificado",
  },
  {
    id: "6",
    nombre: "Fina 2025",
    fecha: "2025-04-09",
    ubicacion: "Rafaela, Santa Fe",
    tipoAccion: "Auspicio",
    costoTotal: 0,
    web: "https://www.fina.org.ar",
    estado: "No participamos",
  },
  {
    id: "7",
    nombre: "Maizar 2025",
    fecha: "2025-05-28",
    ubicacion: "CABA",
    tipoAccion: "Charla técnica",
    costoTotal: 950000,
    web: "https://maizar.org.ar",
    estado: "Realizado",
  },
  {
    id: "8",
    nombre: "AgroShow Cabrera",
    fecha: "2025-09-18",
    ubicacion: "Córdoba",
    tipoAccion: "Stand institucional",
    costoTotal: 1500000,
    web: "https://www.agroshow.com.ar",
    estado: "Planificado",
  },
  {
    id: "9",
    nombre: "Encuentro Crea Regional",
    fecha: "2025-10-02",
    ubicacion: "Pergamino, Buenos Aires",
    tipoAccion: "Patrocinio",
    costoTotal: 0,
    web: "https://www.crea.org.ar",
    estado: "Planificado",
  },
  {
    id: "10",
    nombre: "Expo Verde Esperanza",
    fecha: "2025-08-22",
    ubicacion: "Esperanza, Santa Fe",
    tipoAccion: "Auspicio",
    costoTotal: 780000,
    web: "https://expoverde.com.ar",
    estado: "En proceso",
  },
  {
    id: "11",
    nombre: "Tecnódromo Agrícola",
    fecha: "2025-11-06",
    ubicacion: "Venado Tuerto, Santa Fe",
    tipoAccion: "Demostración a campo",
    costoTotal: 2400000,
    web: "https://www.tecnodromo.com.ar",
    estado: "Planificado",
  },
  {
    id: "12",
    nombre: "Jornada Ganadera del Norte",
    fecha: "2025-09-30",
    ubicacion: "Reconquista, Santa Fe",
    tipoAccion: "Charla técnica",
    costoTotal: 0,
    web: "https://example.com/ganadera-norte",
    estado: "No participamos",
  },
  {
    id: "13",
    nombre: "Agro en Punta",
    fecha: "2026-01-08",
    ubicacion: "Punta del Este, Uruguay",
    tipoAccion: "Stand institucional",
    costoTotal: 5100000,
    web: "https://www.agroenpunta.com",
    estado: "Planificado",
  },
  {
    id: "14",
    nombre: "Expochacra 2026",
    fecha: "2026-03-10",
    ubicacion: "Carmen de Areco, Buenos Aires",
    tipoAccion: "Auspicio",
    costoTotal: 3900000,
    web: "https://expochacra.com.ar",
    estado: "Planificado",
  },
  {
    id: "15",
    nombre: "Simposio Fertilizar",
    fecha: "2025-05-13",
    ubicacion: "Rosario, Santa Fe",
    tipoAccion: "Charla técnica",
    costoTotal: 670000,
    web: "https://www.fertilizar.org.ar",
    estado: "Realizado",
  },
  {
    id: "16",
    nombre: "Caprove Reunión Anual",
    fecha: "2025-10-21",
    ubicacion: "CABA",
    tipoAccion: "Patrocinio",
    costoTotal: 0,
    web: "https://www.caprove.com.ar",
    estado: "En proceso",
  },
  {
    id: "17",
    nombre: "Agroindustria Pampeana",
    fecha: "2025-11-19",
    ubicacion: "Santa Rosa, La Pampa",
    tipoAccion: "Stand institucional",
    costoTotal: 1250000,
    web: "https://example.com/agroindustria-pampeana",
    estado: "Planificado",
  },
  {
    id: "18",
    nombre: "Expo Lechera Sunchales",
    fecha: "2025-09-05",
    ubicacion: "Sunchales, Santa Fe",
    tipoAccion: "Auspicio",
    costoTotal: 540000,
    web: "https://example.com/expo-lechera",
    estado: "Realizado",
  },
  {
    id: "19",
    nombre: "Jornada de Siembra Directa",
    fecha: "2025-04-24",
    ubicacion: "Marcos Juárez, Córdoba",
    tipoAccion: "Demostración a campo",
    costoTotal: 320000,
    web: "https://example.com/siembra-directa",
    estado: "Realizado",
  },
  {
    id: "20",
    nombre: "Foro de Agronegocios",
    fecha: "2025-12-03",
    ubicacion: "Rosario, Santa Fe",
    tipoAccion: "Charla técnica",
    costoTotal: 0,
    web: "https://example.com/foro-agronegocios",
    estado: "Planificado",
  },
  {
    id: "21",
    nombre: "Expo Maquinaria del Centro",
    fecha: "2026-02-18",
    ubicacion: "Río Cuarto, Córdoba",
    tipoAccion: "Stand institucional",
    costoTotal: 2750000,
    web: "https://example.com/expo-maquinaria",
    estado: "Planificado",
  },
]

// ──────────────────────────────────────────────────────────────────────────
// COMPARATIVO DE COSTOS POR TEMPORADA (23-24 vs 24-25)
// ──────────────────────────────────────────────────────────────────────────

export interface ComparativoCosto {
  categoria: string
  temporada2324: number
  temporada2425: number
}

export const comparativoCostos: ComparativoCosto[] = [
  { categoria: "Stand institucional", temporada2324: 18200000, temporada2425: 24400000 },
  { categoria: "Auspicio", temporada2324: 9800000, temporada2425: 9180000 },
  { categoria: "Charla técnica", temporada2324: 3100000, temporada2425: 4390000 },
  { categoria: "Patrocinio", temporada2324: 5400000, temporada2425: 1800000 },
  { categoria: "Demostración a campo", temporada2324: 1900000, temporada2425: 2720000 },
]

// Total temporada anterior (23-24) para el comparativo del header
export const totalTemporada2324 = comparativoCostos.reduce(
  (acc, c) => acc + c.temporada2324,
  0,
)
