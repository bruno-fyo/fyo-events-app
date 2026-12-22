"use server"

import { randomBytes } from "node:crypto"
import { cookies, headers } from "next/headers"
import { supabaseAdmin } from "@/lib/db/supabase"
import { getSesionConPermisos } from "@/lib/auth/permisos"
import { esEmailCorporativoValido, marcaDeEmail } from "@/lib/auth/dominios"
import {
  enviarMailHtml,
  ENVIO_MAIL_HABILITADO,
  GraphAuthError,
  GRAPH_TOKEN_COOKIE,
  MENSAJE_ENVIO_PAUSADO,
} from "@/lib/email/graph"
import {
  asuntoFeedback,
  buildEncuestaMailHtml,
  fechaLimiteFeedback,
  fechaLimiteRecordatorio,
  fechaAR,
  hoyAR,
  type TipoMailFeedback,
} from "@/lib/encuesta-mail-html"

const T_ENVIOS = "feedback_envios"
const T_RESPUESTAS = "feedback_respuestas"
const MAX_DESTINATARIOS = 300
const BUCKET_MEDIA = "feedback-media"
// Mismos límites que valida el formulario (components/encuesta/encuesta-form.tsx).
const MAX_ARCHIVOS = 10
const MAX_BYTES_ARCHIVO = 50 * 1024 * 1024
const MENSAJE_RECONECTAR = "Para enviar el mail necesitamos reconectar tu cuenta de Microsoft."
const MENSAJE_SCRIPT = "Falta correr el script 010_feedback.sql en la base."

export type EnvioFeedback = {
  email: string
  estado: "respondido" | "pendiente"
  recordatorio: boolean
  // Fecha (AAAA-MM-DD) hasta la que el link de esta persona está vigente.
  vence: string
}

type FechasEnvio = { enviado_at: string; recordatorio_at: string | null }

// El plazo corre desde el envío (no desde el evento): 2 días hábiles, o 1 día hábil desde el reenvío.
function venceEnvio(e: FechasEnvio): string {
  return e.recordatorio_at
    ? fechaLimiteRecordatorio(fechaAR(e.recordatorio_at))
    : fechaLimiteFeedback(fechaAR(e.enviado_at))
}

function esColumnaFaltante(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist|negocio|archivos/i.test(error.message ?? "")
  )
}

export type ArchivoFeedback = { nombre: string; url: string; video: boolean }

function nombreDeRuta(ruta: string): string {
  return ruta.split("/").pop()?.replace(/^[0-9a-f-]{36}-/, "") ?? ruta
}

export type ContactoFeedback = {
  grupoEconomico: string
  nombre: string
  apellido: string
  posicion: string
}

export type RespuestaFeedback = {
  email: string
  calificacion: number
  sinClientes: boolean
  contactos: ContactoFeedback[]
  negocio: string
  comentario: string
  archivos: ArchivoFeedback[]
  createdAt: string
}

type ResultadoEnvio =
  | { ok: true; enviados: number; omitidos: number; fallidos: string[] }
  | { ok: false; error: string; reconectar?: boolean }

function esFaltaTabla(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return error.code === "PGRST205" || error.code === "42P01" || /does not exist|schema cache/i.test(error.message ?? "")
}

type EventoFeedback = { id: number; nombre: string; fecha: string; ubicacion: string; fechaBase: string }

async function cargarEvento(id: number): Promise<EventoFeedback | null> {
  if (!supabaseAdmin) return null
  const { data } = await supabaseAdmin
    .from("eventos")
    .select("id,nombre,fecha,fecha_inicio,fecha_fin,dias,ubicacion")
    .eq("id", id)
    .maybeSingle()
  if (!data) return null
  const dias = Array.isArray(data.dias) ? (data.dias as { fecha?: string }[]) : []
  const fechaBase = dias.at(-1)?.fecha || data.fecha_fin || data.fecha_inicio || ""
  return { id: data.id, nombre: data.nombre, fecha: data.fecha ?? "", ubicacion: data.ubicacion ?? "", fechaBase }
}

async function origen(): Promise<string> {
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? ""
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  return `${proto}://${host}`
}

type ContextoMarketing =
  | { ok: false; error: string }
  | {
      ok: true
      sesion: NonNullable<Awaited<ReturnType<typeof getSesionConPermisos>>>
      db: NonNullable<typeof supabaseAdmin>
    }

