import { Pool } from "pg"

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

// ── 1. Agregar columnas nuevas (idempotente) ──────────────────────────────
const columns = [
  `horario text NOT NULL DEFAULT ''`,
  `participacion jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `costo_directo bigint NOT NULL DEFAULT 0`,
  `costo_indirecto bigint NOT NULL DEFAULT 0`,
  `costo_detalle jsonb NOT NULL DEFAULT '{"directos":{},"indirectos":{}}'::jsonb`,
  `cats jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `primary_cat text NOT NULL DEFAULT ''`,
  `descripcion text NOT NULL DEFAULT ''`,
  `propuesta text NOT NULL DEFAULT ''`,
  `perfil_asistentes text NOT NULL DEFAULT ''`,
  `auspiciantes text NOT NULL DEFAULT ''`,
  `contacto jsonb NOT NULL DEFAULT '{"nombre":"","email":""}'::jsonb`,
  `outlook_link text NOT NULL DEFAULT ''`,
  `forms_link text NOT NULL DEFAULT ''`,
  `sp_link text NOT NULL DEFAULT ''`,
  `power_bi_link text NOT NULL DEFAULT ''`,
  `leads jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `encuestas_respuestas jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `fecha_inicio date`,
  `mes text NOT NULL DEFAULT ''`,
  `ejercicio text NOT NULL DEFAULT '25-26'`,
]

for (const col of columns) {
  const name = col.split(" ")[0]
  await pool.query(`ALTER TABLE eventos ADD COLUMN IF NOT EXISTS ${col}`)
  console.log("col ok:", name)
}

// ── 2. Datos autoritativos por evento (del prompt) ─────────────────────────
// estado codes: done | process | planned | no
const data = [
  { id: 1, estado: "done", cats: ["fyofoods"], primary: "fyofoods", fi: "2025-10-04", mes: "2025-10", ej: "25-26" },
  { id: 2, estado: "done", cats: ["charlas"], primary: "charlas", fi: "2025-11-04", mes: "2025-11", ej: "25-26" },
  { id: 3, estado: "done", cats: ["charlas"], primary: "charlas", fi: "2025-11-06", mes: "2025-11", ej: "25-26" },
  { id: 4, estado: "done", cats: ["fyofoods"], primary: "fyofoods", fi: "2026-01-26", mes: "2026-01", ej: "25-26" },
  { id: 5, estado: "done", cats: ["charlas", "sector"], primary: "charlas", fi: "2026-03-10", mes: "2026-03", ej: "25-26" },
  { id: 6, estado: "done", cats: ["sector"], primary: "sector", fi: "2026-04-08", mes: "2026-04", ej: "25-26" },
  { id: 7, estado: "done", cats: ["sector", "charlas"], primary: "sector", fi: "2026-04-21", mes: "2026-04", ej: "25-26" },
  { id: 8, estado: "done", cats: ["sector", "charlas"], primary: "sector", fi: "2026-05-14", mes: "2026-05", ej: "25-26" },
  { id: 9, estado: "no", cats: ["fyofoods"], primary: "fyofoods", fi: "2026-05-18", mes: "2026-05", ej: "25-26" },
  { id: 10, estado: "done", cats: ["sector"], primary: "sector", fi: "2026-05-27", mes: "2026-05", ej: "25-26" },
  { id: 11, estado: "no", cats: ["sector"], primary: "sector", fi: "2026-06-03", mes: "2026-06", ej: "25-26" },
  { id: 12, estado: "no", cats: ["sector"], primary: "sector", fi: "2026-06-11", mes: "2026-06", ej: "25-26" },
  { id: 13, estado: "process", cats: ["fyofoods"], primary: "fyofoods", fi: "2026-06-09", mes: "2026-06", ej: "25-26" },
  { id: 14, estado: "process", cats: ["sector", "charlas"], primary: "sector", fi: "2026-06-30", mes: "2026-06", ej: "25-26" },
  { id: 15, estado: "process", cats: ["fyofoods"], primary: "fyofoods", fi: "2026-07-01", mes: "2026-07", ej: "25-26" },
  { id: 16, estado: "planned", cats: ["charlas"], primary: "charlas", fi: "2026-08-04", mes: "2026-08", ej: "25-26" },
  { id: 17, estado: "planned", cats: ["sector"], primary: "sector", fi: "2026-08-20", mes: "2026-08", ej: "25-26" },
  { id: 18, estado: "no", cats: ["sector"], primary: "sector", fi: "2026-09-30", mes: "2026-09", ej: "25-26" },
  { id: 19, estado: "planned", cats: ["fyofoods"], primary: "fyofoods", fi: "2026-10-17", mes: "2026-10", ej: "26-27" },
  { id: 20, estado: "no", cats: ["sector"], primary: "sector", fi: "2026-10-21", mes: "2026-10", ej: "26-27" },
  { id: 21, estado: "planned", cats: ["sector"], primary: "sector", fi: null, mes: "", ej: "25-26" },
]

for (const d of data) {
  await pool.query(
    `UPDATE eventos SET estado = $1, cats = $2::jsonb, primary_cat = $3,
       fecha_inicio = $4, mes = $5, ejercicio = $6, updated_at = now()
     WHERE id = $7`,
    [d.estado, JSON.stringify(d.cats), d.primary, d.fi, d.mes, d.ej, d.id],
  )
  console.log("row ok:", d.id)
}

const { rows } = await pool.query(
  "SELECT estado, count(*) FROM eventos GROUP BY estado ORDER BY estado",
)
console.log("estados:", JSON.stringify(rows))

await pool.end()
console.log("MIGRATION DONE")
