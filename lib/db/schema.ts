import {
  pgTable,
  serial,
  text,
  bigint,
  integer,
  timestamp,
} from "drizzle-orm/pg-core"

export const eventos = pgTable("eventos", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  nombreCorto: text("nombre_corto"),
  fecha: text("fecha").notNull().default(""),
  ubicacion: text("ubicacion").notNull().default(""),
  tipoAccion: text("tipo_accion").notNull().default(""),
  // bigint with mode "number" so costs come back as JS numbers
  costoTotal: bigint("costo_total", { mode: "number" }).notNull().default(0),
  costo2324: bigint("costo_2324", { mode: "number" }).notNull().default(0),
  web: text("web").notNull().default(""),
  estado: text("estado").notNull().default("Planificado"),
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
