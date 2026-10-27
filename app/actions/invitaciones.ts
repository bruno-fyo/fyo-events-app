"use server"

import { cookies } from "next/headers"
import { supabaseAdmin } from "@/lib/db/supabase"
import { getSesionConPermisos } from "@/lib/auth/permisos"
import { esEmailCorporativoValido, marcaDeEmail } from "@/lib/auth/dominios"
import { getEventos } from "@/app/actions/eventos"
import {
  descargarArchivoCompartido,
  enviarMailEnHilo,
  enviarMailHtml,
  GraphArchivoNoEncontradoError,
  GraphAuthError,
  GraphPermisoBandejaError,
  GRAPH_TOKEN_COOKIE,
} from "@/lib/email/graph"
import {
  asuntoInvitacion,
  buildInvitacionHtml,
  claveConfirmado,
  COLUMNAS_CONFIRMADOS,
  linksInvitacion,
  type Confirmado,
  type TipoInvitacion,
} from "@/lib/invitacion-html"
import { confirmadosDelListado } from "@/lib/invitados-excel"

const TABLA = "invitaciones_envios"
const MAX_DESTINATARIOS = 100
const MAX_CONFIRMADOS = 500
const MENSAJE_SCRIPT = "Falta correr el script 012_invitaciones.sql en la base."
const MENSAJE_RECONECTAR = "Para enviar el mail necesitamos reconectar tu cuenta de Microsoft."
const MENSAJE_PERMISO =
  "Para responder dentro del mismo hilo necesitamos permiso para leer tus mails enviados. Reconectá tu cuenta y aceptá el permiso."

export type EnvioInvitacion = {
  id: number
  tipo: TipoInvitacion
  enviadoAt: string
  enviadoPor: string
  destinatarios: number
  confirmados: number
}

export type EstadoInvitacion =
  | {
      ok: true
      envios: EnvioInvitacion[]
      ultimo: { para: string[]; cc: string[]; confirmados: Confirmado[]; responsableComercial: string } | null
      sinScript?: boolean
    }
  | { ok: false; error: string }

type Fila = {
  id: number
  tipo: TipoInvitacion
  para: string[] | null
  cc: string[] | null
  confirmados: Confirmado[] | null
  responsable_comercial: string | null
  internet_message_id: string | null
  enviado_por: string
  enviado_at: string
}

function esFaltaTabla(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return error.code === "PGRST205" || error.code === "42P01" || /does not exist|schema cache/i.test(error.message ?? "")
}

async function contexto() {
  const sesion = await getSesionConPermisos()
  if (!sesion) return { ok: false as const, error: "Tu sesión expiró. Volvé a iniciar sesión." }
  if (!sesion.permisos.generarAgenda) return { ok: false as const, error: "No tenés permiso para enviar invitaciones." }
  if (!supabaseAdmin) return { ok: false as const, error: "La base no está configurada." }
  return { ok: true as const, sesion, db: supabaseAdmin, marca: marcaDeEmail(sesion.usuario.email) }
}

async function leerEnvios(db: NonNullable<typeof supabaseAdmin>, eventoId: number, marca: string) {
  return db
    .from(TABLA)
    .select("id,tipo,para,cc,confirmados,responsable_comercial,internet_message_id,enviado_por,enviado_at")
    .eq("evento_id", eventoId)
    .eq("marca", marca)
    .order("enviado_at", { ascending: false })
    .returns<Fila[]>()
}

