"use client"

import Link from "next/link"
import { NAV, catMeta, BRAND, type NavItem } from "@/lib/constants"
import { BarChart3, Mail, LogOut, HelpCircle, Home, Settings } from "lucide-react"
import { toast } from "sonner"

export function Sidebar({
  current,
  onSelect,
}: {
  current: string
  onSelect: (item: NavItem) => void
}) {
  return (
    <aside
      className="flex h-full w-64 shrink-0 flex-col text-white/80"
      style={{ backgroundColor: BRAND.sidebar }}
    >
      {/* Logo */}
      <div className="flex items-center px-6 py-6">
        <span className="inline-flex items-center rounded-lg bg-white px-3 py-2">
          <img
            src="/images/logo-fyo.png"
            alt="fyo — Centro de Recursos"
            className="h-8 w-auto"
          />
        </span>
      </div>

      {/* Navegación */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV.map((group) => (
          <div key={group.title} className="mb-5">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">
              {group.title}
            </p>
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const active = current === item.id
                const meta = item.cat ? catMeta(item.cat) : null
                const isReport = item.kind === "report"
                return (
                  <li key={item.id}>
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
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Administración + ayuda + logout */}
      <div className="border-t border-white/10 p-3">
        <Link
          href="/admin"
          className="mb-3 flex w-full items-center gap-2 rounded-md px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:opacity-90"
          style={{ backgroundColor: BRAND.main }}
        >
          <Settings className="size-4 shrink-0" aria-hidden="true" />
          Administrar datos
        </Link>
        <div className="mb-3 rounded-lg bg-white/5 p-3">
          <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-white">
            <HelpCircle className="size-4" aria-hidden="true" />
            ¿Necesitás ayuda?
          </div>
          <p className="mb-2 text-xs text-white/60">
            Escribinos y te ayudamos con la carga o el uso del centro.
          </p>
          <a
            href="mailto:marketing@fyo.com"
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: BRAND.main }}
          >
            <Mail className="size-3.5" aria-hidden="true" />
            marketing@fyo.com
          </a>
        </div>
        <button
          type="button"
          onClick={() =>
            toast.info("El inicio de sesión se configurará más adelante.")
          }
          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-[13px] font-medium text-white/60 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
