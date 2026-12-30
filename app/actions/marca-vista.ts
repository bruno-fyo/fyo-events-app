"use server"

import { cookies } from "next/headers"
import { getUsuarioActual } from "@/lib/auth/current-user"
import { veAmbasMarcas } from "@/lib/auth/dominios"
import { MARCA_VISTA_COOKIE } from "@/lib/auth/marca-vista"

export async function cambiarMarcaVista(marca: unknown) {
  if (marca !== "fyo" && marca !== "amauta") return { ok: false as const }
  const usuario = await getUsuarioActual()
  if (!veAmbasMarcas(usuario?.email)) return { ok: false as const }
  ;(await cookies()).set(MARCA_VISTA_COOKIE, marca, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  return { ok: true as const }
}