async function requireMarketing(): Promise<ContextoMarketing> {
  const sesion = await getSesionConPermisos()
  if (!sesion) return { ok: false, error: "Tu sesión expiró. Volvé a iniciar sesión." }
  if (!sesion.permisos.administrar) return { ok: false, error: "No tenés permiso para gestionar el feedback." }
  if (!supabaseAdmin) return { ok: false, error: "La base no está configurada." }
  return { ok: true, sesion, db: supabaseAdmin }
}

export async function getFeedbackEvento(eventoId: number): Promise<
  | { ok: true; envios: EnvioFeedback[]; respuestas: RespuestaFeedback[] }
  | { ok: false; error: string }
> {
  const ctx = await requireMarketing()
  if (!ctx.ok) return { ok: false, error: ctx.error }
  const id = Number(eventoId)
  if (!Number.isInteger(id)) return { ok: false, error: "Evento inválido." }

  const cargarRespuestas = (columnas: string) =>
    ctx.db.from(T_RESPUESTAS).select(columnas).eq("evento_id", id).order("created_at")

  const BASE = "email,calificacion,sin_clientes,contactos,comentario,created_at"
  const [envios, primerIntento] = await Promise.all([
    ctx.db
      .from(T_ENVIOS)
      .select("email,enviado_at,recordatorio_at,respondido_at")
      .eq("evento_id", id)
      .order("email"),
    cargarRespuestas(`${BASE},negocio,archivos`),
  ])
  // Si faltan columnas de scripts posteriores (negocio / archivos), se lee con lo que haya.
  let respuestas = primerIntento
  if (esColumnaFaltante(respuestas.error)) respuestas = await cargarRespuestas(`${BASE},negocio`)
  if (esColumnaFaltante(respuestas.error)) respuestas = await cargarRespuestas(BASE)
  if (esFaltaTabla(envios.error) || esFaltaTabla(respuestas.error)) return { ok: false, error: MENSAJE_SCRIPT }
  if (envios.error || respuestas.error) return { ok: false, error: "No se pudo cargar el feedback." }

  type FilaRespuesta = {
    email: string
    calificacion: number
    sin_clientes: boolean
    contactos: unknown
    negocio?: string | null
    archivos?: unknown
    comentario: string | null
    created_at: string
  }

  const filas = (respuestas.data ?? []) as unknown as FilaRespuesta[]
  const rutasDe = (r: FilaRespuesta) =>
    Array.isArray(r.archivos) ? (r.archivos as unknown[]).filter((a): a is string => typeof a === "string") : []
  const todasLasRutas = filas.flatMap(rutasDe)
  const urls = new Map<string, string>()
  if (todasLasRutas.length) {
    const { data } = await ctx.db.storage.from(BUCKET_MEDIA).createSignedUrls(todasLasRutas, 60 * 60 * 24)
    for (const s of data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl)
  }

  return {
    ok: true,
    envios: (envios.data ?? []).map((e) => ({
      email: e.email,
      estado: e.respondido_at ? "respondido" : "pendiente",
      recordatorio: Boolean(e.recordatorio_at),
      vence: venceEnvio(e),
    })),
    respuestas: filas.map((r) => ({
      email: r.email,
      calificacion: r.calificacion,
      sinClientes: r.sin_clientes,
      contactos: Array.isArray(r.contactos) ? (r.contactos as ContactoFeedback[]) : [],
      negocio: r.negocio ?? "",
      comentario: r.comentario ?? "",
      archivos: rutasDe(r)
        .filter((ruta) => urls.has(ruta))
        .map((ruta) => ({
          nombre: nombreDeRuta(ruta),
          url: urls.get(ruta)!,
          video: /\.(mp4|mov|m4v|webm|avi|3gp)$/i.test(ruta),
        })),
      createdAt: r.created_at,
    })),
  }
}

