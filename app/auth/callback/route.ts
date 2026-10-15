import { createClient } from "@/lib/supabase/server"
import { esEmailPermitido } from "@/lib/auth/dominios"
import { GRAPH_TOKEN_COOKIE, GRAPH_TOKEN_MAX_AGE } from "@/lib/email/graph"
import { NEXT_COOKIE, rutaInternaSegura } from "@/lib/auth/next-path"
import { NextRequest, NextResponse } from "next/server"

// Intercambia el ?code= de Supabase (PKCE) por una sesión y redirige a la app.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  const cookieNext = request.cookies.get(NEXT_COOKIE)?.value
  const next =
    rutaInternaSegura(searchParams.get("next")) ??
    rutaInternaSegura(cookieNext ? decodeURIComponent(cookieNext) : null) ??
    "/"

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Solo cuentas @fyo.com o @amauta.ag: si el dominio no coincide,
      // cerramos la sesión recién creada y volvemos al login con el aviso.
      if (!esEmailPermitido(data.user?.email)) {
        await supabase.auth.signOut()
        return NextResponse.redirect(`${origin}/login?error=dominio`)
      }
      const response = NextResponse.redirect(`${origin}${next}`)
      response.cookies.delete(NEXT_COOKIE)
      // Supabase no persiste el token de Microsoft: lo guardamos en una cookie
      // httpOnly para poder enviar mails desde la cuenta del usuario.
      const providerToken = data.session?.provider_token
      if (providerToken) {
        response.cookies.set(GRAPH_TOKEN_COOKIE, providerToken, {
          httpOnly: true,
          secure: true,
          sameSite: "lax",
          path: "/",
          maxAge: GRAPH_TOKEN_MAX_AGE,
        })
      }
      return response
    }
  }

  return NextResponse.redirect(`${origin}/auth/error`)
}
