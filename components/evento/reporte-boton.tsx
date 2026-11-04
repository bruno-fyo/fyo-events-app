"use client"

import { useState } from "react"
import { FileDown, Loader2 } from "lucide-react"
import { cargarEncuentros } from "@/app/actions/encuentros"
import { getFeedbackEvento } from "@/app/actions/feedback"
import { ENCUENTROS_DEMO } from "@/lib/powerbi/encuentros-demo"
import { generarReporteEventoHtml, type ReporteInput } from "@/lib/reporte-evento-html"
import { eventoRealizado, type Evento } from "@/lib/eventos-data"
import type { Empresa } from "@/lib/constants"

function nombreArchivo(nombre: string): string {
  const base = nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()
  return `reporte-${base || "evento"}.html`
}

export function ReporteBoton({
  evento,
  empresa,
  puedeVerCostos,
}: {
  evento: Evento
  empresa: Empresa
  puedeVerCostos: boolean
}) {
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState("")

  async function descargar() {
    setGenerando(true)
    setError("")
    try {
      const realizado = eventoRealizado(evento)
      const [enc, fb] = realizado
        ? await Promise.all([
            cargarEncuentros(evento.id).catch(() => null),
            getFeedbackEvento(evento.id).catch(() => null),
          ])
        : [null, null]

      const encuentros: ReporteInput["encuentros"] =
        enc?.estado === "ok"
          ? { data: enc.data, ejemplo: false }
          : enc?.estado === "sin-config"
            ? { data: ENCUENTROS_DEMO, ejemplo: true }
            : null

      const html = generarReporteEventoHtml({
        evento,
        empresa,
        puedeVerCostos,
        encuentros,
        feedback: fb?.ok ? { envios: fb.envios, respuestas: fb.respuestas } : null,
      })
      const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }))
      const a = document.createElement("a")
      a.href = url
      a.download = nombreArchivo(evento.nombre)
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setError("No pudimos generar el reporte. Probá de nuevo.")
    } finally {
      setGenerando(false)
    }
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={descargar}
        disabled={generando}
        className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/25 disabled:opacity-70"
      >
        {generando ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <FileDown className="size-4" aria-hidden="true" />}
        {generando ? "Generando…" : "Descargar reporte"}
      </button>
      {error && (
        <span role="alert" className="text-xs text-white/90">
          {error}
        </span>
      )}
    </span>
  )
}
