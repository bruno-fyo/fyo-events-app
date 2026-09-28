import { createClient } from "@/lib/supabase/server"
import { DEV_AUTH_BYPASS } from "@/lib/auth/dev-bypass"

export type UsuarioActual = {
  nombre: string
  email: string
  iniciales: string
  esDesarrollo: boolean
}

function capitalizar(texto: string) {
  return texto
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ")
}

function inicialesDe(nombre: string) {
  const partes = nombre.split(/\s+/).filter(Boolean)
  const primera = partes[0]?.[0] ?? ""
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ""
  return (primera + ultima).toUpperCase() || "?"
}

// Azure Entra ID (vía Supabase) expone el nombre en user_metadata con distintas
// claves según la configuración del tenant; probamos en orden y, si no hay,
// derivamos uno legible de la parte local del email.
function nombreDesdeMetadata(
  meta: Record<string, unknown> | undefined,
  email: string,
) {
  const candidatos = [
    meta?.full_name,
    meta?.name,
    [meta?.given_name, meta?.family_name].filter(Boolean).join(" "),
    (meta?.custom_claims as Record<string, unknown> | undefined)?.name,
  ]
  for (const c of candidatos) {
    if (typeof c === "string" && c.trim()) return c.trim()
  }
  return capitalizar(email.split("@")[0]?.replace(/[._-]+/g, " ") ?? "")
}

export async function getUsuarioActual(): Promise<UsuarioActual | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user?.email) {
    const nombre = nombreDesdeMetadata(user.user_metadata, user.email)
    return {
      nombre,
      email: user.email,
      iniciales: inicialesDe(nombre),
      esDesarrollo: false,
    }
  }

  if (DEV_AUTH_BYPASS) {
    // En preview no hay sesión de Microsoft: simulamos un usuario con nombre
    // real para ver el saludo y el menú tal como en producción.
    const nombre = process.env.AUTH_DEV_NAME?.trim() || "Joaquin Montechiano"
    return {
      nombre,
      email: process.env.AUTH_DEV_EMAIL?.trim() || "jmontechiano@fyo.com",
      iniciales: inicialesDe(nombre),
      esDesarrollo: true,
    }
  }

  return null
}
