"use client"

import type { Empresa } from "@/lib/constants"

const OPCIONES: { value: Empresa; label: string }[] = [
  { value: "fyo", label: "fyo" },
  { value: "amauta", label: "Amauta" },
]

// Switch fyo / Amauta. "sobreImagen" es para el header del bloque del evento.
export function EmpresaSwitch({
  value,
  onChange,
  variant = "default",
  label = "Ver información de",
}: {
  value: Empresa
  onChange: (v: Empresa) => void
  variant?: "default" | "sobreImagen"
  label?: string
}) {
  const base =
    variant === "sobreImagen"
      ? "bg-black/30 ring-1 ring-white/25 backdrop-blur-sm"
      : "bg-muted ring-1 ring-border"
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex rounded-full p-0.5 ${base}`}>
      {OPCIONES.map((op) => {
        const on = op.value === value
        const cls =
          variant === "sobreImagen"
            ? on
              ? "bg-white text-foreground shadow-sm"
              : "text-white/85 hover:text-white"
            : on
              ? "bg-fyo text-white shadow-sm"
              : "text-muted-foreground hover:text-foreground"
        return (
          <button
            key={op.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(op.value)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${cls}`}
          >
            {op.label}
          </button>
        )
      })}
    </div>
  )
}
