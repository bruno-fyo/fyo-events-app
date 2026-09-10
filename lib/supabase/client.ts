import { createBrowserClient } from "@supabase/ssr"

// Cliente de Supabase para el navegador (login OAuth con Azure Entra ID).
// Usa la anon key (pública); nunca la service_role.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // Cookies seguras en producción; en dev quedan sin `secure` para localhost.
      cookieOptions: { secure: process.env.NODE_ENV === "production" },
    },
  )
}
