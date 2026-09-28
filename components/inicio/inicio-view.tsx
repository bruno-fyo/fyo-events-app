"use client"

import { useMemo, useState } from "react"
import { LifeBuoy, Mail } from "lucide-react"
import type { Evento } from "@/lib/eventos-data"
import { deriveInicioStats, diaDeEvento } from "@/lib/eventos-data"
import {
  catMeta,
  estadoMeta,
  mesesDeEjercicio,
  EJERCICIOS,
  ESTADO_CODES,
} from "@/lib/constants"

function mesLabel(mes: string): string {
  if (!mes) return "Fecha a confirmar"
  const d = new Date(mes + "-01T00:00:00")
  const s = d.toLocaleDateString("es-AR", { month: "long", year: "numeric" })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Ejercicio agropecuario (Oct→Sep) que contiene la fecha actual.
function ejercicioActual(): string {
  const now = new Date()
  const y = now.getFullYear()
  const startY = now.getMonth() + 1 >= 10 ? y : y - 1
  return `${String(startY).slice(2)}-${String(startY + 1).slice(2)}`
}

// Mes en curso "YYYY-MM".
function mesActual(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

function EstadoBadge({ code }: { code: string }) {
  const m = estadoMeta(code)
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
      <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
      {m.label}
    </span>
  )
}

function AyudaCard() {
  return (
    <section
      aria-labelledby="ayuda-titulo"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-fyo/10 text-fyo">
          <LifeBuoy className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="ayuda-titulo" className="text-base font-semibold text-foreground">
            ¿Necesitás ayuda?
          </h2>
          <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">
            ¿Tenés alguna duda o necesitás información de un evento que no
            encontrás? Escribinos y te ayudamos.
          </p>
        </div>
      </div>
      <a
        href="mailto:marketing@fyo.com"
        className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-fyo px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-fyo-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fyo focus-visible:ring-offset-2 sm:self-auto"
      >
        <Mail className="size-4" aria-hidden="true" />
        marketing@fyo.com
      </a>
    </section>
  )
}

export function InicioView({
  eventos,
  showBanner,
  titulo,
  nombreUsuario,
  onOpenEvento,
}: {
  eventos: Evento[]
  showBanner: boolean
  titulo: string
  nombreUsuario: string
  onOpenEvento: (e: Evento) => void
}) {
  const primerNombre = nombreUsuario.split(/\s+/).filter(Boolean)[0] ?? ""
  // En la pantalla de Inicio arrancamos en el ejercicio y el mes en curso;
  // en las vistas por categoría mostramos todo para no ocultar eventos.
  const ejInicial = EJERCICIOS.includes(ejercicioActual() as never)
    ? ejercicioActual()
    : "25-26"
  const [ejercicio, setEjercicio] = useState<string>(
    showBanner ? ejInicial : "25-26",
  )
  const [mes, setMes] = useState<string>(() => {
    if (!showBanner) return "all"
    const m = mesActual()
    return mesesDeEjercicio(ejInicial).some((op) => op.value === m) ? m : "all"
  })
  const [estado, setEstado] = useState<string>("all")

  const meses = useMemo(() => mesesDeEjercicio(ejercicio), [ejercicio])

  const delEjercicio = useMemo(
    () => eventos.filter((e) => e.ejercicio === ejercicio),
    [eventos, ejercicio],
  )
  const stats = useMemo(() => deriveInicioStats(delEjercicio), [delEjercicio])

  const filtrados = useMemo(
    () =>
      delEjercicio.filter(
        (e) =>
          // En el Inicio ocultamos los "No participamos": si no vamos, no es relevante.
          !(showBanner && e.estado === "no") &&
          (mes === "all" || e.mes === mes) &&
          (estado === "all" || e.estado === estado),
      ),
    [delEjercicio, mes, estado, showBanner],
  )

  // En el Inicio no ofrecemos filtrar por "No participamos" (nunca se muestran).
  const estadoOpciones = showBanner
    ? ESTADO_CODES.filter((c) => c !== "no")
    : ESTADO_CODES

  // Agrupar por mes (ordenado; sin mes va al final)
  const grupos = useMemo(() => {
    const map = new Map<string, Evento[]>()
    for (const e of filtrados) {
      const key = e.mes || ""
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(e)
    }
    return [...map.entries()].sort(([a], [b]) => {
      if (a === "") return 1
      if (b === "") return -1
      return a.localeCompare(b)
    })
  }, [filtrados])

  return (
    <div className="flex flex-col gap-6">
      {showBanner && (
        <section className="relative overflow-hidden rounded-2xl">
          <img
            src="/images/banner-campo.png"
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(0,74,84,0.94) 0%, rgba(0,104,128,0.85) 45%, rgba(0,142,170,0.55) 100%)",
            }}
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-6 p-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-md">
              <p className="text-sm font-medium text-white/80">
                Sitio de Eventos
              </p>
              <h1 className="mt-1 text-pretty text-3xl font-bold text-white">
                {primerNombre ? `Hola, ${primerNombre}` : "Hola"}
              </h1>
            </div>
            <div className="flex gap-3">
              {[
                { label: "Planificados", value: stats.planificados },
                { label: "Realizados", value: stats.realizados },
                { label: "Próximos", value: stats.proximos },
              ].map((s) => (
                <div
                  key={s.label}
                  className="min-w-24 rounded-xl bg-white/15 px-4 py-3 text-center backdrop-blur-sm"
                >
                  <p className="text-3xl font-extrabold text-white">
                    {s.value}
                  </p>
                  <p className="text-xs font-medium text-white/80">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Header de sección */}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-2xl font-bold text-foreground">{titulo}</h2>
        <p className="text-sm text-muted-foreground">
          Hacé clic en un evento para ver el detalle completo
        </p>
      </div>

      {/* Filtros (desplegables para no recargar la vista) */}
      <div className="flex flex-wrap items-end gap-3">
        <FiltroSelect
          label="Ejercicio"
          value={ejercicio}
          onChange={(v) => {
            setEjercicio(v)
            setMes("all")
          }}
        >
          {EJERCICIOS.map((ej) => (
            <option key={ej} value={ej}>
              {ej}
            </option>
          ))}
        </FiltroSelect>

        <FiltroSelect label="Mes" value={mes} onChange={setMes}>
          <option value="all">Todos</option>
          {meses.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </FiltroSelect>

        <FiltroSelect label="Estado" value={estado} onChange={setEstado}>
          <option value="all">Todos</option>
          {estadoOpciones.map((c) => (
            <option key={c} value={c}>
              {estadoMeta(c).label}
            </option>
          ))}
        </FiltroSelect>
      </div>

      {/* Calendario */}
      {grupos.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          No hay eventos que coincidan con los filtros seleccionados.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          <p className="text-xs italic text-muted-foreground">
            Fecha sujeta a modificaciones
          </p>
          {grupos.map(([key, items]) => (
            <div key={key || "sin-fecha"}>
              <h3 className="mb-2.5 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {mesLabel(key)}
              </h3>
              <div className="flex flex-col gap-2">
                {items.map((e) => {
                  const meta = catMeta(e.primaryCat)
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => onOpenEvento(e)}
                      className="group flex items-stretch gap-3 overflow-hidden rounded-lg text-left text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md"
                      style={{
                        background: `linear-gradient(90deg, ${meta.dark} 0%, ${meta.main} 100%)`,
                      }}
                    >
                      <span className="flex min-w-14 items-center justify-center px-2 text-center text-2xl font-extrabold leading-none">
                        {diaDeEvento(e)}
                      </span>
                      <span
                        className="my-2 w-px bg-white/30"
                        aria-hidden="true"
                      />
                      <span className="flex flex-1 flex-wrap items-center justify-between gap-2 py-3 pr-4">
                        <span className="flex flex-col">
                          <span className="text-sm font-semibold">
                            {e.nombre}
                          </span>
                          <span className="text-xs text-white/80">
                            {e.fecha}
                            {e.ubicacion ? ` · ${e.ubicacion}` : ""}
                          </span>
                        </span>
                        <EstadoBadge code={e.estado} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {showBanner && <AyudaCard />}
    </div>
  )
}

function FiltroSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  children: React.ReactNode
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 min-w-36 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus:border-fyo focus:ring-2 focus:ring-fyo/20 [&>option]:bg-popover [&>option]:text-popover-foreground"
      >
        {children}
      </select>
    </label>
  )
}
