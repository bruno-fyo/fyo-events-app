"use client"

import { useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { ChevronRight, Search } from "lucide-react"
import type { Evento } from "@/lib/eventos-data"
import { deriveMetricas, deriveCostoEventos } from "@/lib/eventos-data"
import { EJERCICIOS, CATEGORIAS, empresasDeEvento } from "@/lib/constants"
import { formatARS, formatARSCompact } from "@/lib/format"

// Un color por ejercicio, según la marca del usuario.
const COLORES_POR_MARCA: Record<"fyo" | "amauta", Record<string, string>> = {
  fyo: { "24-25": "#97999B", "25-26": "#008EAA", "26-27": "#004A54" },
  amauta: { "24-25": "#A0785F", "25-26": "#623B2A", "26-27": "#1D1B16" },
}

// Un evento compartido cuenta tanto en su categoría principal como en "Amauta".
function catsDeEvento(e: Evento): Set<string> {
  const set = new Set([e.primaryCat, ...e.cats].filter(Boolean))
  if (empresasDeEvento(e).includes("amauta")) set.add("amauta")
  return set
}

type Orden = "inv-desc" | "inv-asc" | "nombre"

const selectCls =
  "h-9 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-fyo"

export function CostosView({
  eventos,
  marca = "fyo",
}: {
  eventos: Evento[]
  marca?: "fyo" | "amauta"
}) {
  const COLOR_EJERCICIO = COLORES_POR_MARCA[marca]
  const gridColor = marca === "amauta" ? "#F3ECE7" : "#E0F4F8"
  // Comparativa según categoría: toda la estructura (KPIs, gráfico y detalle)
  // se recalcula para la categoría elegida.
  const [catFiltro, setCatFiltro] = useState<string>("todos")

  // Categorías que tienen al menos un evento con costo (para el desplegable).
  const catsConCosto = useMemo(() => {
    const set = new Set<string>()
    for (const e of eventos) {
      if (e.costoTotal > 0) for (const c of catsDeEvento(e)) set.add(c)
    }
    return Object.keys(CATEGORIAS).filter((k) => set.has(k))
  }, [eventos])

  const eventosFiltrados = useMemo(
    () =>
      catFiltro === "todos"
        ? eventos
        : eventos.filter((e) => catsDeEvento(e).has(catFiltro)),
    [eventos, catFiltro],
  )

  const metricas = useMemo(() => deriveMetricas(eventosFiltrados), [eventosFiltrados])
  const detalle = useMemo(() => deriveCostoEventos(eventosFiltrados), [eventosFiltrados])

  // Filtros del detalle.
  const [query, setQuery] = useState("")
  const [ejFiltro, setEjFiltro] = useState<string>("todos")
  const [orden, setOrden] = useState<Orden>("inv-desc")

  const chartData = useMemo(
    () =>
      metricas.inversionPorEjercicio.map((t) => ({
        ejercicio: t.ejercicio,
        total: t.total,
      })),
    [metricas],
  )

  // Detalle filtrado + ordenado.
  const detalleFiltrado = useMemo(() => {
    const q = query.trim().toLowerCase()
    let rows = detalle
    if (q) rows = rows.filter((r) => r.nombre.toLowerCase().includes(q))
    if (ejFiltro !== "todos") rows = rows.filter((r) => r.ejercicioCostos === ejFiltro)
    return [...rows].sort((a, b) => {
      if (orden === "nombre") return a.nombre.localeCompare(b.nombre)
      if (orden === "inv-asc") return a.total - b.total
      return b.total - a.total
    })
  }, [detalle, query, ejFiltro, orden])

  // Agrupado por ejercicio para que no se mezclen en un único listado.
  const grupos = useMemo(
    () =>
      EJERCICIOS.filter((ej) => ejFiltro === "todos" || ejFiltro === ej)
        .map((ej) => {
          const rows = detalleFiltrado.filter((r) => r.ejercicioCostos === ej)
          return {
            ejercicio: ej,
            rows,
            subtotal: rows.reduce((a, r) => a + r.total, 0),
          }
        })
        .filter((g) => g.rows.length > 0),
    [detalleFiltrado, ejFiltro],
  )

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <h1 className="font-heading text-2xl font-semibold text-foreground">
          Comparativa de costos
        </h1>
        <div className="flex items-center gap-2">
          <label htmlFor="cat-filtro" className="text-sm text-fyo-gray">
            Categoría:
          </label>
          <select
            id="cat-filtro"
            value={catFiltro}
            onChange={(e) => setCatFiltro(e.target.value)}
            aria-label="Filtrar comparativa por categoría"
            className={selectCls}
          >
            <option value="todos">Todas las categorías</option>
            {catsConCosto.map((k) => (
              <option key={k} value={k}>
                {CATEGORIAS[k].label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* KPIs: un total por ejercicio */}
      <div className="grid gap-4 sm:grid-cols-3">
        {metricas.inversionPorEjercicio.map((t) => (
          <div
            key={t.ejercicio}
            className="rounded-xl border border-border bg-card p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-fyo-gray">{`Ejercicio ${t.ejercicio}`}</span>
              <span
                className="size-3 rounded-sm"
                style={{ backgroundColor: COLOR_EJERCICIO[t.ejercicio] }}
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 font-heading text-2xl font-semibold text-foreground">
              {formatARSCompact(t.total)}
            </p>
            <p className="mt-1 text-xs text-fyo-gray">
              {t.eventos === 1
                ? "1 evento con costo"
                : `${t.eventos} eventos con costo`}
            </p>
          </div>
        ))}
      </div>

      {/* Gráfico de inversión por ejercicio */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 font-heading text-base font-semibold text-foreground">
          Inversión por ejercicio
        </h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="ejercicio"
                tick={{ fontSize: 12, fill: "#97999B" }}
                tickFormatter={(v) => `Ej. ${v}`}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#97999B" }}
                tickFormatter={(v) => formatARSCompact(Number(v))}
                width={70}
              />
              <Tooltip
                formatter={(value) => formatARS(Number(value))}
                labelFormatter={(l) => `Ejercicio ${l}`}
                contentStyle={{
                  borderRadius: 8,
                  border: `1px solid ${gridColor}`,
                  fontSize: 12,
                }}
                cursor={{ fill: marca === "amauta" ? "rgba(98,59,42,0.06)" : "rgba(0,142,170,0.06)" }}
              />
              <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={96}>
                {chartData.map((d) => (
                  <Cell key={d.ejercicio} fill={COLOR_EJERCICIO[d.ejercicio]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detalle: eventos con costo, agrupados por ejercicio */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Detalle de eventos con costo
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-fyo-gray"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar evento…"
                aria-label="Buscar evento"
                className={`${selectCls} w-48 pl-8`}
              />
            </div>
            <select
              value={ejFiltro}
              onChange={(e) => setEjFiltro(e.target.value)}
              aria-label="Filtrar por ejercicio"
              className={selectCls}
            >
              <option value="todos">Todos los ejercicios</option>
              {EJERCICIOS.map((ej) => (
                <option key={ej} value={ej}>
                  {`Ejercicio ${ej}`}
                </option>
              ))}
            </select>
            <select
              value={orden}
              onChange={(e) => setOrden(e.target.value as Orden)}
              aria-label="Ordenar por"
              className={selectCls}
            >
              <option value="inv-desc">Mayor inversión</option>
              <option value="inv-asc">Menor inversión</option>
              <option value="nombre">Nombre (A-Z)</option>
            </select>
          </div>
        </div>

        {grupos.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-5 py-8 text-center text-sm text-fyo-gray">
            No hay eventos que coincidan con los filtros.
          </div>
        ) : (
          grupos.map((g) => (
            <details
              key={g.ejercicio}
              className="group overflow-hidden rounded-xl border border-border bg-card"
            >
              <summary
                className="flex cursor-pointer list-none items-center justify-between px-5 py-3 hover:bg-muted/50 group-open:border-b group-open:border-border [&::-webkit-details-marker]:hidden"
                style={{ borderLeft: `4px solid ${COLOR_EJERCICIO[g.ejercicio] ?? "#97999B"}` }}
              >
                <div className="flex items-center gap-2">
                  <ChevronRight
                    className="size-4 text-fyo-gray transition-transform group-open:rotate-90"
                    aria-hidden="true"
                  />
                  <span
                    className="size-3 rounded-sm"
                    style={{ backgroundColor: COLOR_EJERCICIO[g.ejercicio] }}
                    aria-hidden="true"
                  />
                  <h3 className="font-heading text-sm font-semibold text-foreground">
                    {`Ejercicio ${g.ejercicio}`}
                  </h3>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-fyo-gray">
                    {g.rows.length}
                  </span>
                </div>
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  {formatARS(g.subtotal)}
                </span>
              </summary>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-fyo-gray">
                      <th className="px-5 py-3 font-medium">Evento</th>
                      <th className="px-5 py-3 text-right font-medium">Inversión directa</th>
                      <th className="px-5 py-3 text-right font-medium">Inversión indirecta</th>
                      <th className="px-5 py-3 text-right font-medium">Inversión total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map((d) => (
                      <tr
                        key={d.id}
                        className="border-b border-border/60 last:border-0"
                      >
                        <td className="px-5 py-3 font-medium text-foreground">
                          {d.nombre}
                        </td>
                        <td className="px-5 py-3 text-right tabular-nums text-fyo-gray">
                          {formatARS(d.directo)}
                        </td>
                        <td className="px-5 py-3 text-right tabular-nums text-fyo-gray">
                          {d.indirecto > 0 ? formatARS(d.indirecto) : "-"}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold tabular-nums text-foreground">
                          {formatARS(d.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))
        )}
      </div>
    </div>
  )
}
