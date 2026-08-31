"use client"

import { Search, Bell, RotateCw } from "lucide-react"
import { BRAND } from "@/lib/constants"

export function Topbar({
  query,
  onQuery,
  ultimaActualizacion,
}: {
  query: string
  onQuery: (v: string) => void
  ultimaActualizacion: string
}) {
  return (
    <header className="flex items-center gap-4 border-b border-border bg-card px-6 py-3">
      {/* Buscador */}
      <div className="relative flex-1 max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Buscar eventos..."
          aria-label="Buscar eventos"
          className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-fyo focus:ring-2 focus:ring-fyo/20"
        />
      </div>

      <div className="hidden items-center gap-1.5 text-xs text-muted-foreground md:flex">
        <RotateCw className="size-3.5" aria-hidden="true" />
        Última actualización: {ultimaActualizacion}
      </div>

      <div className="ml-auto flex items-center gap-3">
        <button
          type="button"
          className="relative rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Notificaciones"
        >
          <Bell className="size-5" aria-hidden="true" />
          <span
            className="absolute right-1.5 top-1.5 size-2 rounded-full ring-2 ring-card"
            style={{ backgroundColor: BRAND.main }}
            aria-hidden="true"
          />
        </button>

        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 items-center justify-center rounded-full text-sm font-semibold text-white"
            style={{ backgroundColor: BRAND.main }}
            aria-hidden="true"
          >
            MK
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-semibold text-foreground">
              Marketing fyo
            </p>
            <p className="text-xs text-muted-foreground">Equipo interno</p>
          </div>
        </div>
      </div>
    </header>
  )
}
