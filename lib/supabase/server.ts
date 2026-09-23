import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

// Cliente de Supabase para el servidor (intercambio del code en el callback).
// Con Fluid compute: crear siempre uno nuevo por request, nunca global.
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: { secure: process.env.NODE_ENV === "production" },
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // Llamado desde un Server Component: se puede ignorar si el
            // refresco de sesión vive en el proxy.
          }
        },
      },
    },
  )
}
