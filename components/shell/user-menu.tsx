"use client"

import { useEffect, useId, useRef, useState } from "react"
import { ChevronDown, LogOut } from "lucide-react"
import { BRAND } from "@/lib/constants"
import type { UsuarioActual } from "@/lib/auth/current-user"

export function UserMenu({ usuario }: { usuario: UsuarioActual }) {
  const [abierto, setAbierto] = useState(false)
  const contenedorRef = useRef<HTMLDivElement>(null)
  const botonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!abierto) return
    function alClickearAfuera(e: MouseEvent) {
      if (!contenedorRef.current?.contains(e.target as Node)) setAbierto(false)
    }
    function alPresionarTecla(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAbierto(false)
        botonRef.current?.focus()
      }
    }
    document.addEventListener("mousedown", alClickearAfuera)
    document.addEventListener("keydown", alPresionarTecla)
    return () => {
      document.removeEventListener("mousedown", alClickearAfuera)
      document.removeEventListener("keydown", alPresionarTecla)
    }
  }, [abierto])

  const subtitulo = usuario.esDesarrollo ? "Modo desarrollo" : "Colaborador"

  return (
    <div ref={contenedorRef} className="relative">
      <button
        ref={botonRef}
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={menuId}
        className="flex items-center gap-2.5 rounded-full py-1 pl-2 pr-1 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fyo"
      >
        <span className="hidden text-right leading-tight sm:block">
          <span className="block text-sm font-semibold text-foreground">
            {usuario.nombre}
          </span>
          <span className="block text-xs text-muted-foreground">
            {subtitulo}
          </span>
        </span>
        <span
          className="flex size-9 items-center justify-center rounded-full text-sm font-semibold text-white"
          style={{ backgroundColor: BRAND.main }}
          aria-hidden="true"
        >
          {usuario.iniciales}
        </span>
        <ChevronDown
          className={`size-4 text-muted-foreground transition-transform ${abierto ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
        <span className="sr-only">Menú de {usuario.nombre}</span>
      </button>

      {abierto && (
        <div
          id={menuId}
          role="menu"
          aria-label="Menú de usuario"
          className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg"
        >
          <div className="px-4 py-3">
            <p className="truncate text-sm font-semibold">{usuario.nombre}</p>
            <p className="truncate text-sm text-muted-foreground">
              {usuario.email}
            </p>
          </div>
          <div className="border-t border-border" />
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              role="menuitem"
              autoFocus
              className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-destructive transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Cerrar sesión
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