async function enviarLote(
  evento: EventoFeedback,
  destinos: { email: string; token: string }[],
  tipo: TipoMailFeedback,
  fechaLimite: string,
): Promise<{ enviados: string[]; fallidos: string[]; reconectar: boolean }> {
  const tokenGraph = (await cookies()).get(GRAPH_TOKEN_COOKIE)?.value
  if (!tokenGraph) return { enviados: [], fallidos: [], reconectar: true }
  const base = await origen()
  const enviados: string[] = []
  const fallidos: string[] = []

  for (const d of destinos) {
    try {
      await enviarMailHtml({
        token: tokenGraph,
        to: d.email,
        subject: asuntoFeedback(evento.nombre, tipo),
        html: buildEncuestaMailHtml({
          marca: marcaDeEmail(d.email),
          eventoNombre: evento.nombre,
          fechaEvento: evento.fecha,
          lugar: evento.ubicacion || undefined,
          fechaLimite,
          link: `${base}/encuesta/${d.token}`,
          tipo,
        }),
      })
      enviados.push(d.email)
    } catch (err) {
      if (err instanceof GraphAuthError) return { enviados, fallidos, reconectar: true }
      console.error("[feedback] envío fallido:", err instanceof Error ? err.message : "desconocido")
      fallidos.push(d.email)
    }
  }
  return { enviados, fallidos, reconectar: false }
}

export async function enviarFeedback(eventoId: number, emails: string[]): Promise<ResultadoEnvio> {
  const ctx = await requireMarketing()
  if (!ctx.ok) return { ok: false, error: ctx.error }
  if (!ENVIO_MAIL_HABILITADO) return { ok: false, error: MENSAJE_ENVIO_PAUSADO }
  const evento = await cargarEvento(Number(eventoId))
  if (!evento) return { ok: false, error: "No encontramos el evento." }

  const lista = Array.from(
    new Set((Array.isArray(emails) ? emails : []).map((e) => String(e).trim().toLowerCase())),
  ).filter(esEmailCorporativoValido)
  if (lista.length === 0) return { ok: false, error: "Cargá al menos una casilla @fyo.com o @amauta.ag." }
  if (lista.length > MAX_DESTINATARIOS) return { ok: false, error: `Máximo ${MAX_DESTINATARIOS} casillas por envío.` }

  const existentes = await ctx.db
    .from(T_ENVIOS)
    .select("email,token,respondido_at")
    .eq("evento_id", evento.id)
    .in("email", lista)
  if (esFaltaTabla(existentes.error)) return { ok: false, error: MENSAJE_SCRIPT }
  if (existentes.error) return { ok: false, error: "No se pudo preparar el envío." }

  const porEmail = new Map((existentes.data ?? []).map((e) => [e.email as string, e]))
  const omitidos = lista.filter((e) => porEmail.get(e)?.respondido_at).length
  const nuevos = lista
    .filter((e) => !porEmail.has(e))
    .map((email) => ({
      evento_id: evento.id,
      email,
      token: randomBytes(24).toString("base64url"),
      enviado_por: ctx.sesion.usuario.email,
    }))
  if (nuevos.length) {
    const { error } = await ctx.db.from(T_ENVIOS).insert(nuevos)
    if (error) return { ok: false, error: "No se pudieron registrar los envíos." }
  }

  const pendientesExistentes = (existentes.data ?? []).filter((e) => !e.respondido_at)
  const destinos = [
    ...nuevos.map((n) => ({ email: n.email, token: n.token })),
    ...pendientesExistentes.map((e) => ({ email: e.email as string, token: e.token as string })),
  ]
  const res = await enviarLote(evento, destinos, "original", fechaLimiteFeedback(hoyAR()))
  // Volver a mandar el primer envío a quien seguía pendiente reinicia su plazo desde hoy.
  const reenviadosExistentes = pendientesExistentes.map((e) => e.email as string).filter((e) => res.enviados.includes(e))
  if (reenviadosExistentes.length) {
    await ctx.db
      .from(T_ENVIOS)
      .update({ enviado_at: new Date().toISOString(), recordatorio_at: null })
      .eq("evento_id", evento.id)
      .in("email", reenviadosExistentes)
  }
  if (res.reconectar && res.enviados.length === 0) return { ok: false, error: MENSAJE_RECONECTAR, reconectar: true }
  return { ok: true, enviados: res.enviados.length, omitidos, fallidos: res.fallidos }
}

