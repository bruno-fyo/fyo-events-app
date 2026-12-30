"use server"

import { getSesionConPermisos } from "@/lib/auth/permisos"
import { getMarcaVista } from "@/lib/auth/marca-vista"
import { getEventos } from "@/app/actions/eventos"
import { buildAgendaHtml } from "@/lib/agenda-html"
import { CATEGORIAS_AMAUTA, esSoloAmauta, mesNombreLargo } from "@/lib/constants"
import { cookies } from "next/headers"
import {
  enviarMailHtml,
  ENVIO_MAIL_HABILITADO,
  GraphAuthError,
  GRAPH_TOKEN_COOKIE,
  MENSAJE_ENVIO_PAUSADO,
} from "@/lib/email/graph"

type Resultado =
  | { ok: true; enviados: string[]; fallidos: string[] }
  | { ok: false; error: string; reconectar?: boolean }

const MENSAJE_RECONECTAR =
  "Para enviar el mail necesitamos reconectar tu cuenta de Microsoft."

const EMAIL_CORPORATIVO = /^[^\s@]+@(fyo\.com|amauta\.ag)$/i
const MAX_DESTINATARIOS = 50

// El HTML se arma en el servidor con los eventos de la base. Sin destinatarios
// se envía al email de la sesión; con destinatarios, solo a casillas corporativas.
export async function enviarAgendaPorMail(
  mes: string,
  excluidos: string[] = [],
  destinatarios: string[] = [],
  sinMaterial: string[] = [],
): Promise<Resultado> {
  const lista = Array.from(
    new Set(
      (Array.isArray(destinatarios) ? destinatarios : [])
        .map((d) => String(d).trim().toLowerCase())
        .filter(Boolean),
    ),
  )
  if (lista.length > MAX_DESTINATARIOS) {
    return { ok: false, error: `Podés enviar a ${MAX_DESTINATARIOS} casillas como máximo por vez.` }
  }
  const invalidos = lista.filter((d) => !EMAIL_CORPORATIVO.test(d))
  if (invalidos.length) {
    return { ok: false, error: `Solo casillas @fyo.com o @amauta.ag. Revisá: ${invalidos.join(", ")}` }
  }
  const idsExcluidos = new Set(
    (Array.isArray(excluidos) ? excluidos : []).slice(0, 500).map((id) => String(id)),
  )
  const sesion = await getSesionConPermisos()
  if (!sesion) return { ok: false, error: "Tu sesión expiró. Volvé a iniciar sesión." }
  if (!sesion.permisos.generarAgenda) {
    return { ok: false, error: "No tenés permiso para generar la agenda." }
  }
  if (!/^\d{4}-\d{2}$/.test(mes)) return { ok: false, error: "Mes inválido." }
  if (!ENVIO_MAIL_HABILITADO) return { ok: false, error: MENSAJE_ENVIO_PAUSADO }
  const token = (await cookies()).get(GRAPH_TOKEN_COOKIE)?.value
  if (!token) return { ok: false, error: MENSAJE_RECONECTAR, reconectar: true }

  const marca = await getMarcaVista(sesion.usuario.email)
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
  const idsSinMaterial = new Set(
    (Array.isArray(sinMaterial) ? sinMaterial : []).slice(0, 500).map((id) => String(id)),
  )
  const html = buildAgendaHtml(mesNombre, anio, eventos, marca, idsSinMaterial)

  const subject = `Agenda de eventos ${mesNombre} ${anio} · ${marca === "amauta" ? "Amauta" : "fyo"}`
  const destinos = lista.length ? lista : [sesion.usuario.email]
  const enviados: string[] = []
  const fallidos: string[] = []

  for (const to of destinos) {
    try {
      await enviarMailHtml({ token, to, subject, html })
      enviados.push(to)
    } catch (err) {
      if (err instanceof GraphAuthError) {
        return { ok: false, error: MENSAJE_RECONECTAR, reconectar: true }
      }
      console.error("[agenda] envío fallido:", err instanceof Error ? err.message : "desconocido")
      fallidos.push(to)
    }
  }

  if (!enviados.length) {
    return { ok: false, error: "No se pudo enviar el mail. Probá de nuevo en un rato." }
  }
  return { ok: true, enviados, fallidos }
}
