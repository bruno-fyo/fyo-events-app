"use client"

import Link from "next/link"
import {
  NAV,
  catMeta,
  BRAND,
  CATEGORIAS_AMAUTA,
  CATEGORIAS_SOLO_AMAUTA,
  type NavItem,
} from "@/lib/constants"
import { BarChart3, Mail, Home, Settings } from "lucide-react"
import type { Permisos } from "@/lib/auth/permisos"
import type { Marca } from "@/lib/auth/dominios"

export function Sidebar({
  current,
  onSelect,
  permisos,
  marca = "fyo",
  ambasMarcas = false,
}: {
  current: string
  onSelect: (item: NavItem) => void
  permisos: Permisos
  marca?: Marca
  ambasMarcas?: boolean
}) {
  const puedeVer = (item: NavItem) =>
    item.id === "costos"
      ? permisos.verCostos
      : item.id === "agenda" || item.id === "invitacion"
        ? permisos.generarAgenda
        : item.kind === "category" && ambasMarcas
          ? true
          : item.kind === "category" && marca === "amauta"
          ? CATEGORIAS_AMAUTA.has(item.id)
          : !CATEGORIAS_SOLO_AMAUTA.has(item.id)
  const grupos = NAV.map((g) => ({ ...g, items: g.items.filter(puedeVer) })).filter(
    (g) => g.items.length > 0,
  )

  return (
    <aside
      className="flex h-full w-80 shrink-0 flex-col text-white/80"
      style={{ background: BRAND.sidebar }}
    >
      {/* Logo */}
      <div className="flex items-center px-6 py-6">
        {marca === "amauta" ? (
          <img
            src="/images/amauta-logo-blanco.png"
            alt="Amauta — Centro de Recursos"
            className="h-6 w-auto"
          />
        ) : (
          <img
            src="/images/logo-fyo-blanco.png"
            alt="fyo — Centro de Recursos"
            className="h-9 w-auto"
          />
        )}
      </div>

      {/* Navegación */}
      <nav
        className="sidebar-scroll flex-1 overflow-y-auto px-3 pb-4"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: "rgb(255 255 255 / 0.25) transparent",
        }}
      >
        {grupos.map((group) => (
          <div key={group.title || "inicio"} className="mb-5">
            {group.title && (
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                {group.title}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item, idx) => {
                const active = current === item.id
                const meta = item.cat ? catMeta(item.cat) : null
                const isReport = item.kind === "report"
                const nuevaSeccion =
                  item.section && item.section !== group.items[idx - 1]?.section
                return (
                  <li key={item.id}>
                    {nuevaSeccion && (
                      <p
                        className={`px-3 pb-1 text-[12px] font-semibold text-white/60 ${idx > 0 ? "pt-3" : ""}`}
                      >
                        {item.section}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelect(item)}
                      aria-current={active ? "page" : undefined}
                      className={`group flex w-full items-center gap-2.5 rounded-md border-l-2 py-2 pl-2.5 pr-2 text-left text-[13px] font-medium transition-colors ${
                        active
                          ? "bg-white/10 text-white"
                          : "border-transparent text-white/70 hover:bg-white/5 hover:text-white"
                      }`}
                      style={
                        active && meta
                          ? { borderLeftColor: meta.main }
                          : active
                            ? { borderLeftColor: BRAND.main }
                            : undefined
                      }
                    >
                      {item.kind === "home" ? (
                        <Home className="size-4 shrink-0" aria-hidden="true" />
                      ) : isReport ? (
                        item.id === "costos" ? (
                          <BarChart3
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Mail
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                        )
                      ) : (
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: meta?.main }}
                          aria-hidden="true"
                        />
                      )}
                      <span className="text-pretty leading-snug">{item.label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Administración */}
      {permisos.administrar && (
        <div className="border-t border-white/10 p-3">
          <Link
            href="/admin"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:opacity-90"
            style={{ backgroundColor: BRAND.main }}
          >
            <Settings className="size-4 shrink-0" aria-hidden="true" />
            Administrar datos
          </Link>
        </div>
      )}
    </aside>
  )
}
