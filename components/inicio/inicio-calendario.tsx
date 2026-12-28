"use client"

import { useMemo, useState } from "react"
import type { Evento } from "@/lib/eventos-data"
import { catMeta, empresasDeEvento, estadoMeta } from "@/lib/constants"
import { FERIADOS } from "@/lib/feriados"

const DIAS_SEMANA = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"]
const MAX_PUNTOS = 3

function isoHoy(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function sumarDia(iso: string): string {
  const d = new Date(iso + "T00:00:00")
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// Días (YYYY-MM-DD) en los que ocurre el evento: el cronograma si existe, si no el rango inicio→fin.
function diasDelEvento(e: Evento): string[] {
  if (e.dias.length > 0) return e.dias.map((d) => d.fecha).filter(Boolean)
  if (!e.fechaInicio) return []
  const fin = e.fechaFin && e.fechaFin >= e.fechaInicio ? e.fechaFin : e.fechaInicio
  const out: string[] = []
  for (let d = e.fechaInicio; d <= fin && out.length < 62; d = sumarDia(d)) out.push(d)
  return out
}

function nombreMes(mes: string): string {
  const d = new Date(mes + "-01T00:00:00")
  return d.toLocaleDateString("es-AR", { month: "long" })
}

export function InicioCalendario({
  mes,
  eventos,
  marca,
  onOpenEvento,
}: {
  mes: string // "YYYY-MM"
  eventos: Evento[] // ya filtrados para este mes
  marca: "fyo" | "amauta"
  onOpenEvento: (e: Evento) => void
}) {
  const [diaSel, setDiaSel] = useState<string | null>(null)
  const [mesSel, setMesSel] = useState(mes)
  // Al cambiar de mes o filtros se descarta el día elegido.
  if (mesSel !== mes) {
    setMesSel(mes)
    setDiaSel(null)
  }

  const hoy = isoHoy()
  const [anio, mesNum] = mes.split("-").map(Number)
  const primerDia = (new Date(anio, mesNum - 1, 1).getDay() + 6) % 7
  const diasEnMes = new Date(anio, mesNum, 0).getDate()
  const nombre = nombreMes(mes)

  const colorDe = (e: Evento) => {
    const participaAmauta =
      e.primaryCat === "amauta" || e.cats.includes("amauta") || empresasDeEvento(e).includes("amauta")
    return marca === "amauta" && participaAmauta ? catMeta("amauta") : catMeta(e.primaryCat)
  }

  const porDia = useMemo(() => {
    const map = new Map<string, Evento[]>()
    for (const e of eventos) {
      for (const d of diasDelEvento(e)) {
        if (!d.startsWith(mes)) continue
        if (!map.has(d)) map.set(d, [])
        map.get(d)!.push(e)
      }
    }
    return map
  }, [eventos, mes])

  const ordenados = useMemo(
    () =>
      [...eventos].sort((a, b) => {
        const fa = diasDelEvento(a).find((d) => d.startsWith(mes)) ?? "9999"
        const fb = diasDelEvento(b).find((d) => d.startsWith(mes)) ?? "9999"
        return fa.localeCompare(fb) || a.nombre.localeCompare(b.nombre)
      }),
    [eventos, mes],
  )

  const lista = diaSel ? (porDia.get(diaSel) ?? []) : ordenados
  const feriadosLista = Object.entries(FERIADOS).filter(([d]) =>
    diaSel ? d === diaSel : d.startsWith(mes),
  )

  function elegirDia(iso: string) {
    const delDia = porDia.get(iso) ?? []
    if (delDia.length === 1 && !FERIADOS[iso]) {
      setDiaSel(null)
      onOpenEvento(delDia[0])
    } else {
      setDiaSel((prev) => (prev === iso ? null : iso))
    }
  }

  // Feriados (día*2) quedan antes que los eventos del mismo día (día*2+1) en la lista.
  function ordenDe(e: Evento): number {
    const d = diaSel ?? diasDelEvento(e).find((x) => x.startsWith(mes))
    return d ? Number(d.slice(8, 10)) * 2 + 1 : 999
  }

  function fechaCorta(e: Evento): string {
    const d = diaSel ?? diasDelEvento(e).find((x) => x.startsWith(mes))
    return d ? `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}` : "A conf."
  }

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <section
        aria-label={`Calendario de ${nombre} ${anio}`}
        className="w-full shrink-0 rounded-2xl bg-muted p-3.5 lg:max-w-md"
      >
        <div className="grid grid-cols-7 gap-1.5">
          {DIAS_SEMANA.map((d) => (
            <div key={d} className="py-1 text-center text-xs font-medium text-muted-foreground">
              {d}
            </div>
          ))}
          {Array.from({ length: primerDia }, (_, i) => (
            <div key={`vacio-${i}`} aria-hidden="true" />
          ))}
          {Array.from({ length: diasEnMes }, (_, i) => {
            const dia = i + 1
            const iso = `${mes}-${String(dia).padStart(2, "0")}`
            const delDia = porDia.get(iso) ?? []
            const tiene = delDia.length > 0
            const esHoy = iso === hoy
            const pasado = iso < hoy
            const elegido = diaSel === iso
            const feriado = FERIADOS[iso]
            const clickeable = tiene || !!feriado
            const etiqueta = `${dia} de ${nombre}${feriado ? `, feriado: ${feriado}` : ""}${tiene ? `, ${delDia.length} evento${delDia.length > 1 ? "s" : ""}` : ""}`
            return (
              <button
                key={iso}
                type="button"
                disabled={!clickeable}
                aria-label={etiqueta}
                aria-pressed={clickeable ? elegido : undefined}
                onClick={() => elegirDia(iso)}
                className={`flex h-11 flex-col items-center justify-center gap-0.5 rounded-lg border-2 p-0.5 text-[13px] transition-colors ${
                  pasado ? "bg-dia-pasado text-muted-foreground" : "bg-card"
                } ${clickeable ? "cursor-pointer hover:border-fyo" : "cursor-default"} ${
                  elegido ? "border-fyo" : "border-transparent"
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fyo`}
              >
                <span
                  className={`flex size-5.5 items-center justify-center rounded-full ${
                    esHoy
                      ? "bg-fyo font-semibold text-white"
                      : feriado
                        ? "font-semibold text-feriado"
                        : pasado
                          ? "text-muted-foreground"
                          : "text-foreground"
                  }`}
                >
                  {dia}
                </span>
                {clickeable && (
                  <span className="flex flex-wrap items-center justify-center gap-0.5" aria-hidden="true">
                    {feriado && <span className="size-1.5 rounded-full bg-feriado" />}
                    {delDia.slice(0, MAX_PUNTOS).map((e) => (
                      <span
                        key={e.id}
                        className="size-1.5 rounded-full"
                        style={{ background: colorDe(e).main }}
                      />
                    ))}
                    {delDia.length > MAX_PUNTOS && (
                      <span className="text-[10px] leading-none text-muted-foreground">
                        +{delDia.length - MAX_PUNTOS}
                      </span>
                    )}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      <aside className="flex w-full min-w-0 flex-1 flex-col gap-2 rounded-2xl bg-muted p-5">
        <h3 className="text-base font-semibold text-foreground">
          {diaSel
            ? `Eventos del ${Number(diaSel.slice(8, 10))} de ${nombre}`
            : `Eventos de ${nombre} ${anio}`}
        </h3>
        {diaSel && (
          <button
            type="button"
            onClick={() => setDiaSel(null)}
            className="self-start text-xs text-fyo underline underline-offset-2 hover:text-fyo-hover"
          >
            Ver todo el mes
          </button>
        )}
        {lista.length === 0 && feriadosLista.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay eventos con estos filtros en este mes.</p>
        ) : (
          <ul className="flex flex-col">
            {feriadosLista.map(([d, motivo]) => (
              <li
                key={`feriado-${d}`}
                className="flex items-start gap-2.5 border-b border-border px-1.5 py-2 last:border-b-0"
                style={{ order: Number(d.slice(8, 10)) * 2 }}
              >
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-feriado" aria-hidden="true" />
                <span className="min-w-11 text-sm font-semibold text-foreground">
                  {`${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold leading-snug text-feriado">Feriado</span>
                  <span className="text-xs text-muted-foreground">{motivo}</span>
                </span>
              </li>
            ))}
            {lista.map((e) => {
              const meta = colorDe(e)
              return (
                <li
                  key={e.id}
                  className="border-b border-border last:border-b-0"
                  style={{ order: ordenDe(e) }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenEvento(e)}
                    className="flex w-full items-start gap-2.5 rounded-md px-1.5 py-2 text-left transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fyo"
                  >
                    <span
                      className="mt-1.5 size-2 shrink-0 rounded-full"
                      style={{ background: meta.main }}
                      aria-hidden="true"
                    />
                    <span className="min-w-11 text-sm font-semibold text-foreground">{fechaCorta(e)}</span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-sm leading-snug text-foreground">{e.nombre}</span>
                      <span className="text-xs text-muted-foreground">
                        {meta.label} · {estadoMeta(e.estado).label}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </aside>
    </div>
  )
}
