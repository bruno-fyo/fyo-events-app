import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { GRAPH_TOKEN_COOKIE } from "@/lib/email/graph"

// Origen público real (detrás de proxies de Vercel/v0 el host interno difiere).
function origenPublico(request: NextRequest) {
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  const proto = request.headers.get("x-forwarded-proto") ?? "https"
  return host ? `${proto}://${host}` : request.nextUrl.origin
}

// POST (no GET) para que un prefetch o un link no desloguee por accidente.
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  // Revoca la sesión en Supabase y borra las cookies de auth de la respuesta.
  await supabase.auth.signOut()

  const loginUrl = `${origenPublico(request)}/login?logout=1`

  // En desarrollo solo cerramos la sesión de la app: el logout de Microsoft
  // exige que la URL de retorno esté registrada en Azure, y la del preview no.
  if (process.env.NODE_ENV !== "production") {
    const res = NextResponse.redirect(loginUrl, { status: 303 })
    res.cookies.delete(GRAPH_TOKEN_COOKIE)
    return res
  }

  // En producción cerramos también la sesión corporativa de Microsoft, así el
  // próximo ingreso vuelve a pedir la cuenta en lugar de reentrar en silencio.
  const tenant = process.env.AZURE_TENANT_ID || "common"
  const logoutMicrosoft = new URL(
    `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/logout`,
  )
  logoutMicrosoft.searchParams.set("post_logout_redirect_uri", loginUrl)

  const res = NextResponse.redirect(logoutMicrosoft.toString(), { status: 303 })
  res.cookies.delete(GRAPH_TOKEN_COOKIE)
  return res
}
