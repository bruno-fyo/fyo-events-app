"use client"

import { useState, useTransition } from "react"
import useSWR from "swr"
import { Download, ImageIcon, Lock, RotateCw, Send, Video, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  enviarFeedback,
  getFeedbackEvento,
  reenviarPendientes,
  type EnvioFeedback,
  type ArchivoFeedback,
  type RespuestaFeedback,
} from "@/app/actions/feedback"
import { iniciarLoginMicrosoft } from "@/lib/auth/login-microsoft"
import {
  asuntoFeedback,
  fechaLimiteFeedback,
  fechaLimiteRecordatorio,
  formatFechaLarga,
  hoyAR,
} from "@/lib/encuesta-mail-html"
import { cn } from "@/lib/utils"

const EVENTO_DEMO: EventoFeedback = {
  nombre: "Expoagro 2026",
  fechaInicio: "2026-03-10",
  fechaFin: "2026-03-13",
  ejercicio: "25-26",
  tipo: "Eventos propios",
  costoDirecto: 0,
  costoIndirecto: 0,
}

const ENVIOS_DEMO: EnvioFeedback[] = [
  { email: "jmontechiano@fyo.com", estado: "respondido", recordatorio: false, vence: "2026-03-18" },
  { email: "gfurrer@fyo.com", estado: "respondido", recordatorio: false, vence: "2026-03-18" },
  { email: "lolmedo@fyo.com", estado: "pendiente", recordatorio: false, vence: "2026-03-18" },
  { email: "mperez@amauta.ag", estado: "pendiente", recordatorio: false, vence: "2026-03-18" },
]

const RESPUESTAS_DEMO: RespuestaFeedback[] = [
  {
    email: "jmontechiano@fyo.com",
    calificacion: 5,
    sinClientes: false,
    negocio: "Cerramos una cobertura de soja con Agro del Sur.",
    comentario: "",
    archivos: [],
    createdAt: "",
    contactos: [
      { grupoEconomico: "Agro del Sur S.A.", nombre: "Martín", apellido: "Gómez", posicion: "Gerente comercial" },
      { grupoEconomico: "Agro del Sur S.A.", nombre: "Laura", apellido: "Ríos", posicion: "Compras" },
    ],
  },
  {
    email: "gfurrer@fyo.com",
    calificacion: 4,
    sinClientes: false,
    negocio: "",
    comentario: "",
    archivos: [],
    createdAt: "",
    contactos: [{ grupoEconomico: "Cereales Pampa", nombre: "Diego", apellido: "Sosa", posicion: "Director" }],
  },
]

const EMAIL_VALIDO = /^[^\s@]+@(fyo\.com|amauta\.ag)$/i

type Aviso = { ok: boolean; mensaje: string; reconectar?: boolean }

type Fila = {
  email: string
  calificacion: number
  grupo: string
  nombre: string
  apellido: string
  posicion: string
  negocio: string
  comentario: string
  archivos: ArchivoFeedback[]
}

function filasDe(respuestas: RespuestaFeedback[]): Fila[] {
  return respuestas.flatMap((r) => {
    const base = {
      email: r.email,
      calificacion: r.calificacion,
      negocio: r.negocio,
      comentario: r.comentario,
      archivos: r.archivos ?? [],
    }
    if (r.sinClientes || r.contactos.length === 0) {
      return [{ ...base, grupo: "Sin clientes", nombre: "", apellido: "", posicion: "" }]
    }
    return r.contactos.map((c) => ({
      ...base,
      grupo: c.grupoEconomico,
      nombre: c.nombre,
      apellido: c.apellido,
      posicion: c.posicion,
    }))
  })
}

export type EventoFeedback = {
  id?: number
  nombre: string
  fechaFin: string
  fechaInicio?: string
  ejercicio?: string
  tipo?: string
  costoDirecto?: number
  costoIndirecto?: number
}

// Evita que Excel interprete textos como fórmulas.
const texto = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v)

function fechaExcel(iso: string | undefined): Date | string {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : ""
}

