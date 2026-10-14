"use client"

import { useState } from "react"
import { Download, Lock, RotateCw, Send, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  asuntoFeedback,
  fechaLimiteFeedback,
  fechaLimiteRecordatorio,
  formatFechaLarga,
} from "@/lib/encuesta-mail-html"
import { cn } from "@/lib/utils"

const EVENTO_DEMO = { nombre: "Expoagro 2026", fechaFin: "2026-03-13" }

type Envio = { email: string; estado: "respondido" | "pendiente" }

const ENVIOS_DEMO: Envio[] = [
  { email: "jmontechiano@fyo.com", estado: "respondido" },
  { email: "gfurrer@fyo.com", estado: "respondido" },
  { email: "lolmedo@fyo.com", estado: "pendiente" },
  { email: "mperez@amauta.ag", estado: "pendiente" },
]

const RESPUESTAS_DEMO = [
  { email: "jmontechiano@fyo.com", calificacion: 5, grupo: "Agro del Sur S.A.", nombre: "Martín", apellido: "Gómez", posicion: "Gerente comercial" },
  { email: "jmontechiano@fyo.com", calificacion: 5, grupo: "Agro del Sur S.A.", nombre: "Laura", apellido: "Ríos", posicion: "Compras" },
  { email: "gfurrer@fyo.com", calificacion: 4, grupo: "Cereales Pampa", nombre: "Diego", apellido: "Sosa", posicion: "Director" },
]

const EMAIL_VALIDO = /^[^\s@]+@(fyo\.com|amauta\.ag)$/i

export function PanelMarketingPreview({
  embebido = false,
  evento,
}: {
  embebido?: boolean
  evento?: { nombre: string; fechaFin: string }
}) {
  const ev = evento ?? EVENTO_DEMO
  const LIMITE_ORIGINAL = fechaLimiteFeedback(ev.fechaFin)
  const LIMITE_RECORDATORIO = fechaLimiteRecordatorio(LIMITE_ORIGINAL)
  // Dentro del evento real todavía no hay envíos ni respuestas guardadas: no mostrar ejemplos.
  const envios: Envio[] = embebido ? [] : ENVIOS_DEMO
  const respuestas = embebido ? [] : RESPUESTAS_DEMO
  const [borrador, setBorrador] = useState("")
  const [destinatarios, setDestinatarios] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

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

  const respondidos = envios.filter((e) => e.estado === "respondido").length
  const pendientes = envios.filter((e) => e.estado === "pendiente")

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
          <Button disabled={!destinatarios.length} className="bg-fyo text-primary-foreground hover:bg-fyo-hover">
            <Send data-icon="inline-start" />
            Enviar formulario
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          El link vence 2 días hábiles después del evento (sin contar sábados ni domingos): hasta el{" "}
          <span className="font-medium text-foreground">{formatFechaLarga(LIMITE_ORIGINAL)}</span>.
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">Reenviar a los que no respondieron</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Se habilita cuando vence el primer plazo. Sale con otro asunto y otro texto, y el link se extiende 1 día
            hábil más (hasta el {formatFechaLarga(LIMITE_RECORDATORIO)}).
          </p>
        </div>

        <div className="flex flex-col gap-2 rounded-lg bg-muted p-3 text-sm">
          <p>
            <span className="font-medium">Asunto:</span> {asuntoFeedback(ev.nombre, "recordatorio")}
          </p>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Va a:</span>{" "}
            {pendientes.length ? pendientes.map((p) => p.email).join(", ") : "Todavía no hay pendientes"}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">
            {pendientes.length} pendientes · habilitado desde el {formatFechaLarga(LIMITE_ORIGINAL)}
          </span>
          <Button variant="outline" disabled={!pendientes.length}>
            <RotateCw data-icon="inline-start" />
            Reenviar a pendientes
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Respuestas</h3>
            <p className="text-sm text-muted-foreground">
              {envios.length
                ? `${respondidos} de ${envios.length} respondieron${embebido ? "" : " (datos de ejemplo)"}`
                : "Todavía no se envió el formulario."}
            </p>
          </div>
          <Button variant="outline" disabled={!respuestas.length}>
            <Download data-icon="inline-start" />
            Descargar Excel
          </Button>
        </div>

        {respuestas.length > 0 && (
        <>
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
            </li>
          ))}
        </ul>

        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted text-xs text-muted-foreground uppercase">
              <tr>
                {["Colaborador", "Calif.", "Grupo económico", "Nombre", "Apellido", "Posición"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {respuestas.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="px-3 py-2 whitespace-nowrap">{r.email}</td>
                  <td className="px-3 py-2">{r.calificacion}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{r.grupo}</td>
                  <td className="px-3 py-2">{r.nombre}</td>
                  <td className="px-3 py-2">{r.apellido}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{r.posicion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
        )}
      </section>
    </div>
  )
}
