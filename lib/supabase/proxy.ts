import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { DEV_AUTH_BYPASS } from "@/lib/auth/dev-bypass"

// Solo el personal de fyo puede entrar.
const DOMINIO_PERMITIDO = "@fyo.com"

// Rutas públicas: login y el flujo de auth (callback/error). Todo lo demás
// exige sesión válida con dominio @fyo.com.
const RUTAS_PUBLICAS = ["/login", "/auth"]

function esRutaPublica(pathname: string) {
  return RUTAS_PUBLICAS.some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  )
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  // Con Fluid compute: crear siempre un cliente nuevo por request, nunca global.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: { secure: process.env.NODE_ENV === "production" },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // No metas código entre createServerClient y getUser(): un error acá puede
  // desloguear usuarios de forma aleatoria e imposible de depurar.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const email = user?.email?.toLowerCase() ?? ""
  const esFyo = email.endsWith(DOMINIO_PERMITIDO)

  // Sesión válida pero de un dominio no permitido: cerrar sesión y mandar al
  // login con el aviso de dominio. Se evalúa en cualquier ruta.
  if (user && !esFyo) {
    await supabase.auth.signOut()
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.search = "?error=dominio"
    return NextResponse.redirect(url)
  }

  if (esRutaPublica(pathname)) {
    // Ya autenticado y correcto: no tiene sentido quedarse en /login.
    if (user && esFyo && pathname === "/login") {
      const url = request.nextUrl.clone()
      url.pathname = "/"
      url.search = ""
      return NextResponse.redirect(url)
    }
    return supabaseResponse
  }

  // Ruta protegida sin sesión válida: al login, recordando a dónde iba.
  // En desarrollo (preview de v0) se deja pasar para poder seguir trabajando.
  if (!user && !DEV_AUTH_BYPASS) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.search = pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : ""
    return NextResponse.redirect(url)
  }

  // IMPORTANTE: devolver supabaseResponse tal cual para no desincronizar las
  // cookies de sesión entre el navegador y el servidor.
  return supabaseResponse
}
