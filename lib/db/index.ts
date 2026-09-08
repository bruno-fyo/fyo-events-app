import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

// La app apunta a la base corporativa de Supabase cuando SUPABASE_DATABASE_URL
// está definida; si no, usa DATABASE_URL (Neon, base del preview de v0). Esto
// evita chocar con la integración Neon, que es dueña de DATABASE_URL.
const usaSupabase = Boolean(process.env.SUPABASE_DATABASE_URL)
const connectionString = usaSupabase
  ? process.env.SUPABASE_DATABASE_URL
  : process.env.DATABASE_URL

export const pool = new Pool({
  connectionString,
  // Supabase exige TLS. Aceptamos el certificado del pooler sin verificar la
  // cadena completa (comportamiento estándar para el pooler de Supabase).
  ssl: usaSupabase ? { rejectUnauthorized: false } : undefined,
})
export const db = drizzle(pool, { schema })
