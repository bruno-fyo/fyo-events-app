import { supabaseAdmin } from "@/lib/db/supabase"
import { getUsuarioActual, type UsuarioActual } from "@/lib/auth/current-user"

// Administrador principal: acceso total y único que gestiona los accesos.
export const ADMIN_PRINCIPAL_EMAIL = "jmontechiano@fyo.com"

export const TABLA_ACCESOS = "accesos_usuarios"

export type NivelAcceso = "admin" | "marketing" | "costos" | "basico"
export type NivelAsignable = Extract<NivelAcceso, "marketing" | "costos">

export type Permisos = {
  nivel: NivelAcceso
  verCostos: boolean
  administrar: boolean
  generarAgenda: boolean
  gestionarAccesos: boolean
}

export function permisosDeNivel(nivel: NivelAcceso): Permisos {
  const esAdmin = nivel === "admin"
  const esMarketing = esAdmin || nivel === "marketing"
  return {
    nivel,
    verCostos: esMarketing || nivel === "costos",
    administrar: esMarketing,
    generarAgenda: esMarketing,
    gestionarAccesos: esAdmin,
  }
}

export function normalizarEmail(email: string) {
  return email.trim().toLowerCase()
}

// Si la tabla no existe o la consulta falla, el usuario queda en "basico":
// ante cualquier error, se niega el acceso.
export async function nivelDeEmail(email: string): Promise<NivelAcceso> {
  const normalizado = normalizarEmail(email)
  if (normalizado === ADMIN_PRINCIPAL_EMAIL) return "admin"
  if (!supabaseAdmin) return "basico"

  const { data, error } = await supabaseAdmin
    .from(TABLA_ACCESOS)
    .select("nivel")
    .eq("email", normalizado)
    .maybeSingle()
  if (error || !data) return "basico"
  return data.nivel === "marketing" || data.nivel === "costos"
    ? data.nivel
    : "basico"
}

export async function getSesionConPermisos(): Promise<{
  usuario: UsuarioActual
  permisos: Permisos
} | null> {
  const usuario = await getUsuarioActual()
  if (!usuario) return null
  const nivel = await nivelDeEmail(usuario.email)
  return { usuario, permisos: permisosDeNivel(nivel) }
}
