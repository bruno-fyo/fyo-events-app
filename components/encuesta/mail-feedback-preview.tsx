"use client"

import { useMemo, useState } from "react"
import type { MarcaAgenda } from "@/lib/agenda-html"
import { asuntoFeedback, buildEncuestaMailHtml } from "@/lib/encuesta-mail-html"

const EJEMPLO = {
  eventoNombre: "Expoagro 2026",
  fechaEvento: "10 al 13 de Marzo de 2026",
  lugar: "San Nicolás, Buenos Aires",
  fechaFin: "2026-03-13",
  link: "https://eventos.fyo.com/encuesta/ejemplo",
}

const MARCAS: { id: MarcaAgenda; label: string }[] = [
  { id: "fyo", label: "fyo" },
  { id: "amauta", label: "Amauta" },
]

export function MailFeedbackPreview() {
  const [marca, setMarca] = useState<MarcaAgenda>("fyo")
  const html = useMemo(() => buildEncuestaMailHtml({ marca, ...EJEMPLO }), [marca])

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-foreground">Mail que recibe el colaborador</h2>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Asunto:</span> {asuntoFeedback(EJEMPLO.eventoNombre)}
          </p>
        </div>
        <div role="tablist" aria-label="Marca del mail" className="flex gap-1 rounded-lg border border-border p-1">
          {MARCAS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={marca === m.id}
              onClick={() => setMarca(m.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                marca === m.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <iframe
        title={`Preview del mail de feedback (${marca})`}
        srcDoc={html}
        className="h-[1100px] w-full rounded-xl border border-border bg-card"
      />
    </section>
  )
}
