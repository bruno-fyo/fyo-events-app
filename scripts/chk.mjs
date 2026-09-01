import pg from "pg"
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const { rows } = await pool.query("SELECT orden, nombre FROM eventos ORDER BY orden")
rows.forEach((r) => console.log(`${r.orden}. ${r.nombre}`))
await pool.end()
