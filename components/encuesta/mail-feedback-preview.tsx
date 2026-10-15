"use client"

import { useMemo, useState } from "react"
import type { MarcaAgenda } from "@/lib/agenda-html"
import {
  asuntoFeedback,
  buildEncuestaMailHtml,
  fechaLimiteFeedback,
  fechaLimiteRecordatorio,
  sumarDiasHabiles,
  type TipoMailFeedback,
} from "@/lib/encuesta-mail-html"

const EJEMPLO = {
  eventoNombre: "Expoagro 2026",
  fechaEvento: "10 al 13 de Marzo de 2026",
  lugar: "San Nicolás, Buenos Aires",
  fechaEnvio: "2026-03-16",
  link: "https://eventos.fyo.com/encuesta/ejemplo",
}

const LIMITE_ORIGINAL = fechaLimiteFeedback(EJEMPLO.fechaEnvio)
const LIMITE_RECORDATORIO = fechaLimiteRecordatorio(sumarDiasHabiles(LIMITE_ORIGINAL, 1))

const MARCAS: { id: MarcaAgenda; label: string }[] = [
  { id: "fyo", label: "fyo" },
  { id: "amauta", label: "Amauta" },
]

const TIPOS: { id: TipoMailFeedback; label: string }[] = [
  { id: "original", label: "Primer envío" },
  { id: "recordatorio", label: "Reenvío" },
]

function Selector<T extends string>({
  label,
  opciones,
  valor,
  onChange,
}: {
  label: string
  opciones: { id: T; label: string }[]
  valor: T
  onChange: (v: T) => void
}) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-lg border border-border p-1">
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={valor === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            valor === o.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function MailFeedbackPreview() {
  const [marca, setMarca] = useState<MarcaAgenda>("fyo")
  const [tipo, setTipo] = useState<TipoMailFeedback>("original")
  const html = useMemo(
    () =>
      buildEncuestaMailHtml({
        marca,
        tipo,
        ...EJEMPLO,
        fechaLimite: tipo === "recordatorio" ? LIMITE_RECORDATORIO : LIMITE_ORIGINAL,
      }),
    [marca, tipo],
  )

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-foreground">Mail que recibe el colaborador</h2>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Asunto:</span> {asuntoFeedback(EJEMPLO.eventoNombre, tipo)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Selector label="Tipo de envío" opciones={TIPOS} valor={tipo} onChange={setTipo} />
          <Selector label="Marca del mail" opciones={MARCAS} valor={marca} onChange={setMarca} />
        </div>
      </div>
      <iframe
        title={`Preview del mail de feedback (${marca}, ${tipo})`}
        srcDoc={html}
        className="h-[1100px] w-full rounded-xl border border-border bg-card"
      />
    </section>
  )
}
