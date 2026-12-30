"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import type { Marca } from "@/lib/auth/dominios"
import { cambiarMarcaVista } from "@/app/actions/marca-vista"
import { Search, CheckCircle2, Sun, Moon } from "lucide-react"
import { BRAND } from "@/lib/constants"
import type { UsuarioActual } from "@/lib/auth/current-user"
import { UserMenu } from "@/components/shell/user-menu"

type Tema = "light" | "dark"

function aplicarTema(t: Tema) {
  const el = document.documentElement
  el.classList.remove("light", "dark")
  el.classList.add(t)
}

export function Topbar({
  query,
  onQuery,
  ultimaActualizacion,
  usuario,
  marca,
  puedeCambiarMarca,
}: {
  query: string
  onQuery: (v: string) => void
  ultimaActualizacion: string
  usuario: UsuarioActual
  marca: Marca
  puedeCambiarMarca: boolean
}) {
  const router = useRouter()
  const [cambiando, startCambio] = useTransition()

  function elegirMarca(m: Marca) {
    if (m === marca) return
    startCambio(async () => {
      const res = await cambiarMarcaVista(m)
      if (res.ok) router.refresh()
    })
  }

  // Cada persona elige fondo claro u oscuro; se recuerda en el navegador.
  const [tema, setTema] = useState<Tema>("light")

  useEffect(() => {
    const guardado = localStorage.getItem("tema")
    const inicial: Tema =
      guardado === "dark" || guardado === "light"
        ? guardado
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
    aplicarTema(inicial)
    setTema(inicial)
  }, [])

  function toggleTema() {
    const siguiente: Tema = tema === "dark" ? "light" : "dark"
    setTema(siguiente)
    aplicarTema(siguiente)
    localStorage.setItem("tema", siguiente)
  }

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

      <div className="ml-auto flex items-center gap-3">
        {/* Estado de actualización — igual que en el diseño de referencia */}
        <div
          className="hidden items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground md:flex"
        >
          <CheckCircle2
            className="size-4"
            style={{ color: BRAND.main }}
            aria-hidden="true"
          />
          Actualizado: {ultimaActualizacion}
        </div>

        {puedeCambiarMarca && (
          <div
            role="radiogroup"
            aria-label="Ver el sitio como"
            className="flex items-center rounded-full border border-border bg-muted/50 p-0.5 text-xs font-semibold"
          >
            {(["fyo", "amauta"] as const).map((m) => {
              const activa = marca === m
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={activa}
                  disabled={cambiando}
                  onClick={() => elegirMarca(m)}
                  title={m === "fyo" ? "Ver el sitio como fyo" : "Ver el sitio como Amauta"}
                  className={`rounded-full px-3 py-1 transition-colors disabled:opacity-60 ${
                    activa
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m === "fyo" ? "fyo" : "Amauta"}
                </button>
              )
            })}
          </div>
        )}

        {/* Cambiar fondo claro / oscuro */}
        <button
          type="button"
          onClick={toggleTema}
          className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={
            tema === "dark" ? "Cambiar a fondo claro" : "Cambiar a fondo oscuro"
          }
          title={
            tema === "dark" ? "Cambiar a fondo claro" : "Cambiar a fondo oscuro"
          }
        >
          {tema === "dark" ? (
            <Sun className="size-5" aria-hidden="true" />
          ) : (
            <Moon className="size-5" aria-hidden="true" />
          )}
        </button>

        <UserMenu usuario={usuario} />
      </div>
    </header>
  )
}
