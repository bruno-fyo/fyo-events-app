import { createClient } from "@/lib/supabase/client"
import { NEXT_COOKIE, rutaInternaSegura } from "@/lib/auth/next-path"

// Mail.Send (delegado) permite enviar mails desde la cuenta del propio usuario
// vía Microsoft Graph con el token que Azure entrega al iniciar sesión.
const SCOPES = "email openid profile offline_access Mail.Send"

// Solo se piden al reconectar desde la invitación a clientes: Mail.ReadWrite
// para responder dentro del mismo hilo y Files.Read.All para leer el Excel
// compartido de invitados. El login común no los necesita.
const SCOPE_BANDEJA = "Mail.ReadWrite Files.Read.All"

export async function iniciarLoginMicrosoft(
  opts: { elegirCuenta?: boolean; next?: string | null; permisoBandeja?: boolean } = {},
) {
  // Guardamos a dónde volver en una cookie: el redirectTo de preview pasa por
  // el proxy de v0 y no conserva query params propios.
  const next = rutaInternaSegura(opts.next)
  // Microsoft bloquea su login dentro de un iframe ("Este contenido está
  // bloqueado"). Si estamos embebidos, abrimos el flujo en una pestaña nueva
  // de la propia app para que las cookies de PKCE queden en esa pestaña.
  if (window.self !== window.top) {
    const params = new URLSearchParams()
    if (opts.permisoBandeja) params.set("bandeja", "1")
    params.set("next", next ?? `${window.location.pathname}${window.location.search}`)
    window.open(`/auth/reconectar?${params.toString()}`, "_blank", "noopener")
    return { data: { provider: "azure" as const, url: null }, error: null }
  }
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
