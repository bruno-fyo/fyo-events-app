import { createClient, type SupabaseClient } from "@supabase/supabase-js"

// Acceso a la base corporativa vía la API REST de Supabase (PostgREST).
// Va por HTTPS (Cloudflare), por lo que es alcanzable tanto desde el deploy de
// Vercel como desde el preview de v0 (a diferencia del Postgres directo).
//
// Usamos la SERVICE_ROLE key: la app corre 100% server-side (Server Actions) y
// necesita bypassear el RLS que dejamos forzado y cerrado para anon. NUNCA se
// expone al cliente.
const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://prmrwmhitkqvfrkmpnkv.supabase.co"

const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY

// Cliente disponible solo si hay service_role key configurada. Si no, la app
// cae al acceso por Drizzle/Neon del preview (ver app/actions/eventos.ts).
export const supabaseAdmin: SupabaseClient | null = SERVICE_KEY
  ? createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null

export const usaSupabaseRest = Boolean(supabaseAdmin)

// ---- Conversión camelCase <-> snake_case (columnas reales de la tabla) ----

function camelToSnake(key: string): string {
  return key.replace(/([A-Z0-9]+)/g, (m) => "_" + m.toLowerCase())
}

function snakeToCamel(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())
}

export function toSnakeRow(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) out[camelToSnake(k)] = v
  return out
}

export function toCamelRow(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) out[snakeToCamel(k)] = v
  return out
}
