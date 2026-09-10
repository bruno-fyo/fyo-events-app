import { createClient } from "@/lib/supabase/server"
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
      // Solo cuentas @fyo.com: si el dominio no coincide, cerramos la sesión
      // recién creada y volvemos al login con el aviso.
      const email = data.user?.email?.toLowerCase() ?? ""
      if (!email.endsWith("@fyo.com")) {
        await supabase.auth.signOut()
        return NextResponse.redirect(`${origin}/login?error=dominio`)
      }
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/auth/error`)
}
