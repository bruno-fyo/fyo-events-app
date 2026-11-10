"use server"

import { getUsuarioActual } from "@/lib/auth/current-user"
import { PowerBiNoConfigurado } from "@/lib/powerbi/client"
import { obtenerEncuentros, type EncuentrosData } from "@/lib/powerbi/encuentros"

export type ResultadoEncuentros =
  | { estado: "ok"; data: EncuentrosData }
  | { estado: "sin-config" }
  | { estado: "error"; mensaje: string }

export async function cargarEncuentros(idEvento: number, forzar = false): Promise<ResultadoEncuentros> {
  const usuario = await getUsuarioActual()
  if (!usuario) return { estado: "error", mensaje: "Tu sesión expiró. Volvé a iniciar sesión." }
  if (!Number.isFinite(idEvento)) return { estado: "error", mensaje: "Evento inválido." }
  try {
    return { estado: "ok", data: await obtenerEncuentros(idEvento, forzar) }
  } catch (e) {
    if (e instanceof PowerBiNoConfigurado) return { estado: "sin-config" }
    console.error("[encuentros] Power BI:", e)
    return {
      estado: "error",
      mensaje: `No pudimos leer el tablero de Power BI: ${e instanceof Error ? e.message : "error desconocido"}`,
    }
  }
}
