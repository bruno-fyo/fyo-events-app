import { Card, CardContent } from "@/components/ui/card"
import { CalendarDays, DollarSign, CheckCircle2, TrendingUp } from "lucide-react"
import { formatARS, formatPct } from "@/lib/format"
import { eventos, totalTemporada2324 } from "@/lib/eventos-data"

export function MetricsCards() {
  const totalEventos = eventos.length
  const inversionRegistrada = eventos.reduce((acc, e) => acc + e.costoTotal, 0)
  const conCosto = eventos.filter((e) => e.costoTotal > 0).length
  const variacion =
    totalTemporada2324 > 0
      ? ((inversionRegistrada - totalTemporada2324) / totalTemporada2324) * 100
      : 0

  const metrics = [
    {
      label: "Eventos del ejercicio",
      value: String(totalEventos),
      icon: CalendarDays,
      hint: "Total registrados 2025·2026",
    },
    {
      label: "Inversión registrada",
      value: formatARS(inversionRegistrada, true),
      icon: DollarSign,
      hint: "Suma de costos asignados",
    },
    {
      label: "Con costo asignado",
      value: `${conCosto} / ${totalEventos}`,
      icon: CheckCircle2,
      hint: "Eventos con presupuesto cargado",
    },
    {
      label: "vs temporada 23-24",
      value: formatPct(variacion),
      icon: TrendingUp,
      hint: `Base ${formatARS(totalTemporada2324, true)}`,
      positive: variacion >= 0,
    },
  ]

  return (
    <section
      aria-label="Métricas del ejercicio"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {metrics.map((m) => (
        <Card key={m.label} className="border-border/60 shadow-sm">
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-fyo-gray">
                {m.label}
              </span>
              <span className="flex size-9 items-center justify-center rounded-lg bg-fyo-light text-fyo">
                <m.icon className="size-5" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className={
                  m.positive === false
                    ? "text-2xl font-semibold text-rose-600"
                    : "text-2xl font-semibold text-foreground"
                }
              >
                {m.value}
              </span>
            </div>
            <span className="text-xs text-fyo-gray">{m.hint}</span>
          </CardContent>
        </Card>
      ))}
    </section>
  )
}
