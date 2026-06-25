"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ComparativoCosto } from "@/lib/eventos-data"
import { formatARS, formatPct } from "@/lib/format"

const COLOR_2324 = "#97999B"
const COLOR_2425 = "#008EAA"

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-card p-3 text-sm shadow-md">
      <p className="mb-1.5 font-medium text-foreground">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-fyo-gray">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: p.color }}
            aria-hidden="true"
          />
          <span>{p.name}:</span>
          <span className="font-medium text-foreground">{formatARS(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function CostosTab({
  comparativoCostos,
}: {
  comparativoCostos: ComparativoCosto[]
}) {
  const chartData = comparativoCostos.map((c) => ({
    categoria: c.categoria,
    "23-24": c.temporada2324,
    "24-25": c.temporada2425,
  }))

  const totales = comparativoCostos.reduce(
    (acc, c) => {
      acc.t2324 += c.temporada2324
      acc.t2425 += c.temporada2425
      return acc
    },
    { t2324: 0, t2425: 0 },
  )
  const variacionTotal =
    totales.t2324 > 0
      ? ((totales.t2425 - totales.t2324) / totales.t2324) * 100
      : 0

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Comparativo de costos por categoría — temporada 23-24 vs 24-25
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis
                  dataKey="categoria"
                  tick={{ fontSize: 11, fill: "#97999B" }}
                  tickLine={false}
                  axisLine={{ stroke: "#e5e7eb" }}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#97999B" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => formatARS(v, true)}
                  width={70}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(0,142,170,0.06)" }} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Bar dataKey="23-24" fill={COLOR_2324} radius={[4, 4, 0, 0]} maxBarSize={48} />
                <Bar dataKey="24-25" fill={COLOR_2425} radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Detalle por categoría
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Categoría</TableHead>
                <TableHead className="text-right">23-24</TableHead>
                <TableHead className="text-right">24-25</TableHead>
                <TableHead className="text-right">Variación</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {comparativoCostos.map((c) => {
                const variacion =
                  c.temporada2324 > 0
                    ? ((c.temporada2425 - c.temporada2324) / c.temporada2324) * 100
                    : 0
                const positivo = variacion >= 0
                return (
                  <TableRow key={c.categoria}>
                    <TableCell className="font-medium">{c.categoria}</TableCell>
                    <TableCell className="text-right tabular-nums text-fyo-gray">
                      {formatARS(c.temporada2324)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatARS(c.temporada2425)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium tabular-nums ${
                        positivo ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {formatPct(variacion)}
                    </TableCell>
                  </TableRow>
                )
              })}
              <TableRow className="border-t-2 border-border bg-muted/40">
                <TableCell className="font-semibold">Total</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {formatARS(totales.t2324)}
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {formatARS(totales.t2425)}
                </TableCell>
                <TableCell
                  className={`text-right font-semibold tabular-nums ${
                    variacionTotal >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {formatPct(variacionTotal)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
