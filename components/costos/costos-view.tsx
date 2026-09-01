"use client"

import { useMemo } from "react"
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
import { DollarSign } from "lucide-react"
import type { Evento } from "@/lib/eventos-data"
import { deriveMetricas, deriveCostoEventos } from "@/lib/eventos-data"
import { formatARS, formatARSCompact } from "@/lib/format"

// Un color por ejercicio.
const COLOR_EJERCICIO: Record<string, string> = {
  "24-25": "#97999B",
  "25-26": "#008EAA",
  "26-27": "#004A54",
}

export function CostosView({ eventos }: { eventos: Evento[] }) {
  const metricas = useMemo(() => deriveMetricas(eventos), [eventos])
  const detalle = useMemo(() => deriveCostoEventos(eventos), [eventos])

  const chartData = useMemo(
    () =>
      metricas.inversionPorEjercicio.map((t) => ({
        ejercicio: t.ejercicio,
        total: t.total,
      })),
    [metricas],
  )

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-heading text-2xl font-semibold text-foreground">
          Comparativa de costos
        </h1>
        <p className="mt-1 text-sm text-fyo-gray">
          Inversión total por ejercicio — 24-25, 25-26 y 26-27
        </p>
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
              <CartesianGrid strokeDasharray="3 3" stroke="#E0F4F8" vertical={false} />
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
                  border: "1px solid #E0F4F8",
                  fontSize: 12,
                }}
                cursor={{ fill: "rgba(0,142,170,0.06)" }}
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

      {/* Detalle: eventos con costo y su ejercicio */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Detalle de eventos con costo
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-fyo-gray">
                <th className="px-5 py-3 font-medium">Evento</th>
                <th className="px-5 py-3 font-medium">Ejercicio</th>
                <th className="px-5 py-3 text-right font-medium">Inversión</th>
              </tr>
            </thead>
            <tbody>
              {detalle.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-5 py-8 text-center text-sm text-fyo-gray"
                  >
                    Todavía no hay eventos con costos cargados.
                  </td>
                </tr>
              ) : (
                detalle.map((d) => (
                  <tr
                    key={d.id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="px-5 py-3 font-medium text-foreground">
                      {d.nombre}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: `${COLOR_EJERCICIO[d.ejercicioCostos] ?? "#97999B"}1A`,
                          color: COLOR_EJERCICIO[d.ejercicioCostos] ?? "#97999B",
                        }}
                      >
                        {d.ejercicioCostos}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-foreground">
                      {formatARS(d.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-fyo-light/40 font-semibold">
                <td className="px-5 py-3 text-foreground" colSpan={2}>
                  Total general
                </td>
                <td className="px-5 py-3 text-right tabular-nums text-foreground">
                  {formatARS(
                    metricas.inversionPorEjercicio.reduce(
                      (a, t) => a + t.total,
                      0,
                    ),
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
