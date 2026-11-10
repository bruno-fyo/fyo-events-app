"use client"

import { useState } from "react"
import useSWR from "swr"
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { RefreshCw, ExternalLink, Users } from "lucide-react"
import { cargarEncuentros } from "@/app/actions/encuentros"
import { ENCUENTROS_DEMO } from "@/lib/powerbi/encuentros-demo"

const COLORES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--fyo-dark)"]

const formatTn = (n: number) => `${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(n)} tn`
const pct = (parte: number, total: number) =>
  total > 0 ? `${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format((parte / total) * 100)}%` : "—"
const hora = (iso: string) =>
  new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))

export function EncuentrosClientes({ idEvento, powerBiLink }: { idEvento: number; powerBiLink?: string }) {
  const [actualizando, setActualizando] = useState(false)
  const { data, isLoading, mutate } = useSWR(["encuentros", idEvento], () => cargarEncuentros(idEvento), {
    revalidateOnFocus: false,
  })

  async function actualizar() {
    setActualizando(true)
    try {
      await mutate(cargarEncuentros(idEvento, true), { revalidate: false })
    } finally {
      setActualizando(false)
    }
  }

  const encabezado = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted-foreground">
        {data?.estado === "ok"
          ? `Datos del tablero de Power BI · actualizado ${hora(data.data.actualizadoAt)}`
          : "Datos del tablero de Power BI"}
      </p>
      <div className="flex items-center gap-2">
        {powerBiLink && (
          <a
            href={powerBiLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-fyo-dark hover:bg-fyo-light"
          >
            <ExternalLink className="size-3.5" />
            Abrir tablero
          </a>
        )}
        <button
          type="button"
          onClick={actualizar}
          disabled={actualizando || isLoading || data?.estado === "sin-config"}
          className="inline-flex items-center gap-1.5 rounded-lg bg-fyo px-3 py-1.5 text-xs font-semibold text-white hover:bg-fyo-dark disabled:opacity-50"
        >
          <RefreshCw className={`size-3.5 ${actualizando ? "animate-spin" : ""}`} />
          {actualizando ? "Actualizando…" : "Actualizar"}
        </button>
      </div>
    </div>
  )

  if (isLoading || !data) {
    return (
      <div className="flex flex-col gap-4">
        {encabezado}
        <div className="flex flex-col gap-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    )
  }

  if (data.estado === "error") {
    return (
      <div className="flex flex-col gap-4">
        {encabezado}
        <div className="rounded-lg border border-border p-4 text-sm leading-relaxed text-muted-foreground">
          {data.mensaje}
        </div>
      </div>
    )
  }

  const esEjemplo = data.estado === "sin-config"
  const { encuentros, porCategoria, cartera } = esEjemplo ? ENCUENTROS_DEMO : data.data

  if (encuentros.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {encabezado}
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-8 text-center">
          <Users className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Todavía no hay encuentros cargados en el tablero para este evento.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {encabezado}

      {esEjemplo && (
        <div role="note" className="rounded-lg border border-dashed border-fyo bg-fyo-light p-3 text-xs leading-relaxed text-fyo-dark">
          <span className="font-semibold">Vista de ejemplo con datos ficticios.</span>{" "}
          Falta configurar la conexión con Power BI (app de Entra ID y el ID del tablero). Cuando esté lista, acá se van a ver los encuentros reales del evento.
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground">Grupos por categoría</h3>
          <div className="flex items-center gap-4">
            <div className="size-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={porCategoria} dataKey="grupos" nameKey="categoria" innerRadius="55%" outerRadius="100%" strokeWidth={2}>
                    {porCategoria.map((c, i) => (
                      <Cell key={c.categoria} fill={COLORES[i % COLORES.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} grupos`, ""]} separator="" />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="flex flex-1 flex-col gap-1.5">
              {porCategoria.map((c, i) => (
                <li key={c.categoria} className="flex items-center gap-2 text-xs">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: COLORES[i % COLORES.length] }} />
                  <span className="flex-1 text-foreground">{c.categoria}</span>
                  <span className="font-semibold tabular-nums text-foreground">{c.grupos}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground">Representación en la cartera</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {`Los ${cartera.grupos} grupos con los que nos encontramos, sobre el total de la línea ${cartera.linea} del ejercicio actual.`}
          </p>
          <Barra label="Toneladas presupuestadas" parte={cartera.presupuestoGrupos} total={cartera.presupuestoTotal} />
          <Barra label="Toneladas reales" parte={cartera.realGrupos} total={cartera.realTotal} />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground">
          {`Grupos con los que nos encontramos (${encuentros.length})`}
        </h3>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Grupo económico</th>
                <th className="px-3 py-2 font-medium">Categoría</th>
                <th className="px-3 py-2 font-medium">Nombre y apellido</th>
                <th className="px-3 py-2 font-medium">Puesto</th>
              </tr>
            </thead>
            <tbody>
              {encuentros.map((e, i) => (
                <tr key={`${e.grupo}-${e.nombre}-${i}`} className="border-t border-border">
                  <td className="px-3 py-2 font-medium text-foreground">{e.grupo}</td>
                  <td className="px-3 py-2 text-muted-foreground">{e.categoria}</td>
                  <td className="px-3 py-2 text-foreground">{e.nombre || "—"}</td>
                  <td className="px-3 py-2 text-muted-foreground">{e.puesto || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function Barra({ label, parte, total }: { label: string; parte: number; total: number }) {
  const ancho = total > 0 ? Math.min(100, (parte / total) * 100) : 0
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-lg font-bold tabular-nums text-fyo-dark">{pct(parte, total)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-fyo" style={{ width: `${ancho}%` }} />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground">{`${formatTn(parte)} de ${formatTn(total)}`}</span>
    </div>
  )
}