export async function getEstadoInvitacion(eventoId: number): Promise<EstadoInvitacion> {
  const ctx = await contexto()
  if (!ctx.ok) return ctx
  const id = Number(eventoId)
  if (!Number.isInteger(id)) return { ok: false, error: "Evento inválido." }

  const { data, error } = await leerEnvios(ctx.db, id, ctx.marca)
  if (esFaltaTabla(error)) return { ok: true, envios: [], ultimo: null, sinScript: true }
  if (error) return { ok: false, error: "No se pudo cargar el historial de envíos." }

  const filas = data ?? []
  const u = filas[0]
  return {
    ok: true,
    envios: filas.map((f) => ({
      id: f.id,
      tipo: f.tipo,
      enviadoAt: f.enviado_at,
      enviadoPor: f.enviado_por,
      destinatarios: (f.para?.length ?? 0) + (f.cc?.length ?? 0),
      confirmados: f.confirmados?.length ?? 0,
    })),
    ultimo: u
      ? {
          para: u.para ?? [],
          cc: u.cc ?? [],
          confirmados: u.confirmados ?? [],
          responsableComercial: u.responsable_comercial ?? "",
        }
      : null,
  }
}

export type LecturaExcel =
  | { ok: true; confirmados: Confirmado[]; totalInvitados: number; tieneConfirmacion: boolean }
  | { ok: false; error: string; reconectar?: boolean }

// Lee el Excel compartido de invitados (link cargado en Comunicaciones del
// evento) y devuelve solo las filas con "Si" en la columna Confirmación.
export async function leerConfirmadosDelExcel(eventoId: number): Promise<LecturaExcel> {
  const ctx = await contexto()
  if (!ctx.ok) return ctx
  const evento = (await getEventos()).find((e) => e.id === Number(eventoId))
  if (!evento) return { ok: false, error: "No encontramos el evento." }
  const url = linksInvitacion(evento, ctx.marca).invitados
  if (!url) return { ok: false, error: "El evento no tiene cargado el link al Excel de invitados (Comunicaciones)." }

  const token = (await cookies()).get(GRAPH_TOKEN_COOKIE)?.value
  if (!token)
    return { ok: false, error: "Para leer el Excel necesitamos reconectar tu cuenta de Microsoft.", reconectar: true }

  try {
    const datos = await descargarArchivoCompartido(token, url)
    const lectura = confirmadosDelListado(datos)
    return { ok: true, ...lectura }
  } catch (err) {
    if (err instanceof GraphPermisoBandejaError)
      return {
        ok: false,
        error: "Para leer el Excel compartido necesitamos permiso a tus archivos. Reconectá tu cuenta y aceptá el permiso.",
        reconectar: true,
      }
    if (err instanceof GraphAuthError)
      return { ok: false, error: "Para leer el Excel necesitamos reconectar tu cuenta de Microsoft.", reconectar: true }
    if (err instanceof GraphArchivoNoEncontradoError)
      return { ok: false, error: "No pudimos abrir el Excel. Revisá que el link sea el de Compartir y que tengas acceso." }
    console.error("[invitaciones] error al leer el Excel:", err)
    return { ok: false, error: "No pudimos leer el Excel. Probá de nuevo en unos minutos." }
  }
}

function limpiarEmails(lista: unknown): string[] {
  if (!Array.isArray(lista)) return []
  const set = new Set<string>()
  for (const v of lista) {
    const e = String(v ?? "").trim().toLowerCase()
    if (e) set.add(e)
  }
  return [...set]
}

function limpiarConfirmados(lista: unknown): Confirmado[] {
  if (!Array.isArray(lista)) return []
  return lista
    .slice(0, MAX_CONFIRMADOS)
    .map((raw) => {
      const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
      const c = {} as Confirmado
      for (const { key } of COLUMNAS_CONFIRMADOS) c[key] = String(o[key] ?? "").trim().slice(0, 160)
      return c
    })
    .filter((c) => c.grupo || c.nombre)
}

export type ResultadoInvitacion =
  | { ok: true; enHilo: boolean; destinatarios: number; prueba: boolean }
  | { ok: false; error: string; reconectar?: boolean; permisoBandeja?: boolean }

