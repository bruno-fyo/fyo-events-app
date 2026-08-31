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
import { TrendingUp, TrendingDown, DollarSign, Wallet } from "lucide-react"
import type { Evento } from "@/lib/eventos-data"
import { deriveComparativo, deriveMetricas } from "@/lib/eventos-data"
import { formatARS, formatARSCompact, formatPct } from "@/lib/format"

const COLOR_2324 = "#97999B"
const COLOR_2425 = "#008EAA"

export function CostosView({ eventos }: { eventos: Evento[] }) {
  const comparativo = useMemo(() => deriveComparativo(eventos), [eventos])
  const metricas = useMemo(() => deriveMetricas(eventos), [eventos])

  const chartData = useMemo(
    () =>
      comparativo.map((c) => ({
        categoria: c.categoria,
        "23-24": c.temporada2324,
        "24-25": c.temporada2425,
      })),
    [comparativo],
  )

  const kpis = [
    {
      label: "Inversión 24-25",
      value: formatARSCompact(metricas.inversionTotal),
      icon: DollarSign,
    },
    {
      label: "Inversión 23-24",
      value: formatARSCompact(metricas.totalCosto2324),
      icon: Wallet,
    },
    {
      label: "Variación total",
      value: formatPct(metricas.variacionPct),
      icon: metricas.variacionPct >= 0 ? TrendingUp : TrendingDown,
      positive: metricas.variacionPct >= 0,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-heading text-2xl font-semibold text-foreground">
          Comparativa de costos
        </h1>
        <p className="mt-1 text-sm text-fyo-gray">
          Inversión por categoría de acción — temporada 23-24 vs 24-25
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <div
              key={k.label}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-fyo-gray">{k.label}</span>
                <Icon
                  className={`size-4 ${
                    k.positive === undefined
                      ? "text-fyo"
                      : k.positive
                        ? "text-emerald-600"
                        : "text-rose-600"
                  }`}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2 font-heading text-2xl font-semibold text-foreground">
                {k.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-4">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Inversión por categoría
          </h2>
          <div className="flex items-center gap-4 text-xs text-fyo-gray">
            <span className="flex items-center gap-1.5">
              <span
                className="size-3 rounded-sm"
                style={{ backgroundColor: COLOR_2324 }}
              />
              23-24
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="size-3 rounded-sm"
                style={{ backgroundColor: COLOR_2425 }}
              />
              24-25
            </span>
          </div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E0F4F8" vertical={false} />
              <XAxis
                dataKey="categoria"
                tick={{ fontSize: 11, fill: "#97999B" }}
                interval={0}
                angle={-25}
                textAnchor="end"
                height={70}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#97999B" }}
                tickFormatter={(v) => formatARSCompact(Number(v))}
                width={70}
              />
              <Tooltip
                formatter={(value) => formatARS(Number(value))}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #E0F4F8",
                  fontSize: 12,
                }}
                cursor={{ fill: "rgba(0,142,170,0.06)" }}
              />
              <Bar dataKey="23-24" radius={[4, 4, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={COLOR_2324} />
                ))}
              </Bar>
              <Bar dataKey="24-25" radius={[4, 4, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={COLOR_2425} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Detalle por categoría
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-fyo-gray">
                <th className="px-5 py-3 font-medium">Categoría</th>
                <th className="px-5 py-3 text-right font-medium">23-24</th>
                <th className="px-5 py-3 text-right font-medium">24-25</th>
                <th className="px-5 py-3 text-right font-medium">Variación</th>
              </tr>
            </thead>
            <tbody>
              {comparativo.map((c) => {
                const variacion =
                  c.temporada2324 > 0
                    ? ((c.temporada2425 - c.temporada2324) / c.temporada2324) * 100
                    : c.temporada2425 > 0
                      ? 100
                      : 0
                const isNew = c.temporada2324 === 0 && c.temporada2425 > 0
                return (
                  <tr
                    key={c.categoria}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="px-5 py-3 font-medium text-foreground">
                      {c.categoria}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-fyo-gray">
                      {formatARS(c.temporada2324)}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-foreground">
                      {formatARS(c.temporada2425)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {isNew ? (
                        <span className="rounded-full bg-fyo-light px-2 py-0.5 text-xs font-medium text-fyo-dark">
                          Nuevo
                        </span>
                      ) : (
                        <span
                          className={`tabular-nums font-medium ${
                            variacion >= 0 ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {formatPct(variacion)}
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="bg-fyo-light/40 font-semibold">
                <td className="px-5 py-3 text-foreground">Total</td>
                <td className="px-5 py-3 text-right tabular-nums text-foreground">
                  {formatARS(metricas.totalCosto2324)}
                </td>
                <td className="px-5 py-3 text-right tabular-nums text-foreground">
                  {formatARS(metricas.inversionTotal)}
                </td>
                <td className="px-5 py-3 text-right tabular-nums text-fyo-dark">
                  {formatPct(metricas.variacionPct)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
