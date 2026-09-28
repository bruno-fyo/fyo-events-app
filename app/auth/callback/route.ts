import { createClient } from "@/lib/supabase/server"
import { esEmailPermitido } from "@/lib/auth/dominios"
import { NextRequest, NextResponse } from "next/server"

// Intercambia el ?code= de Supabase (PKCE) por una sesión y redirige a la app.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  const next = searchParams.get("next") ?? "/"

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
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/auth/error`)
}
