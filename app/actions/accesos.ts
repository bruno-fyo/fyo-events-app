"use server"

import { revalidatePath } from "next/cache"
import { supabaseAdmin } from "@/lib/db/supabase"
import {
  ADMIN_PRINCIPAL_EMAIL,
  TABLA_ACCESOS,
  getSesionConPermisos,
  normalizarEmail,
  type NivelAsignable,
} from "@/lib/auth/permisos"
import { esEmailCorporativoValido } from "@/lib/auth/dominios"

export type AccesoUsuario = {
  email: string
  nivel: NivelAsignable
  agregadoPor: string | null
  createdAt: string
}

type Resultado = { ok: true } | { ok: false; error: string }

async function requireGestor() {
  const sesion = await getSesionConPermisos()
  if (!sesion?.permisos.gestionarAccesos) return null
  return sesion
}

function mensajeTabla(message: string) {
  return /schema cache|does not exist/i.test(message)
    ? "Falta crear la tabla de accesos (scripts/003_crear_tabla_accesos.sql)."
    : message
}

export async function listarAccesos(): Promise<
  { ok: true; accesos: AccesoUsuario[] } | { ok: false; error: string }
> {
  if (!(await requireGestor())) return { ok: false, error: "Sin permiso." }
  if (!supabaseAdmin) return { ok: false, error: "Base de datos no configurada." }

  const { data, error } = await supabaseAdmin
    .from(TABLA_ACCESOS)
    .select("email, nivel, agregado_por, created_at")
    .order("email", { ascending: true })
  if (error) return { ok: false, error: mensajeTabla(error.message) }

  return {
    ok: true,
    accesos: (data ?? []).map((r) => ({
      email: r.email,
      nivel: r.nivel,
      agregadoPor: r.agregado_por,
      createdAt: r.created_at,
    })),
  }
}

export async function agregarAcceso(
  emailCrudo: string,
  nivel: NivelAsignable,
): Promise<Resultado> {
  const sesion = await requireGestor()
  if (!sesion) return { ok: false, error: "Sin permiso." }
  if (!supabaseAdmin) return { ok: false, error: "Base de datos no configurada." }
  if (nivel !== "costos" && nivel !== "marketing") {
    return { ok: false, error: "Nivel de acceso inválido." }
  }

  const email = normalizarEmail(emailCrudo)
  if (!esEmailCorporativoValido(email)) {
    return {
      ok: false,
      error: "Ingresá un email corporativo @fyo.com o @amauta.ag válido.",
    }
  }
  if (email === ADMIN_PRINCIPAL_EMAIL) {
    return { ok: false, error: "Esa cuenta ya es el administrador principal." }
  }

  // Upsert: si el email ya estaba en el otro nivel, se mueve a este.
  const { error } = await supabaseAdmin
    .from(TABLA_ACCESOS)
    .upsert(
      { email, nivel, agregado_por: sesion.usuario.email },
      { onConflict: "email" },
    )
  if (error) return { ok: false, error: mensajeTabla(error.message) }

  revalidatePath("/admin")
  return { ok: true }
}

export async function quitarAcceso(emailCrudo: string): Promise<Resultado> {
  if (!(await requireGestor())) return { ok: false, error: "Sin permiso." }
  if (!supabaseAdmin) return { ok: false, error: "Base de datos no configurada." }

  const { error } = await supabaseAdmin
    .from(TABLA_ACCESOS)
    .delete()
    .eq("email", normalizarEmail(emailCrudo))
  if (error) return { ok: false, error: mensajeTabla(error.message) }

  revalidatePath("/admin")
  return { ok: true }
}