export async function reenviarPendientes(eventoId: number): Promise<ResultadoEnvio> {
  const ctx = await requireMarketing()
  if (!ctx.ok) return { ok: false, error: ctx.error }
  if (!ENVIO_MAIL_HABILITADO) return { ok: false, error: MENSAJE_ENVIO_PAUSADO }
  const evento = await cargarEvento(Number(eventoId))
  if (!evento) return { ok: false, error: "No encontramos el evento." }

  const pendientes = await ctx.db
    .from(T_ENVIOS)
    .select("email,token,enviado_at,recordatorio_at")
    .eq("evento_id", evento.id)
    .is("respondido_at", null)
  if (esFaltaTabla(pendientes.error)) return { ok: false, error: MENSAJE_SCRIPT }
  if (pendientes.error) return { ok: false, error: "No se pudieron cargar los pendientes." }
  if (!pendientes.data?.length) return { ok: false, error: "No hay pendientes para reenviar." }

  const hoy = hoyAR()
  const vencidos = pendientes.data.filter((p) => hoy > venceEnvio(p))
  if (!vencidos.length) {
    return { ok: false, error: "El reenvío se habilita cuando vence el plazo de 2 días hábiles del envío." }
  }

  const res = await enviarLote(
    evento,
    vencidos.map((p) => ({ email: p.email as string, token: p.token as string })),
    "recordatorio",
    fechaLimiteRecordatorio(hoy),
  )
  if (res.enviados.length) {
    await ctx.db
      .from(T_ENVIOS)
      .update({ recordatorio_at: new Date().toISOString() })
      .eq("evento_id", evento.id)
      .in("email", res.enviados)
  }
  if (res.reconectar && res.enviados.length === 0) return { ok: false, error: MENSAJE_RECONECTAR, reconectar: true }
  return { ok: true, enviados: res.enviados.length, omitidos: 0, fallidos: res.fallidos }
}

// ---------- Lado del asistente (link personal) ----------

export type EstadoLink =
  | { estado: "ok"; eventoNombre: string; fechaLimite: string }
  | { estado: "invalido" | "respondido" | "vencido" | "otro_usuario" | "sin_base"; fechaLimite?: string }

export async function getEstadoLink(token: string): Promise<EstadoLink> {
  if (!supabaseAdmin) return { estado: "sin_base" }
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return { estado: "invalido" }
  const { data, error } = await supabaseAdmin
    .from(T_ENVIOS)
    .select("evento_id,email,enviado_at,recordatorio_at,respondido_at")
    .eq("token", token)
    .maybeSingle()
  if (error || !data) return { estado: esFaltaTabla(error) ? "sin_base" : "invalido" }

  const sesion = await getSesionConPermisos()
  if (!sesion) return { estado: "invalido" }
  if (!sesion.usuario.esDesarrollo && sesion.usuario.email.toLowerCase() !== data.email.toLowerCase()) {
    return { estado: "otro_usuario" }
  }
  if (data.respondido_at) return { estado: "respondido" }

  const evento = await cargarEvento(data.evento_id)
  if (!evento) return { estado: "invalido" }
  const fechaLimite = venceEnvio(data)
  if (hoyAR() > fechaLimite) return { estado: "vencido", fechaLimite }
  return { estado: "ok", eventoNombre: evento.nombre, fechaLimite }
}

function limpiar(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : ""
}

const TIPOS_MEDIA = /^(image|video)\//

// Devuelve URLs firmadas para que el navegador suba cada foto/video directo al bucket,
// sin pasar el archivo por el servidor (los videos superan el límite de las Server Actions).
export async function prepararSubidas(
  token: string,
  archivos: { nombre: string; tipo: string; tamano: number }[],
): Promise<{ ok: true; subidas: { ruta: string; token: string }[] } | { ok: false; error: string }> {
  const estado = await getEstadoLink(token)
  if (estado.estado !== "ok" || !supabaseAdmin) return { ok: false, error: "El link no es válido." }
  const lista = Array.isArray(archivos) ? archivos : []
  if (lista.length === 0) return { ok: true, subidas: [] }
  if (lista.length > MAX_ARCHIVOS) return { ok: false, error: `Podés subir hasta ${MAX_ARCHIVOS} archivos.` }
  if (lista.some((a) => !TIPOS_MEDIA.test(String(a?.tipo)) || !(Number(a?.tamano) > 0))) {
    return { ok: false, error: "Solo se aceptan fotos y videos." }
  }
  if (lista.some((a) => Number(a.tamano) > MAX_BYTES_ARCHIVO)) {
    return { ok: false, error: "Cada archivo puede pesar hasta 50 MB." }
  }

  const { data: envio } = await supabaseAdmin.from(T_ENVIOS).select("id").eq("token", token).maybeSingle()
  if (!envio) return { ok: false, error: "El link no es válido." }

  const subidas: { ruta: string; token: string }[] = []
  for (const a of lista) {
    const limpio = String(a.nombre).normalize("NFD").replace(/[^\w.-]+/g, "_").slice(-80) || "archivo"
    const ruta = `${envio.id}/${crypto.randomUUID()}-${limpio}`
    const { data, error } = await supabaseAdmin.storage.from(BUCKET_MEDIA).createSignedUploadUrl(ruta)
    if (error || !data) {
      console.error("[feedback] no se pudo preparar la subida:", error?.message)
      return { ok: false, error: "No se pudieron subir los archivos. Falta correr el script 011_feedback_negocio_y_media.sql." }
    }
    subidas.push({ ruta: data.path, token: data.token })
  }
  return { ok: true, subidas }
}

