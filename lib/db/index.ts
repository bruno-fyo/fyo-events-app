import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

// La app apunta a la base corporativa de Supabase cuando SUPABASE_DATABASE_URL
// está definida; si no, usa DATABASE_URL (Neon, base del preview de v0). Esto
// evita chocar con la integración Neon, que es dueña de DATABASE_URL.
const connectionString =
  process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL

export const pool = new Pool({ connectionString })
export const db = drizzle(pool, { schema })
