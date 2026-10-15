export const NEXT_COOKIE = "post_login_next"

// Solo rutas internas, para no convertir el login en un open redirect.
export function rutaInternaSegura(ruta: string | null | undefined) {
  if (!ruta || !ruta.startsWith("/") || ruta.startsWith("//") || ruta.startsWith("/\\")) return null
  return ruta
}
