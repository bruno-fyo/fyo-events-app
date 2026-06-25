"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, CalendarDays, Tag, ExternalLink } from "lucide-react"
import {
  ESTADO_STYLES,
  type EstadoEvento,
  type Evento,
} from "@/lib/eventos-data"
import { formatARS } from "@/lib/format"

type Filtro = "Todos" | EstadoEvento

const FILTROS: Filtro[] = [
  "Todos",
  "Planificado",
  "En proceso",
  "Realizado",
  "No participamos",
]

function EstadoBadge({ estado }: { estado: EstadoEvento }) {
  const s = ESTADO_STYLES[estado]
  return (
    <Badge
      variant="secondary"
      className={`gap-1.5 border-0 ${s.bg} ${s.text} font-medium`}
    >
      <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {estado}
    </Badge>
  )
}

export function EventosTab({ eventos }: { eventos: Evento[] }) {
  const [filtro, setFiltro] = useState<Filtro>("Todos")

  const filtrados =
    filtro === "Todos"
      ? eventos
      : eventos.filter((e) => e.estado === filtro)

  const conteo = (f: Filtro) =>
    f === "Todos" ? eventos.length : eventos.filter((e) => e.estado === f).length

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        {FILTROS.map((f) => {
          const activo = filtro === f
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFiltro(f)}
              aria-pressed={activo}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                activo
                  ? "border-fyo bg-fyo text-white"
                  : "border-border bg-card text-fyo-gray hover:border-fyo/40 hover:text-fyo"
              }`}
            >
              {f}
              <span
                className={`rounded-full px-1.5 text-xs ${
                  activo ? "bg-white/20 text-white" : "bg-muted text-fyo-gray"
                }`}
              >
                {conteo(f)}
              </span>
            </button>
          )
        })}
      </div>

      {filtrados.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-fyo-gray">
          No hay eventos en este estado.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((e) => (
            <Card
              key={e.id}
              className="flex flex-col border-border/60 shadow-sm transition-shadow hover:shadow-md"
            >
              <CardContent className="flex flex-1 flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-balance font-semibold leading-snug text-foreground">
                    {e.nombre}
                  </h3>
                  <EstadoBadge estado={e.estado} />
                </div>

                <dl className="flex flex-col gap-2 text-sm text-fyo-gray">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="size-4 shrink-0 text-fyo" aria-hidden="true" />
                    <dd>{e.fecha}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="size-4 shrink-0 text-fyo" aria-hidden="true" />
                    <dd>{e.ubicacion}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tag className="size-4 shrink-0 text-fyo" aria-hidden="true" />
                    <dd>{e.tipoAccion}</dd>
                  </div>
                </dl>

                <div className="mt-auto flex items-end justify-between border-t border-border/60 pt-4">
                  <div>
                    <p className="text-xs text-fyo-gray">Costo total</p>
                    <p className="font-semibold text-foreground">
                      {e.costoTotal > 0 ? formatARS(e.costoTotal) : "Sin asignar"}
                    </p>
                  </div>
                  {e.web ? (
                    <a
                      href={e.web}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-fyo hover:text-fyo-dark hover:underline"
                    >
                      Web
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-sm text-fyo-gray/60">Sin web</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
