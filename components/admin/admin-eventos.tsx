"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { ChevronDown, Plus, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { EventoFormDialog } from "@/components/admin/evento-form-dialog"

type Marca = "fyo" | "amauta"
import { type Evento } from "@/lib/eventos-data"
import {
  estadoMeta,
  catMeta,
  CATEGORIAS_FORM,
  EJERCICIOS,
  grupoDeCategoria,
  periodoActual,
  empresasDeEvento,
} from "@/lib/constants"
import { formatARS } from "@/lib/format"
import { deleteEvento } from "@/app/actions/eventos"

function DeleteButton({ evento }: { evento: Evento }) {
  const [isPending, startTransition] = useTransition()

  function handleDelete() {
    startTransition(async () => {
      const res = await deleteEvento(evento.id)
      if (res?.ok) toast.success("Evento eliminado.")
      else toast.error("No se pudo eliminar.")
    })
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Eliminar ${evento.nombre}`}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          />
        }
      >
        <Trash2 className="size-4" />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar este evento?</AlertDialogTitle>
          <AlertDialogDescription>
            Se eliminará {'"'}
            {evento.nombre}
            {'"'} de forma permanente. Esta acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isPending}
            className="bg-rose-600 text-white hover:bg-rose-700"
          >
            {isPending ? "Eliminando..." : "Eliminar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Fila de un evento dentro del recuadro de su categoría.
function EventoRow({
  evento,
  nombresSugeridos,
  ubicacionesSugeridas,
  marca,
}: {
  evento: Evento
  nombresSugeridos: string[]
  ubicacionesSugeridas: string[]
  marca: Marca
}) {
  const s = estadoMeta(evento.estado)
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">{evento.nombre}</p>
        <p className="text-xs text-fyo-gray">{evento.fecha || "Sin fecha"}</p>
      </div>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${s.bg} ${s.text}`}
      >
        <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
        {s.label}
      </span>
      <span className="w-28 text-right text-sm tabular-nums text-foreground">
        {evento.costoTotal > 0 ? formatARS(evento.costoTotal) : "—"}
      </span>
      <div className="flex items-center gap-1">
        <EventoFormDialog
          mode="edit"
          evento={evento}
          nombresSugeridos={nombresSugeridos}
                ubicacionesSugeridas={ubicacionesSugeridas}
              marca={marca}
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Editar ${evento.nombre}`}
              className="text-fyo hover:bg-fyo-light hover:text-fyo-dark"
            >
              <Pencil className="size-4" />
            </Button>
          }
        />
        <DeleteButton evento={evento} />
      </div>
    </div>
  )
}

// Recuadro de una categoría con su botón de "agregar evento".
function CategoriaCard({
  catKey,
  label,
  color,
  eventos,
  nombresSugeridos,
  ubicacionesSugeridas,
  marca,
  abierta,
  onToggle,
}: {
  catKey: string
  label: string
  color: string
  eventos: Evento[]
  nombresSugeridos: string[]
  ubicacionesSugeridas: string[]
  marca: Marca
  abierta: boolean
  onToggle: () => void
}) {
  const panelId = `cat-panel-${catKey || "sin"}`
  return (
    <section className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <header
        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 ${
          abierta ? "border-b border-border/60" : ""
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={abierta}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md py-1 text-left"
        >
          <ChevronDown
            className={`size-4 shrink-0 text-fyo-gray transition-transform ${abierta ? "" : "-rotate-90"}`}
            aria-hidden="true"
          />
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: color }}
            aria-hidden="true"
          />
          <h3 className="truncate font-heading text-sm font-semibold text-foreground">
            {label}
          </h3>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-fyo-gray">
            {eventos.length}
          </span>
        </button>
        <EventoFormDialog
          mode="create"
          defaultCat={catKey || undefined}
          nombresSugeridos={nombresSugeridos}
                ubicacionesSugeridas={ubicacionesSugeridas}
              marca={marca}
          trigger={
            <Button
              size="sm"
              variant="outline"
              className="border-fyo/40 text-fyo hover:bg-fyo-light hover:text-fyo-dark"
            >
              <Plus className="size-4" />
              Agregar evento
            </Button>
          }
        />
      </header>
      {abierta && (
        <div id={panelId}>
          {eventos.length > 0 ? (
            <div className="divide-y divide-border/60">
              {eventos.map((e) => (
                <EventoRow key={e.id} evento={e} nombresSugeridos={nombresSugeridos}
                ubicacionesSugeridas={ubicacionesSugeridas} marca={marca} />
              ))}
            </div>
          ) : (
            <p className="px-4 py-4 text-sm text-fyo-gray">
              Sin eventos en esta categoría para el ejercicio elegido.
            </p>
          )}
        </div>
      )}
    </section>
  )
}

export function AdminEventos({ eventos, marca = "fyo" }: { eventos: Evento[]; marca?: Marca }) {
  const [ejercicio, setEjercicio] = useState<string>(() => periodoActual().ejercicio)
  const [abiertas, setAbiertas] = useState<string[]>([])
  const [empresa, setEmpresa] = useState<Marca>(marca)

  // Un evento compartido aparece en el listado de las dos empresas.
  const delEjercicio = eventos.filter(
    (e) =>
      (ejercicio === "todos" || e.ejercicio === ejercicio) &&
      empresasDeEvento(e).includes(empresa),
  )

  // Agrupamos por las 9 categorías principales (Eventos del sector reúne fyo y Amauta).
  const grupos = new Map<string, Evento[]>()
  for (const e of delEjercicio) {
    const key = grupoDeCategoria(e.primaryCat) || "__sin__"
    const arr = grupos.get(key) ?? []
    arr.push(e)
    grupos.set(key, arr)
  }
  const sinCat = grupos.get("__sin__") ?? []

  function toggle(key: string) {
    setAbiertas((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  // Nombres ya usados (sin repetir), para autocompletar al crear/editar.
  const nombresSugeridos = Array.from(
    new Set(eventos.map((e) => e.nombre).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b))

  // Lugares ya usados (sin repetir), para autocompletar la ubicación.
  const ubicacionesSugeridas = Array.from(
    new Set(eventos.map((e) => e.ubicacion?.trim()).filter((u): u is string => Boolean(u))),
  ).sort((a, b) => a.localeCompare(b))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold text-foreground">
            Eventos ({delEjercicio.length})
          </h2>
          <p className="text-sm text-fyo-gray">
            Abrí una categoría para ver y editar sus eventos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="admin-ejercicio" className="sr-only">
            Ejercicio
          </label>
          <select
            id="admin-ejercicio"
            value={ejercicio}
            onChange={(e) => setEjercicio(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&>option]:bg-popover [&>option]:text-popover-foreground"
          >
            {EJERCICIOS.map((ej) => (
              <option key={ej} value={ej}>
                {`Ejercicio ${ej}`}
              </option>
            ))}
            <option value="todos">Todos los ejercicios</option>
          </select>
          <label htmlFor="admin-empresa" className="sr-only">
            Empresa
          </label>
          <select
            id="admin-empresa"
            value={empresa}
            onChange={(e) => setEmpresa(e.target.value as Marca)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&>option]:bg-popover [&>option]:text-popover-foreground"
          >
            <option value="fyo">Eventos de fyo</option>
            <option value="amauta">Eventos de Amauta</option>
          </select>
        <EventoFormDialog
          mode="create"
          nombresSugeridos={nombresSugeridos}
                ubicacionesSugeridas={ubicacionesSugeridas}
              marca={marca}
          trigger={
            <Button className="bg-fyo text-white hover:bg-fyo-dark">
              <Plus className="size-4" />
              Nuevo evento
            </Button>
          }
        />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {CATEGORIAS_FORM.map((c) => {
          const defaultCat = c.subs?.[0]?.key ?? c.value
          return (
            <CategoriaCard
              key={c.value}
              catKey={defaultCat}
              label={c.label}
              color={catMeta(defaultCat).main}
              eventos={grupos.get(c.value) ?? []}
              nombresSugeridos={nombresSugeridos}
                ubicacionesSugeridas={ubicacionesSugeridas}
              marca={marca}
              abierta={abiertas.includes(c.value)}
              onToggle={() => toggle(c.value)}
            />
          )
        })}
        {sinCat.length > 0 && (
          <CategoriaCard
            catKey=""
            label="Sin categoría"
            color={catMeta(null).main}
            eventos={sinCat}
            nombresSugeridos={nombresSugeridos}
                ubicacionesSugeridas={ubicacionesSugeridas}
            marca={marca}
            abierta={abiertas.includes("__sin__")}
            onToggle={() => toggle("__sin__")}
          />
        )}
      </div>
    </div>
  )
}
