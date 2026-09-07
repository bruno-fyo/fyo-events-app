"use client"

import { useMemo, useState } from "react"
import { Download, CalendarRange } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { Evento } from "@/lib/eventos-data"
import {
  EJERCICIOS,
  mesesDeEjercicio,
  mesNombreLargo,
  catMeta,
  estadoMeta,
} from "@/lib/constants"
import { buildAgendaHtml } from "@/lib/agenda-html"

export function AgendaModal({
  open,
  onOpenChange,
  eventos,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  eventos: Evento[]
}) {
  const [ejercicio, setEjercicio] = useState<string>(EJERCICIOS[0])
  const meses = useMemo(() => mesesDeEjercicio(ejercicio), [ejercicio])
  const [mes, setMes] = useState<string>(meses[0]?.value ?? "")

  const mesActual = meses.find((m) => m.value === mes) ?? meses[0]
  const eventosDelMes = useMemo(
    () =>
      eventos
        .filter((e) => e.mes === mes && e.estado !== "no")
        .sort((a, b) => (a.fechaInicio ?? "").localeCompare(b.fechaInicio ?? "")),
    [eventos, mes],
  )

  function handleEjercicioChange(v: string) {
    setEjercicio(v)
    const nuevosMeses = mesesDeEjercicio(v)
    setMes(nuevosMeses[0]?.value ?? "")
  }

  function handleDownload() {
    const mesNombre = mesNombreLargo(mes)
    const html = buildAgendaHtml(mesNombre, eventosDelMes)
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `agenda-${mesNombre.replace(/\s+/g, "-").toLowerCase()}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle className="flex items-center gap-2 font-heading text-lg">
            <CalendarRange className="size-5 text-fyo" aria-hidden="true" />
            Generar agenda del mes
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 overflow-y-auto p-6">
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-1 flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Ejercicio</span>
              <select
                value={ejercicio}
                onChange={(e) => handleEjercicioChange(e.target.value)}
                className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-fyo"
              >
                {EJERCICIOS.map((ej) => (
                  <option key={ej} value={ej}>
                    Ejercicio {ej}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-1 flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Mes</span>
              <select
                value={mes}
                onChange={(e) => setMes(e.target.value)}
                className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-fyo"
              >
                {meses.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">
                Vista previa — {mesActual?.label}
              </span>
              <span className="text-xs text-fyo-gray">
                {eventosDelMes.length}{" "}
                {eventosDelMes.length === 1 ? "evento" : "eventos"}
              </span>
            </div>

            {eventosDelMes.length === 0 ? (
              <p className="py-6 text-center text-sm text-fyo-gray">
                No hay eventos para este mes.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {eventosDelMes.map((e) => {
                  const cat = catMeta(e.primaryCat)
                  const est = estadoMeta(e.estado)
                  return (
                    <li
                      key={e.id}
                      className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
                    >
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.main }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {e.nombre}
                        </p>
                        <p className="truncate text-xs text-fyo-gray">
                          {e.fecha}
                          {e.ubicacion ? ` · ${e.ubicacion}` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${est.bg} ${est.text}`}
                      >
                        {est.label}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-lg"
            >
              Cerrar
            </Button>
            <Button
              onClick={handleDownload}
              disabled={eventosDelMes.length === 0}
              className="gap-2 rounded-lg bg-fyo text-white hover:bg-fyo-dark"
            >
              <Download className="size-4" aria-hidden="true" />
              Descargar HTML
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