export async function responderFeedback(
  token: string,
  datos: {
    calificacion: number
    sinClientes: boolean
    contactos: ContactoFeedback[]
    negocio?: string
    comentario: string
    archivos?: string[]
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const estado = await getEstadoLink(token)
  if (estado.estado === "respondido") return { ok: false, error: "Este link ya fue respondido." }
  if (estado.estado === "vencido") return { ok: false, error: "El plazo para responder ya venció." }
  if (estado.estado !== "ok" || !supabaseAdmin) return { ok: false, error: "El link no es válido." }

  const calificacion = Number(datos?.calificacion)
  if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
    return { ok: false, error: "Elegí una calificación." }
  }
  const sinClientes = Boolean(datos?.sinClientes)
  const contactos = sinClientes
    ? []
    : (Array.isArray(datos?.contactos) ? datos.contactos : []).slice(0, 100).map((c) => ({
        grupoEconomico: limpiar(c?.grupoEconomico),
        nombre: limpiar(c?.nombre),
        apellido: limpiar(c?.apellido),
        posicion: limpiar(c?.posicion),
      }))
  if (!sinClientes && (contactos.length === 0 || contactos.some((c) => !c.grupoEconomico || !c.nombre || !c.apellido))) {
    return { ok: false, error: "Completá Grupo económico, Nombre y Apellido de cada cliente." }
  }

  // Marcar respondido primero y solo si seguía pendiente: evita doble respuesta con el mismo link.
  const marcado = await supabaseAdmin
    .from(T_ENVIOS)
    .update({ respondido_at: new Date().toISOString() })
    .eq("token", token)
    .is("respondido_at", null)
    .select("id,evento_id,email")
    .maybeSingle()
  if (marcado.error || !marcado.data) return { ok: false, error: "Este link ya fue respondido." }

  const envioId = marcado.data.id
  const negocio = limpiar(datos?.negocio, 2000)
  const comentario = limpiar(datos?.comentario, 2000)
  const fila = {
    envio_id: envioId,
    evento_id: marcado.data.evento_id,
    email: marcado.data.email,
    calificacion,
    sin_clientes: sinClientes,
    contactos,
  }
  // Solo se aceptan rutas dentro de la carpeta de este envío.
  const archivos = (Array.isArray(datos?.archivos) ? datos.archivos : [])
    .filter((r): r is string => typeof r === "string" && r.startsWith(`${envioId}/`) && !r.includes(".."))
    .slice(0, MAX_ARCHIVOS)

  let { error } = await supabaseAdmin.from(T_RESPUESTAS).insert({ ...fila, negocio, comentario, archivos })
  if (esColumnaFaltante(error)) {
    // Sin el script 012 no existe "archivos": las rutas quedan registradas en el comentario.
    const conArchivos = [comentario, archivos.length ? `Archivos: ${archivos.join(", ")}` : ""].filter(Boolean).join("\n\n")
    ;({ error } = await supabaseAdmin.from(T_RESPUESTAS).insert({ ...fila, negocio, comentario: conArchivos }))
    if (esColumnaFaltante(error)) {
      // Sin el script 011 tampoco existe "negocio".
      const unido = [negocio && `Negocio: ${negocio}`, conArchivos].filter(Boolean).join("\n\n")
      ;({ error } = await supabaseAdmin.from(T_RESPUESTAS).insert({ ...fila, comentario: unido }))
    }
  }
  if (error) {
    await supabaseAdmin.from(T_ENVIOS).update({ respondido_at: null }).eq("id", marcado.data.id)
    return { ok: false, error: "No se pudo guardar tu respuesta. Probá de nuevo." }
  }
  return { ok: true }
}
