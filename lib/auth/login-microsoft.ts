import { createClient } from "@/lib/supabase/client"

// Mail.Send (delegado) permite enviar mails desde la cuenta del propio usuario
// vía Microsoft Graph con el token que Azure entrega al iniciar sesión.
const SCOPES = "email openid profile offline_access Mail.Send"

export async function iniciarLoginMicrosoft(opts: { elegirCuenta?: boolean } = {}) {
  const supabase = createClient()
  return supabase.auth.signInWithOAuth({
    provider: "azure",
    options: {
      scopes: SCOPES,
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
