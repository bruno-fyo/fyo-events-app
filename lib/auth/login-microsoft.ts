import { createClient } from "@/lib/supabase/client"
import { NEXT_COOKIE, rutaInternaSegura } from "@/lib/auth/next-path"

// Mail.Send (delegado) permite enviar mails desde la cuenta del propio usuario
// vía Microsoft Graph con el token que Azure entrega al iniciar sesión.
const SCOPES = "email openid profile offline_access Mail.Send"

// Mail.ReadWrite solo se pide al reconectar desde la invitación a clientes
// (para responder dentro del mismo hilo); el login común no lo necesita.
const SCOPE_BANDEJA = "Mail.ReadWrite"

export async function iniciarLoginMicrosoft(
  opts: { elegirCuenta?: boolean; next?: string | null; permisoBandeja?: boolean } = {},
) {
  // Guardamos a dónde volver en una cookie: el redirectTo de preview pasa por
  // el proxy de v0 y no conserva query params propios.
  const next = rutaInternaSegura(opts.next)
  if (next) {
    document.cookie = `${NEXT_COOKIE}=${encodeURIComponent(next)}; path=/; max-age=600; samesite=lax; secure`
  }
  const supabase = createClient()
  return supabase.auth.signInWithOAuth({
    provider: "azure",
    options: {
      scopes: opts.permisoBandeja ? `${SCOPES} ${SCOPE_BANDEJA}` : SCOPES,
      // Tras cerrar sesión, Microsoft vuelve a pedir la cuenta en vez de
      // reingresar en silencio con la última usada.
      queryParams: opts.elegirCuenta ? { prompt: "select_account" } : undefined,
      // Ruteamos el callback por el proxy de v0 en preview; en producción
      // cae al /auth/callback del propio dominio, que intercambia el code.
      redirectTo:
        process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
        `${window.location.origin}/auth/callback`,
    },
  })
}