async function descargarExcel(ev: EventoFeedback, filas: Fila[]) {
  const XLSX = await import("xlsx")

  const tablero = filas
    .filter((f) => f.nombre || f.apellido || f.grupo !== "Sin clientes")
    .map((f) => ({
      ID_Evento: ev.id ?? "",
      Ejercicio: ev.ejercicio ?? "",
      Fecha: fechaExcel(ev.fechaInicio || ev.fechaFin),
      ID_GE: "",
      Evento: texto(ev.nombre),
      Tipo: ev.tipo ?? "",
      "Nombre y Apellido": texto(`${f.nombre} ${f.apellido}`.trim()),
      Email: "",
      CSAT: f.calificacion,
      "Inversión Directa Pesos": ev.costoDirecto ?? 0,
      "Inversión Indirecta Pesos": ev.costoIndirecto ?? 0,
      "Grupo económico": texto(f.grupo),
    }))

  const detalle = filas.map((f) => ({
    Colaborador: f.email,
    Calificación: f.calificacion,
    "Grupo económico": texto(f.grupo),
    Nombre: texto(f.nombre),
    Apellido: texto(f.apellido),
    Posición: texto(f.posicion),
    "Negocio realizado": texto(f.negocio),
    Comentario: texto(f.comentario),
    "Fotos y videos": f.archivos.map((a) => a.nombre).join(", "),
  }))

  const hojaTablero = XLSX.utils.json_to_sheet(tablero, { cellDates: true, dateNF: "dd/mm/yyyy" })
  const rango = XLSX.utils.decode_range(hojaTablero["!ref"] ?? "A1")
  for (let r = 1; r <= rango.e.r; r++) {
    for (const c of [9, 10]) {
      const celda = hojaTablero[XLSX.utils.encode_cell({ r, c })]
      if (celda) celda.z = "#,##0"
    }
  }
  hojaTablero["!cols"] = [10, 8, 12, 8, 32, 20, 26, 26, 6, 22, 22, 28].map((wch) => ({ wch }))
  const hojaDetalle = XLSX.utils.json_to_sheet(detalle)

  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, hojaTablero, "Tablero")
  XLSX.utils.book_append_sheet(libro, hojaDetalle, "Respuestas")
  XLSX.writeFile(libro, `feedback-${ev.nombre.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.xlsx`)
}

