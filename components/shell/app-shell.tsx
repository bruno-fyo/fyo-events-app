"use client"

import { veAmbasMarcas, type Marca } from "@/lib/auth/dominios"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import type { UsuarioActual } from "@/lib/auth/current-user"
import type { Permisos } from "@/lib/auth/permisos"
import { Sidebar } from "@/components/shell/sidebar"
import { Topbar } from "@/components/shell/topbar"
import { InicioView } from "@/components/inicio/inicio-view"
import { CostosView } from "@/components/costos/costos-view"
import { EventoModal } from "@/components/evento/evento-modal"
import { AgendaModal } from "@/components/agenda/agenda-modal"
import { InvitacionModal } from "@/components/invitacion/invitacion-modal"
import type { Evento } from "@/lib/eventos-data"
import { eventosDeCategoria } from "@/lib/eventos-data"
import {
  NAV,
  catMeta,
  CATEGORIAS_AMAUTA,
  CATEGORIAS_SOLO_AMAUTA,
  esSoloAmauta,
  type NavItem,
} from "@/lib/constants"

function labelDe(id: string): string {
  for (const g of NAV) {
    const found = g.items.find((i) => i.id === id)
    if (found) return found.label
  }
  return "Inicio"
}

export function AppShell({
  eventos,
  ultimaActualizacion,
  usuario,
  permisos,
  marca,
}: {
  eventos: Evento[]
  ultimaActualizacion: string
  usuario: UsuarioActual
  permisos: Permisos
  marca: Marca
}) {
  // Saludo de bienvenida una sola vez por sesión del navegador.
  useEffect(() => {
    const clave = `bienvenida:${usuario.email}`
    if (sessionStorage.getItem(clave)) return
    // El <Toaster> del layout se suscribe después que este efecto; diferimos
    // un tick para que el aviso no se pierda.
    const id = setTimeout(() => {
      sessionStorage.setItem(clave, "1")
      toast.success(`Hola, ${usuario.nombre}`, {
        description: "Te damos la bienvenida al Centro de Eventos de fyo.",
      })
    }, 0)
    return () => clearTimeout(id)
  }, [usuario.email, usuario.nombre])

  const [current, setCurrent] = useState<string>("inicio")
  const [query, setQuery] = useState("")
  const [evento, setEvento] = useState<Evento | null>(null)
  const [agendaOpen, setAgendaOpen] = useState(false)
  const [invitacionOpen, setInvitacionOpen] = useState(false)

  function handleSelect(item: NavItem) {
    if (item.id === "agenda") {
      if (permisos.generarAgenda) setAgendaOpen(true)
      return
    }
    if (item.id === "invitacion") {
      if (permisos.generarAgenda) setInvitacionOpen(true)
      return
    }
    if (item.id === "costos" && !permisos.verCostos) return
    if (item.kind === "category" && !ambasMarcas) {
      const amauta = esAmauta
      if (amauta ? !CATEGORIAS_AMAUTA.has(item.id) : CATEGORIAS_SOLO_AMAUTA.has(item.id)) return
    }
    setCurrent(item.id)
  }

  // Búsqueda global (aplica sobre cualquier vista basada en eventos)
  const esAmauta = marca === "amauta"
  // Las cuentas multimarca ven todo en la vista fyo; en la vista Amauta ven
  // el contenido como una cuenta @amauta.ag, pero sin restricciones de costos.
  const puedeCambiarMarca = veAmbasMarcas(usuario.email)
  const ambasMarcas = puedeCambiarMarca && !esAmauta

  const eventosPermitidos = useMemo(() => {
    if (ambasMarcas) return eventos
    if (!esAmauta) return eventos.filter((e) => !esSoloAmauta(e))
    return eventos.filter(
      (e) =>
        CATEGORIAS_AMAUTA.has(e.primaryCat) ||
        e.cats.some((c) => CATEGORIAS_AMAUTA.has(c)),
    )
  }, [eventos, esAmauta, ambasMarcas])

  // Amauta solo ve costos de sus propios eventos (categoría "amauta").
  const esEventoAmauta = (e: Evento) =>
    e.primaryCat === "amauta" || e.cats.includes("amauta")

  const eventosConCostoVisible = useMemo(
    () => (esAmauta && !puedeCambiarMarca ? eventos.filter(esEventoAmauta) : eventos),
    [eventos, esAmauta, puedeCambiarMarca],
  )

  const buscados = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return eventosPermitidos
    return eventosPermitidos.filter(
      (e) =>
        e.nombre.toLowerCase().includes(q) ||
        e.ubicacion.toLowerCase().includes(q) ||
        e.tipoAccion.toLowerCase().includes(q) ||
        catMeta(e.primaryCat).label.toLowerCase().includes(q),
    )
  }, [eventosPermitidos, query])

  const esCategoria = current !== "inicio" && current !== "costos"

  const eventosVista = useMemo(() => {
    // In Inicio the other brand's events are hidden by the default "Línea" filter, not removed here.
    if (esCategoria) return eventosDeCategoria(buscados, current)
    return buscados
  }, [buscados, current, esCategoria, esAmauta])

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <Sidebar
        current={current}
        onSelect={handleSelect}
        permisos={permisos}
        marca={marca}
        ambasMarcas={ambasMarcas}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          query={query}
          onQuery={setQuery}
          ultimaActualizacion={ultimaActualizacion}
          usuario={usuario}
          marca={marca}
          puedeCambiarMarca={puedeCambiarMarca}
        />

        <main className="flex-1 overflow-y-auto p-6">
          {current === "costos" && permisos.verCostos ? (
            <CostosView
              eventos={eventosConCostoVisible}
              marca={esAmauta ? "amauta" : "fyo"}
            />
          ) : (
            <InicioView
              key={current}
              navId={current}
              marca={esAmauta ? "amauta" : "fyo"}
              eventos={eventosVista}
              showBanner={current === "inicio"}
              titulo={current === "inicio" ? "Inicio" : labelDe(current)}
              nombreUsuario={usuario.nombre}
              onOpenEvento={setEvento}
            />
          )}
        </main>
      </div>

      <EventoModal
        evento={evento}
        onClose={() => setEvento(null)}
        marca={esAmauta ? "amauta" : "fyo"}
        puedeVerCostos={
          permisos.verCostos &&
          (!esAmauta || puedeCambiarMarca || (evento !== null && esEventoAmauta(evento)))
        }
      />
      {permisos.generarAgenda && (
        <AgendaModal
          open={agendaOpen}
          onOpenChange={setAgendaOpen}
          eventos={eventosPermitidos}
          marca={esAmauta ? "amauta" : "fyo"}
        />
      )}
      {permisos.generarAgenda && (
        <InvitacionModal
          open={invitacionOpen}
          onOpenChange={setInvitacionOpen}
          eventos={eventosPermitidos}
          marca={esAmauta ? "amauta" : "fyo"}
        />
      )}
    </div>
  )
}
