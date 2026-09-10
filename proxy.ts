import { updateSession } from "@/lib/supabase/proxy"
import { type NextRequest } from "next/server"

// Next 16 + Turbopack: la convención es `proxy.ts` en la raíz (no middleware.ts).
// Corre en runtime Node por defecto, compatible con @supabase/ssr.
export default async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Aplica a todo excepto:
     * - _next/static (archivos estáticos)
     * - _next/image (optimización de imágenes)
     * - favicon.ico
     * - archivos de imagen (svg, png, jpg, jpeg, gif, webp)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