export function PanelMarketingPreview({
  embebido = false,
  evento,
}: {
  embebido?: boolean
  evento?: EventoFeedback
}) {
  const ev = evento ?? EVENTO_DEMO
  const eventoId = embebido ? evento?.id : undefined
  const hoy = hoyAR()
  const LIMITE_SI_ENVIO_HOY = fechaLimiteFeedback(hoy)
  const LIMITE_SI_REENVIO_HOY = fechaLimiteRecordatorio(hoy)

  const { data, mutate, isLoading } = useSWR(eventoId ? ["feedback", eventoId] : null, () =>
    getFeedbackEvento(eventoId as number),
  )
  const errorCarga = data && !data.ok ? data.error : null
  const envios = embebido ? (data?.ok ? data.envios : []) : ENVIOS_DEMO
  const respuestas = embebido ? (data?.ok ? data.respuestas : []) : RESPUESTAS_DEMO
  const filas = filasDe(respuestas)

  const [borrador, setBorrador] = useState("")
  const [destinatarios, setDestinatarios] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [avisoReenvio, setAvisoReenvio] = useState<Aviso | null>(null)
  const [enviando, startEnvio] = useTransition()
  const [reenviando, startReenvio] = useTransition()

  function agregar(texto: string) {
    const nuevos = texto
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
    const invalidos = nuevos.filter((e) => !EMAIL_VALIDO.test(e))
    const validos = nuevos.filter((e) => EMAIL_VALIDO.test(e))
    setDestinatarios((prev) => Array.from(new Set([...prev, ...validos])))
    setError(
      invalidos.length
        ? `Revisá estas casillas (separalas solo con coma y que sean @fyo.com o @amauta.ag): ${invalidos.join(", ")}`
        : null,
    )
    setBorrador(invalidos.join(", "))
  }

  function resumen(enviados: number, omitidos: number, fallidos: string[]) {
    const partes = [`${enviados} ${enviados === 1 ? "mail enviado" : "mails enviados"}`]
    if (omitidos) partes.push(`${omitidos} ya habían respondido`)
    if (fallidos.length) partes.push(`no se pudo enviar a: ${fallidos.join(", ")}`)
    return partes.join(" · ")
  }

  function enviar() {
    if (!eventoId) {
      setAviso({ ok: true, mensaje: "Esto es una vista previa: el envío funciona dentro de un evento real." })
      return
    }
    setAviso(null)
    startEnvio(async () => {
      const res = await enviarFeedback(eventoId, destinatarios)
      if (res.ok) {
        setDestinatarios([])
        setAviso({ ok: res.fallidos.length === 0, mensaje: resumen(res.enviados, res.omitidos, res.fallidos) })
        mutate()
      } else {
        setAviso({ ok: false, mensaje: res.error, reconectar: res.reconectar })
      }
    })
  }

  function reenviar() {
    if (!eventoId) {
      setAvisoReenvio({ ok: true, mensaje: "Esto es una vista previa: el reenvío funciona dentro de un evento real." })
      return
    }
    setAvisoReenvio(null)
    startReenvio(async () => {
      const res = await reenviarPendientes(eventoId)
      if (res.ok) {
        setAvisoReenvio({ ok: res.fallidos.length === 0, mensaje: resumen(res.enviados, 0, res.fallidos) })
        mutate()
      } else {
        setAvisoReenvio({ ok: false, mensaje: res.error, reconectar: res.reconectar })
      }
    })
  }

  const respondidos = envios.filter((e) => e.estado === "respondido").length
  const pendientes = envios.filter((e) => e.estado === "pendiente")
  // En la vista previa se simula que los pendientes ya vencieron.
  const reenviables = embebido ? pendientes.filter((p) => hoy > p.vence) : pendientes
  const proximoVencimiento = pendientes
    .filter((p) => hoy <= p.vence)
    .map((p) => p.vence)
    .sort()[0]

  return (
    <div className={cn("flex w-full flex-col", embebido ? "gap-5" : "mx-auto max-w-4xl gap-6 px-4 py-10")}>
      <div className="flex flex-col gap-1">
        <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-fyo uppercase">
          <Lock className="size-3.5" aria-hidden="true" />
          Solo marketing · se habilita al finalizar el evento
        </p>
        {embebido ? (
          <a
            href="/encuesta/preview"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-fyo underline-offset-4 hover:underline"
          >
            Ver cómo le llega el formulario al asistente
          </a>
        ) : (
          <h2 className="text-2xl font-semibold">Pestaña “Feedback” del evento</h2>
        )}
      </div>

      {errorCarga && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorCarga}
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">Enviar formulario a los asistentes</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Pegá o escribí las casillas separadas solo por coma. Cada persona recibe un link único que vence al
            responder.
          </p>
        </div>

        <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-lg border border-input bg-background p-2 focus-within:ring-3 focus-within:ring-ring/50">
          {destinatarios.map((email) => (
            <span key={email} className="flex items-center gap-1 rounded-md bg-fyo-tint px-2 py-1 text-xs font-medium text-fyo-dark">
              {email}
              <button
                type="button"
                onClick={() => setDestinatarios((prev) => prev.filter((d) => d !== email))}
                aria-label={`Quitar ${email}`}
                className="rounded hover:text-destructive"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          <Input
            value={borrador}
            onChange={(e) => setBorrador(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault()
                agregar(borrador)
              }
            }}
            onBlur={() => borrador && agregar(borrador)}
            onPaste={(e) => {
              e.preventDefault()
              agregar(`${borrador},${e.clipboardData.getData("text")}`)
            }}
            placeholder={destinatarios.length ? "" : "nombre@fyo.com, nombre@amauta.ag"}
            aria-label="Casillas de correo de los asistentes"
            className="h-7 min-w-48 flex-1 border-0 bg-transparent px-1 focus-visible:ring-0"
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">{destinatarios.length} destinatarios</span>
          <Button
            onClick={enviar}
            disabled={!destinatarios.length || enviando || Boolean(borrador.trim())}
            className="bg-fyo text-primary-foreground hover:bg-fyo-hover"
          >
            <Send data-icon="inline-start" />
            {enviando ? "Enviando..." : "Enviar formulario"}
          </Button>
        </div>
        <AvisoEnvio aviso={aviso} />
        <p className="text-xs text-muted-foreground">
          El link vence 2 días hábiles después del envío (sin contar sábados ni domingos). Si lo enviás hoy, queda
          disponible hasta el{" "}
          <span className="font-medium text-foreground">{formatFechaLarga(LIMITE_SI_ENVIO_HOY)}</span>.
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">Reenviar a los que no respondieron</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Se habilita para cada persona cuando vencen los 2 días hábiles de su envío. Sale con otro asunto y otro
            texto, y el link se extiende 1 día hábil desde el reenvío (si reenviás hoy, hasta el{" "}
            {formatFechaLarga(LIMITE_SI_REENVIO_HOY)}).
          </p>
        </div>

        <div className="flex flex-col gap-2 rounded-lg bg-muted p-3 text-sm">
          <p>
            <span className="font-medium">Asunto:</span> {asuntoFeedback(ev.nombre, "recordatorio")}
          </p>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Va a:</span>{" "}
            {reenviables.length
              ? reenviables.map((p) => p.email).join(", ")
              : pendientes.length
                ? "Nadie todavía: los pendientes siguen dentro de su plazo"
                : "Todavía no hay pendientes"}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">
            {reenviables.length} de {pendientes.length} pendientes para reenviar
            {proximoVencimiento ? ` · próximo vencimiento: ${formatFechaLarga(proximoVencimiento)}` : ""}
          </span>
          <Button
            variant="outline"
            onClick={reenviar}
            disabled={!reenviables.length || reenviando}
          >
            <RotateCw data-icon="inline-start" />
            {reenviando ? "Reenviando..." : "Reenviar a pendientes"}
          </Button>
        </div>
        <AvisoEnvio aviso={avisoReenvio} />
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Respuestas</h3>
            <p className="text-sm text-muted-foreground">
              {isLoading
                ? "Cargando..."
                : envios.length
                  ? `${respondidos} de ${envios.length} respondieron${embebido ? "" : " (datos de ejemplo)"}`
                  : "Todavía no se envió el formulario."}
            </p>
          </div>
          <Button variant="outline" disabled={!filas.length} onClick={() => descargarExcel(ev, filas)}>
            <Download data-icon="inline-start" />
            Descargar Excel
          </Button>
        </div>

        {envios.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {envios.map((e) => (
              <li
                key={e.email}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium",
                  e.estado === "respondido" ? "bg-fyo-tint text-fyo-dark" : "bg-muted text-muted-foreground",
                )}
              >
                {e.email} · {e.estado}
                {e.estado === "pendiente" && e.recordatorio ? " · recordado" : ""}
              </li>
            ))}
          </ul>
        )}

        {filas.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted text-xs text-muted-foreground uppercase">
                <tr>
                  {["Colaborador", "Calif.", "Grupo económico", "Nombre", "Apellido", "Posición", "Negocio"].map((h) => (
                    <th key={h} scope="col" className="px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                  ))}
                  <th scope="col" className="px-3 py-2 font-semibold whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span>Fotos y videos</span>
                      <DescargarTodo
                        archivos={filas.flatMap((r) => r.archivos)}
                        nombreZip={`fotos-videos-${ev.nombre}`}
                      />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filas.map((r, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-3 py-2 whitespace-nowrap">{r.email}</td>
                    <td className="px-3 py-2">{r.calificacion}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.grupo}</td>
                    <td className="px-3 py-2">{r.nombre}</td>
                    <td className="px-3 py-2">{r.apellido}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.posicion}</td>
                    <td className="min-w-48 px-3 py-2">{r.negocio}</td>
                    <td className="px-3 py-2">
                      {r.archivos.length > 0 && (
                        <ul className="flex flex-col gap-1">
                          {r.archivos.map((a) => (
                            <li key={a.url}>
                              <a
                                href={a.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex max-w-48 items-center gap-1 text-fyo underline-offset-2 hover:underline"
                              >
                                {a.video ? (
                                  <Video className="size-3.5 shrink-0" aria-hidden="true" />
                                ) : (
                                  <ImageIcon className="size-3.5 shrink-0" aria-hidden="true" />
                                )}
                                <span className="truncate">{a.nombre}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function nombreUnico(nombre: string, usados: Set<string>) {
  let candidato = nombre
  let n = 1
  while (usados.has(candidato)) {
    const punto = nombre.lastIndexOf(".")
    candidato = punto > 0 ? `${nombre.slice(0, punto)} (${n})${nombre.slice(punto)}` : `${nombre} (${n})`
    n++
  }
  usados.add(candidato)
  return candidato
}

function DescargarTodo({ archivos, nombreZip }: { archivos: ArchivoFeedback[]; nombreZip: string }) {
  const [estado, setEstado] = useState<{ hechos: number; error: string | null } | null>(null)
  const descargando = estado !== null && estado.error === null

  async function descargar() {
    setEstado({ hechos: 0, error: null })
    try {
      const { zipSync } = await import("fflate")
      const contenido: Record<string, Uint8Array> = {}
      const usados = new Set<string>()
      let hechos = 0
      for (const a of archivos) {
        const res = await fetch(a.url)
        if (!res.ok) throw new Error(`No se pudo bajar ${a.nombre}`)
        contenido[nombreUnico(a.nombre, usados)] = new Uint8Array(await res.arrayBuffer())
        hechos++
        setEstado({ hechos, error: null })
      }
      // Fotos y videos ya vienen comprimidos: se guardan sin recomprimir para que sea rápido.
      const zip = zipSync(contenido, { level: 0 })
      const url = URL.createObjectURL(new Blob([zip], { type: "application/zip" }))
      const link = document.createElement("a")
      link.href = url
      link.download = `${nombreZip.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.zip`
      link.click()
      URL.revokeObjectURL(url)
      setEstado(null)
    } catch (e) {
      setEstado({
        hechos: 0,
        error: e instanceof Error ? `${e.message}. Cerrá y volvé a abrir el panel.` : "No se pudo descargar.",
      })
    }
  }

  if (!archivos.length) return null

  return (
    <span className="flex items-center gap-2 normal-case">
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-7 gap-1 px-2 text-xs"
        disabled={descargando}
        onClick={descargar}
      >
        <Download className="size-3.5" aria-hidden="true" />
        {descargando ? `Descargando ${estado?.hechos ?? 0}/${archivos.length}…` : `Descargar todo (${archivos.length})`}
      </Button>
      {estado?.error && (
        <span role="alert" className="font-normal text-destructive">
          {estado.error}
        </span>
      )}
    </span>
  )
}

function AvisoEnvio({ aviso }: { aviso: Aviso | null }) {
  if (!aviso) return null
  return (
    <p
      role="status"
      className={cn(
        "rounded-lg px-3 py-2 text-sm",
        aviso.ok ? "bg-fyo/10 text-fyo" : "bg-destructive/10 text-destructive",
      )}
    >
      {aviso.mensaje}
      {aviso.reconectar && (
        <>
          {" "}
          <button
            type="button"
            onClick={() => iniciarLoginMicrosoft()}
            className="font-semibold underline underline-offset-2"
          >
            Reconectar
          </button>
        </>
      )}
    </p>
  )
}