export async function enviarInvitacion(input: {
  eventoId: number
  tipo: TipoInvitacion
  intro: string
  nota: string
  responsableComercial: string
  confirmados: Confirmado[]
  para: string[]
  cc: string[]
  prueba: boolean
}): Promise<ResultadoInvitacion> {
  const ctx = await contexto()
  if (!ctx.ok) return ctx

  const token = (await cookies()).get(GRAPH_TOKEN_COOKIE)?.value
  if (!token) return { ok: false, error: MENSAJE_RECONECTAR, reconectar: true }

  const evento = (await getEventos()).find((e) => e.id === Number(input.eventoId))
  if (!evento) return { ok: false, error: "No encontramos el evento." }

  const para = limpiarEmails(input.para)
  const cc = limpiarEmails(input.cc).filter((e) => !para.includes(e))
  const invalidos = [...para, ...cc].filter((e) => !esEmailCorporativoValido(e))
  if (!input.prueba) {
    if (!para.length) return { ok: false, error: "Agregá al menos un destinatario." }
    if (invalidos.length) return { ok: false, error: `Estos mails no son corporativos: ${invalidos.join(", ")}` }
    if (para.length + cc.length > MAX_DESTINATARIOS)
      return { ok: false, error: `Podés enviar a ${MAX_DESTINATARIOS} personas como máximo.` }
  }

  const confirmados = limpiarConfirmados(input.confirmados)
  const intro = String(input.intro ?? "").trim().slice(0, 2000)
  const nota = String(input.nota ?? "").trim().slice(0, 2000)
  const responsableComercial = String(input.responsableComercial ?? "").trim().slice(0, 120)

  const previos = await leerEnvios(ctx.db, evento.id, ctx.marca)
  const sinScript = esFaltaTabla(previos.error)
  if (sinScript && !input.prueba) return { ok: false, error: MENSAJE_SCRIPT }
  if (previos.error && !sinScript) return { ok: false, error: "No se pudo leer el historial de envíos." }
  const ultimo = sinScript ? null : (previos.data?.[0] ?? null)
  const tipo: TipoInvitacion = input.tipo === "actualizacion" && ultimo ? "actualizacion" : "primer"

  const anteriores = new Set((ultimo?.confirmados ?? []).map(claveConfirmado))
  const conNuevos = confirmados.map((c) => ({
    ...c,
    nuevo: tipo === "actualizacion" && !anteriores.has(claveConfirmado(c)),
  }))

  const { html, cuerpo } = buildInvitacionHtml({
    evento,
    marca: ctx.marca,
    tipo,
    intro,
    nota,
    responsableComercial,
    confirmados: conNuevos,
  })
  const asunto = asuntoInvitacion(evento)

  try {
    if (input.prueba) {
      await enviarMailHtml({ token, to: ctx.sesion.usuario.email, subject: `[Prueba] ${asunto}`, html })
      return { ok: true, enHilo: false, destinatarios: 1, prueba: true }
    }

    // Se responde al último mail de la cadena; si no tiene id, al primero que lo tenga.
    const responderA =
      tipo === "actualizacion" ? (previos.data ?? []).find((f) => f.internet_message_id)?.internet_message_id : null

    const enviado = await enviarMailEnHilo({ token, para, cc, subject: asunto, html, cuerpo, responderA })

    const { error } = await ctx.db.from(TABLA).insert({
      evento_id: evento.id,
      marca: ctx.marca,
      tipo,
      para,
      cc,
      confirmados,
      responsable_comercial: responsableComercial || null,
      asunto,
      internet_message_id: enviado.internetMessageId,
      conversation_id: enviado.conversationId,
      enviado_por: ctx.sesion.usuario.email,
    })
    if (error) console.error("[invitaciones] no se pudo registrar el envío:", error.message)

    return { ok: true, enHilo: enviado.enHilo, destinatarios: para.length + cc.length, prueba: false }
  } catch (err) {
    if (err instanceof GraphPermisoBandejaError)
      return { ok: false, error: MENSAJE_PERMISO, reconectar: true, permisoBandeja: true }
    if (err instanceof GraphAuthError) return { ok: false, error: MENSAJE_RECONECTAR, reconectar: true }
    console.error("[invitaciones] error al enviar:", err)
    return { ok: false, error: "No se pudo enviar el mail. Probá de nuevo en unos minutos." }
  }
}
