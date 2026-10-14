"use server"

import { getSesionConPermisos } from "@/lib/auth/permisos"
import { marcaDeEmail } from "@/lib/auth/dominios"
import { getEventos } from "@/app/actions/eventos"
import { buildAgendaHtml } from "@/lib/agenda-html"
import { CATEGORIAS_AMAUTA, esSoloAmauta, mesNombreLargo } from "@/lib/constants"
import { cookies } from "next/headers"
import { enviarMailHtml, GraphAuthError, GRAPH_TOKEN_COOKIE } from "@/lib/email/graph"

type Resultado =
  | { ok: true; destinatario: string }
  | { ok: false; error: string; reconectar?: boolean }

const MENSAJE_RECONECTAR =
  "Para enviar el mail necesitamos reconectar tu cuenta de Microsoft."

// El HTML se arma en el servidor con los eventos de la base; el cliente solo
// elige el mes y el destinatario es siempre el email de la sesión.
export async function enviarAgendaPorMail(
  mes: string,
  excluidos: string[] = [],
): Promise<Resultado> {
  const idsExcluidos = new Set(
    (Array.isArray(excluidos) ? excluidos : []).slice(0, 500).map((id) => String(id)),
  )
  const sesion = await getSesionConPermisos()
  if (!sesion) return { ok: false, error: "Tu sesión expiró. Volvé a iniciar sesión." }
  if (!sesion.permisos.generarAgenda) {
    return { ok: false, error: "No tenés permiso para generar la agenda." }
  }
  if (!/^\d{4}-\d{2}$/.test(mes)) return { ok: false, error: "Mes inválido." }
  const token = (await cookies()).get(GRAPH_TOKEN_COOKIE)?.value
  if (!token) return { ok: false, error: MENSAJE_RECONECTAR, reconectar: true }

  const marca = marcaDeEmail(sesion.usuario.email)
  const eventos = (await getEventos())
    .filter((e) => e.mes === mes && e.estado !== "no")
    .filter((e) => !idsExcluidos.has(String(e.id)))
    .filter((e) =>
      marca !== "amauta"
        ? !esSoloAmauta(e)
        : CATEGORIAS_AMAUTA.has(e.primaryCat) || e.cats.some((c) => CATEGORIAS_AMAUTA.has(c)),
    )
    .sort((a, b) => (a.fechaInicio ?? "").localeCompare(b.fechaInicio ?? ""))
  if (eventos.length === 0) return { ok: false, error: "No hay eventos para este mes." }

  const mesNombre = mesNombreLargo(mes)
  const anio = mes.slice(0, 4)
  const html = buildAgendaHtml(mesNombre, anio, eventos, marca)

  try {
    await enviarMailHtml({
      token,
      to: sesion.usuario.email,
      subject: `Agenda de eventos ${mesNombre} ${anio} · ${marca === "amauta" ? "Amauta" : "fyo"}`,
      html,
    })
    return { ok: true, destinatario: sesion.usuario.email }
  } catch (err) {
    if (err instanceof GraphAuthError) {
      return { ok: false, error: MENSAJE_RECONECTAR, reconectar: true }
    }
    console.error("[agenda] envío fallido:", err instanceof Error ? err.message : "desconocido")
    return { ok: false, error: "No se pudo enviar el mail. Probá de nuevo en un rato." }
  }
}
