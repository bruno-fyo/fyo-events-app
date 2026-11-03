"use client"

import { useMemo, useState, useTransition } from "react"
import { Download, CalendarRange, Mail, Loader2, Trash2, RotateCcw, Send, X, Film } from "lucide-react"
import { Input } from "@/components/ui/input"

const EMAIL_CORPORATIVO = /^[^\s@]+@(fyo\.com|amauta\.ag)$/i
import { enviarAgendaPorMail } from "@/app/actions/agenda"
import { iniciarLoginMicrosoft } from "@/lib/auth/login-microsoft"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { Evento } from "@/lib/eventos-data"
import {
  EJERCICIOS,
  mesesDeEjercicio,
  mesNombreLargo,
  periodoActual,
  catMeta,
  estadoMeta,
} from "@/lib/constants"
import { buildAgendaHtml, materialAudiovisualDe, type MarcaAgenda } from "@/lib/agenda-html"

export function AgendaModal({
  open,
  onOpenChange,
  eventos,
  marca = "fyo",
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  eventos: Evento[]
  marca?: MarcaAgenda
}) {
  const [periodoInicial] = useState(() => periodoActual())
  const [ejercicio, setEjercicio] = useState<string>(periodoInicial.ejercicio)
  const meses = useMemo(() => mesesDeEjercicio(ejercicio), [ejercicio])
  const [mes, setMes] = useState<string>(periodoInicial.mes)

  const [excluidos, setExcluidos] = useState<Set<string>>(() => new Set())

  const mesActual = meses.find((m) => m.value === mes) ?? meses[0]
  const eventosDelMes = useMemo(
    () =>
      eventos
        .filter((e) => e.mes === mes && e.estado !== "no")
        .filter((e) => !excluidos.has(String(e.id)))
        .sort((a, b) => (a.fechaInicio ?? "").localeCompare(b.fechaInicio ?? "")),
    [eventos, mes, excluidos],
  )

  function excluirEvento(id: string) {
    setExcluidos((prev) => new Set(prev).add(id))
    setEnvio(null)
  }

  function restaurarEventos() {
    setExcluidos(new Set())
    setEnvio(null)
  }

  const [sinMaterial, setSinMaterial] = useState<Set<string>>(() => new Set())

  function toggleMaterial(id: string) {
    setSinMaterial((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setEnvio(null)
  }

  const [enviando, startEnvio] = useTransition()
  const [envio, setEnvio] = useState<{
    ok: boolean
    mensaje: string
    reconectar?: boolean
  } | null>(null)

  function handleEjercicioChange(v: string) {
    setEjercicio(v)
    const nuevosMeses = mesesDeEjercicio(v)
    setMes(nuevosMeses[0]?.value ?? "")
    setExcluidos(new Set())
    setSinMaterial(new Set())
    setEnvio(null)
  }

  const [borrador, setBorrador] = useState("")
  const [destinatarios, setDestinatarios] = useState<string[]>([])
  const [errorCasillas, setErrorCasillas] = useState<string | null>(null)
  const [destinoEnvio, setDestinoEnvio] = useState<"mio" | "otros" | null>(null)

  function agregarCasillas(texto: string) {
    const nuevos = texto
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
    const invalidos = nuevos.filter((e) => !EMAIL_CORPORATIVO.test(e))
    const validos = nuevos.filter((e) => EMAIL_CORPORATIVO.test(e))
    setDestinatarios((prev) => Array.from(new Set([...prev, ...validos])))
    setErrorCasillas(
      invalidos.length
        ? `Revisá estas casillas (separalas solo con coma y que sean @fyo.com o @amauta.ag): ${invalidos.join(", ")}`
        : null,
    )
    setBorrador(invalidos.join(", "))
  }

  function handleEnviarMail(destino: "mio" | "otros") {
    setEnvio(null)
    setDestinoEnvio(destino)
    startEnvio(async () => {
      const res = await enviarAgendaPorMail(
        mes,
        Array.from(excluidos),
        destino === "otros" ? destinatarios : [],
        Array.from(sinMaterial),
      )
      if (!res.ok) {
        setEnvio({ ok: false, mensaje: res.error, reconectar: res.reconectar })
        return
      }
      if (destino === "otros") setDestinatarios([])
      const base =
        destino === "mio"
          ? `Listo, te lo enviamos a ${res.enviados[0]}.`
          : `Listo, se envió a ${res.enviados.length} ${res.enviados.length === 1 ? "casilla" : "casillas"}.`
      setEnvio({
        ok: res.fallidos.length === 0,
        mensaje: res.fallidos.length ? `${base} No se pudo enviar a: ${res.fallidos.join(", ")}` : base,
      })
    })
  }

  function handleDownload() {
    const mesNombre = mesNombreLargo(mes)
    const html = buildAgendaHtml(mesNombre, mes.slice(0, 4), eventosDelMes, marca, sinMaterial)
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `agenda-${mesNombre.replace(/\s+/g, "-").toLowerCase()}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
          <DialogTitle className="flex items-center gap-2 font-heading text-lg">
            <CalendarRange className="size-5 text-fyo" aria-hidden="true" />
            Generar agenda del mes
          </DialogTitle>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-1 flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Ejercicio</span>
              <select
                value={ejercicio}
                onChange={(e) => handleEjercicioChange(e.target.value)}
                className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-fyo"
              >
                {EJERCICIOS.map((ej) => (
                  <option key={ej} value={ej}>
                    Ejercicio {ej}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-1 flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Mes</span>
              <select
                value={mes}
                onChange={(e) => {
                  setMes(e.target.value)
                  setExcluidos(new Set())
                  setSinMaterial(new Set())
                  setEnvio(null)
                }}
                className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-fyo"
              >
                {meses.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">
                Vista previa — {mesActual?.label}
              </span>
              <div className="flex items-center gap-3">
                {excluidos.size > 0 && (
                  <button
                    type="button"
                    onClick={restaurarEventos}
                    className="flex items-center gap-1 text-xs font-medium text-fyo hover:underline"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Restaurar ({excluidos.size})
                  </button>
                )}
                <span className="text-xs text-fyo-gray">
                  {eventosDelMes.length}{" "}
                  {eventosDelMes.length === 1 ? "evento" : "eventos"}
                </span>
              </div>
            </div>

            {eventosDelMes.length === 0 ? (
              <p className="py-6 text-center text-sm text-fyo-gray">
                {excluidos.size > 0
                  ? "Quitaste todos los eventos de este mes."
                  : "No hay eventos para este mes."}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {eventosDelMes.map((e) => {
                  const cat = catMeta(e.primaryCat)
                  const est = estadoMeta(e.estado)
                  const material = materialAudiovisualDe(e, marca)
                  const id = String(e.id)
                  const materialQuitado = sinMaterial.has(id)
                  return (
                    <li
                      key={e.id}
                      className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
                    >
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.main }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {e.nombre}
                        </p>
                        <p className="truncate text-xs text-fyo-gray">
                          {e.fecha}
                          {e.ubicacion ? ` · ${e.ubicacion}` : ""}
                        </p>
                        {material && (
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-medium ${
                                materialQuitado ? "text-fyo-gray line-through" : "text-fyo"
                              }`}
                            >
                              <Film className="size-3.5" aria-hidden="true" />
                              Link a material audiovisual
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleMaterial(id)}
                              aria-label={
                                materialQuitado
                                  ? `Volver a incluir el material audiovisual de ${e.nombre}`
                                  : `Quitar el material audiovisual de ${e.nombre}`
                              }
                              title={materialQuitado ? "Volver a incluir" : "Quitar link del material"}
                              className={`rounded-md p-1 text-fyo-gray transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fyo ${
                                materialQuitado
                                  ? "hover:bg-fyo/10 hover:text-fyo"
                                  : "hover:bg-destructive/10 hover:text-destructive"
                              }`}
                            >
                              {materialQuitado ? (
                                <RotateCcw className="size-3.5" aria-hidden="true" />
                              ) : (
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${est.bg} ${est.text}`}
                      >
                        {est.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => excluirEvento(String(e.id))}
                        aria-label={`Quitar ${e.nombre} de la agenda`}
                        title="Quitar de la agenda"
                        className="shrink-0 rounded-md p-1.5 text-fyo-gray transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fyo"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="agenda-casillas" className="text-sm font-medium">
              Enviar a otras casillas <span className="font-normal text-muted-foreground">(opcional)</span>
            </label>
            <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-lg border border-input bg-background p-2 focus-within:ring-3 focus-within:ring-ring/50">
              {destinatarios.map((email) => (
                <span
                  key={email}
                  className="flex items-center gap-1 rounded-md bg-fyo-tint px-2 py-1 text-xs font-medium text-fyo-dark"
                >
                  {email}
                  <button
                    type="button"
                    onClick={() => setDestinatarios((prev) => prev.filter((d) => d !== email))}
                    aria-label={`Quitar ${email}`}
                    className="rounded hover:text-destructive"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
              <Input
                id="agenda-casillas"
                value={borrador}
                onChange={(e) => setBorrador(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault()
                    agregarCasillas(borrador)
                  }
                }}
                onBlur={() => borrador && agregarCasillas(borrador)}
                onPaste={(e) => {
                  e.preventDefault()
                  agregarCasillas(`${borrador},${e.clipboardData.getData("text")}`)
                }}
                placeholder={destinatarios.length ? "" : "nombre@fyo.com, nombre@amauta.ag"}
                className="h-7 min-w-48 flex-1 border-0 bg-transparent px-1 focus-visible:ring-0"
              />
            </div>
            {errorCasillas && <p className="text-sm text-destructive">{errorCasillas}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">
                {destinatarios.length} {destinatarios.length === 1 ? "destinatario" : "destinatarios"}
              </span>
              <Button
                variant="outline"
                onClick={() => handleEnviarMail("otros")}
                disabled={
                  eventosDelMes.length === 0 || enviando || !destinatarios.length || Boolean(borrador.trim())
                }
                className="gap-2 rounded-lg border-fyo text-fyo hover:bg-fyo/10"
              >
                {enviando && destinoEnvio === "otros" ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
                {enviando && destinoEnvio === "otros" ? "Enviando…" : "Enviar a estas casillas"}
              </Button>
            </div>
          </div>

          {envio && (
            <p
              role="status"
              className={`rounded-lg px-3 py-2 text-sm ${
                envio.ok ? "bg-fyo/10 text-fyo" : "bg-destructive/10 text-destructive"
              }`}
            >
                {envio.mensaje}
                {envio.reconectar && (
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
            )}

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-lg"
            >
              Cerrar
            </Button>
            <Button
              variant="outline"
              onClick={() => handleEnviarMail("mio")}
              disabled={eventosDelMes.length === 0 || enviando}
              className="gap-2 rounded-lg border-fyo text-fyo hover:bg-fyo/10"
            >
              {enviando && destinoEnvio === "mio" ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Mail className="size-4" aria-hidden="true" />
              )}
              {enviando && destinoEnvio === "mio" ? "Enviando…" : "Enviar a mi mail"}
            </Button>
            <Button
              onClick={handleDownload}
              disabled={eventosDelMes.length === 0}
              className="gap-2 rounded-lg bg-fyo text-white hover:bg-fyo-dark"
            >
              <Download className="size-4" aria-hidden="true" />
              Descargar HTML
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
