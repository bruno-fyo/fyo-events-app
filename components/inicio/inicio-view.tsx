"use client"

import { useMemo, useState } from "react"
import type { Evento } from "@/lib/eventos-data"
import { deriveInicioStats, diaDeEvento } from "@/lib/eventos-data"
import {
  catMeta,
  estadoMeta,
  mesesDeEjercicio,
  EJERCICIOS,
  ESTADO_CODES,
  BRAND,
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

export function InicioView({
  eventos,
  showBanner,
  titulo,
  onOpenEvento,
}: {
  eventos: Evento[]
  showBanner: boolean
  titulo: string
  onOpenEvento: (e: Evento) => void
}) {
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
          (mes === "all" || e.mes === mes) &&
          (estado === "all" || e.estado === estado),
      ),
    [delEjercicio, mes, estado],
  )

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
              <span className="inline-flex items-center rounded-lg bg-white px-3 py-2">
                <img
                  src="/images/logo-fyo.png"
                  alt="fyo"
                  className="h-7 w-auto"
                />
              </span>
              <p className="mt-3 text-sm font-medium text-white/80">
                Centro de Recursos · Eventos
              </p>
              <h1 className="mt-1 text-pretty text-3xl font-bold text-white">
                Bienvenido, Marketing fyo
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

      {/* Filtros encadenados */}
      <div className="flex flex-col gap-3">
        <FilterRow label="Ejercicio">
          {EJERCICIOS.map((ej) => (
            <Chip
              key={ej}
              active={ejercicio === ej}
              onClick={() => {
                setEjercicio(ej)
                setMes("all")
              }}
            >
              {ej}
            </Chip>
          ))}
        </FilterRow>

        <FilterRow label="Mes">
          <Chip active={mes === "all"} onClick={() => setMes("all")}>
            Todos
          </Chip>
          {meses.map((m) => (
            <Chip
              key={m.value}
              active={mes === m.value}
              onClick={() => setMes(m.value)}
            >
              {m.label}
            </Chip>
          ))}
        </FilterRow>

        <FilterRow label="Estado">
          <Chip active={estado === "all"} onClick={() => setEstado("all")}>
            Todos
          </Chip>
          {ESTADO_CODES.map((c) => (
            <Chip
              key={c}
              active={estado === c}
              onClick={() => setEstado(c)}
            >
              {estadoMeta(c).label}
            </Chip>
          ))}
        </FilterRow>
      </div>

      {/* Calendario */}
      {grupos.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          No hay eventos que coincidan con los filtros seleccionados.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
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
                      <span className="flex min-w-14 items-center justify-center py-3 text-2xl font-extrabold">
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
    </div>
  )
}

function FilterRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-20 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
        active
          ? "text-white"
          : "border border-border bg-card text-muted-foreground hover:bg-muted"
      }`}
      style={active ? { backgroundColor: BRAND.main } : undefined}
    >
      {children}
    </button>
  )
}
