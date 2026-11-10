import type { Encuentro, EncuentrosData } from "./encuentros"

const encuentros: Encuentro[] = [
  { grupo: "Agropecuaria Los Talas", categoria: "Cliente", nombre: "Martín Ferreyra", puesto: "Director" },
  { grupo: "Agropecuaria Los Talas", categoria: "Cliente", nombre: "Lucía Ferreyra", puesto: "Administración" },
  { grupo: "Establecimiento La Esperanza", categoria: "Cliente", nombre: "Diego Bustos", puesto: "Productor" },
  { grupo: "Grupo Pampa Norte", categoria: "Cliente", nombre: "Carolina Ibáñez", puesto: "Gerente comercial" },
  { grupo: "Hnos. Giordano S.A.", categoria: "Cliente Presupuestado", nombre: "Pablo Giordano", puesto: "Socio gerente" },
  { grupo: "Campos del Litoral", categoria: "Cliente Presupuestado", nombre: "Federico Ríos", puesto: "Responsable de comercialización" },
  { grupo: "Don Aurelio Agro", categoria: "Cliente Presupuestado", nombre: "Valeria Méndez", puesto: "Ingeniera agrónoma" },
  { grupo: "La Celina S.R.L.", categoria: "Prospecto Asignado", nombre: "Juan Ignacio Paz", puesto: "Productor" },
  { grupo: "Agronegocios del Sur", categoria: "Prospecto Asignado", nombre: "Sofía Castro", puesto: "Gerente de finanzas" },
  { grupo: "Estancia San Lorenzo", categoria: "Prospecto Convertido", nombre: "Ricardo Villalba", puesto: "Propietario" },
]

const grupos = new Set(encuentros.map((e) => e.grupo)).size
const porCategoria = new Map<string, Set<string>>()
for (const e of encuentros) {
  if (!porCategoria.has(e.categoria)) porCategoria.set(e.categoria, new Set())
  porCategoria.get(e.categoria)!.add(e.grupo)
}

export const ENCUENTROS_DEMO: EncuentrosData = {
  encuentros,
  porCategoria: [...porCategoria]
    .map(([categoria, g]) => ({ categoria, grupos: g.size }))
    .sort((a, b) => b.grupos - a.grupos),
  cartera: {
    linea: "Granos Vendedor",
    grupos,
    presupuestoGrupos: 186_500,
    presupuestoTotal: 1_240_000,
    realGrupos: 142_300,
    realTotal: 1_085_000,
  },
  actualizadoAt: "2026-07-24T13:30:00.000Z",
}
