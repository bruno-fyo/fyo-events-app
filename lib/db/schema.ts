import {
  pgTable,
  serial,
  text,
  bigint,
  integer,
  timestamp,
  jsonb,
  date,
} from "drizzle-orm/pg-core"

export interface Contacto {
  nombre: string
  email: string
  cargo?: string
}

export interface CostoDetalle {
  directos: Record<string, number>
  indirectos: Record<string, number>
}

// Un día del evento: fecha + horario de inicio y fin de ESE día.
export interface DiaEvento {
  fecha: string // "YYYY-MM-DD"
  horaInicio: string // "HH:MM"
  horaFin: string // "HH:MM"
}

// Material de difusión de una empresa: un único link a la carpeta de OneDrive / SharePoint.
export interface ComunicacionLinks {
  carpeta: string
  // Excel compartido con el listado de clientes a invitar (lo usa el reporte de invitación).
  invitados: string
}

export type Comunicaciones = Record<"fyo" | "amauta", ComunicacionLinks>

export const COMUNICACION_VACIA: ComunicacionLinks = { carpeta: "", invitados: "" }

export interface Lead {
  nombre: string
  empresa?: string
  email?: string
}

export const eventos = pgTable("eventos", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  nombreCorto: text("nombre_corto"),
  fecha: text("fecha").notNull().default(""),
  fechaInicio: date("fecha_inicio"),
  fechaFin: date("fecha_fin"),
  // Cronograma día por día (fuente de verdad de fechas/horarios).
  dias: jsonb("dias").$type<DiaEvento[]>().notNull().default([]),
  mes: text("mes").notNull().default(""),
  ejercicio: text("ejercicio").notNull().default("25-26"),
  // Ejercicio al que se imputan los costos del evento (24-25 / 25-26 / 26-27).
  ejercicioCostos: text("ejercicio_costos").notNull().default(""),
  horario: text("horario").notNull().default(""),
  horaInicio: text("hora_inicio").notNull().default(""),
  horaFin: text("hora_fin").notNull().default(""),
  ubicacion: text("ubicacion").notNull().default(""),
  tipoAccion: text("tipo_accion").notNull().default(""),
  participacion: jsonb("participacion").$type<string[]>().notNull().default([]),
  participacionAmauta: jsonb("participacion_amauta").$type<string[]>().notNull().default([]),
  // bigint with mode "number" so costs come back as JS numbers
  costoTotal: bigint("costo_total", { mode: "number" }).notNull().default(0),
  costoDirecto: bigint("costo_directo", { mode: "number" })
    .notNull()
    .default(0),
  costoIndirecto: bigint("costo_indirecto", { mode: "number" })
    .notNull()
    .default(0),
  // costo_2324 queda dormido en la base (histórico); ya no se usa en la UI
  costo2324: bigint("costo_2324", { mode: "number" }).notNull().default(0),
  costo2526: bigint("costo_2526", { mode: "number" }).notNull().default(0),
  costoDetalle: jsonb("costo_detalle")
    .$type<CostoDetalle>()
    .notNull()
    .default({ directos: {}, indirectos: {} }),
  costoDetalleAmauta: jsonb("costo_detalle_amauta")
    .$type<CostoDetalle>()
    .notNull()
    .default({ directos: {}, indirectos: {} }),
  web: text("web").notNull().default(""),
  estado: text("estado").notNull().default("planned"),
  cats: jsonb("cats").$type<string[]>().notNull().default([]),
  primaryCat: text("primary_cat").notNull().default(""),
  descripcion: text("descripcion").notNull().default(""),
  propuesta: text("propuesta").notNull().default(""),
  propuestaAmauta: text("propuesta_amauta").notNull().default(""),
  empresas: jsonb("empresas").$type<string[]>().notNull().default([]),
  subtipo: text("subtipo").notNull().default(""),
  provincia: text("provincia").notNull().default(""),
  perfilAsistentes: text("perfil_asistentes").notNull().default(""),
  auspiciantes: text("auspiciantes").notNull().default(""),

  contacto: jsonb("contacto")
    .$type<Contacto>()
    .notNull()
    .default({ nombre: "", email: "" }),
  contactoAmauta: jsonb("contacto_amauta")
    .$type<Contacto>()
    .notNull()
    .default({ nombre: "", email: "" }),
  outlookLink: text("outlook_link").notNull().default(""),
  formsLink: text("forms_link").notNull().default(""),
  spLink: text("sp_link").notNull().default(""),
  powerBiLink: text("power_bi_link").notNull().default(""),
  comunicaciones: jsonb("comunicaciones")
    .$type<Comunicaciones>()
    .notNull()
    .default({
      fyo: { carpeta: "", invitados: "" },
      amauta: { carpeta: "", invitados: "" },
    }),
  leads: jsonb("leads").$type<Lead[]>().notNull().default([]),
  encuestasRespuestas: jsonb("encuestas_respuestas")
    .$type<string[]>()
    .notNull()
    .default([]),
  orden: integer("orden").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export type EventoRow = typeof eventos.$inferSelect
export type NewEventoRow = typeof eventos.$inferInsert
