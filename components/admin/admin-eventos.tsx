"use client"

import { useTransition } from "react"
import { toast } from "sonner"
import { Plus, Pencil, Trash2 } from "lucide-react"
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
import { estadoMeta, CATEGORIAS, catMeta } from "@/lib/constants"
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
  marca,
}: {
  evento: Evento
  nombresSugeridos: string[]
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
  marca,
}: {
  catKey: string
  label: string
  color: string
  eventos: Evento[]
  nombresSugeridos: string[]
  marca: Marca
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <header
        className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3"
        style={{ borderLeft: `4px solid ${color}` }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: color }}
            aria-hidden="true"
          />
          <h3 className="font-heading text-sm font-semibold text-foreground">
            {label}
          </h3>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-fyo-gray">
            {eventos.length}
          </span>
        </div>
        <EventoFormDialog
          mode="create"
          defaultCat={catKey || undefined}
          nombresSugeridos={nombresSugeridos}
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
      {eventos.length > 0 ? (
        <div className="divide-y divide-border/60">
          {eventos.map((e) => (
            <EventoRow key={e.id} evento={e} nombresSugeridos={nombresSugeridos} marca={marca} />
          ))}
        </div>
      ) : (
        <p className="px-4 py-4 text-sm text-fyo-gray">
          Sin eventos en esta categoría todavía.
        </p>
      )}
    </section>
  )
}

export function AdminEventos({ eventos, marca = "fyo" }: { eventos: Evento[]; marca?: Marca }) {
  // Agrupamos por categoría principal, respetando el orden de CATEGORIAS.
  const grupos = new Map<string, Evento[]>()
  for (const e of eventos) {
    const key = e.primaryCat || "__sin__"
    const arr = grupos.get(key) ?? []
    arr.push(e)
    grupos.set(key, arr)
  }

  // Orden: categorías conocidas primero (según CATEGORIAS), luego "Sin categoría".
  const catKeysConEventos = Object.keys(CATEGORIAS).filter((k) => grupos.has(k))
  const sinCat = grupos.get("__sin__") ?? []

  // Nombres ya usados (sin repetir), para autocompletar al crear/editar.
  const nombresSugeridos = Array.from(
    new Set(eventos.map((e) => e.nombre).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold text-foreground">
            Eventos ({eventos.length})
          </h2>
          <p className="text-sm text-fyo-gray">
            Segmentados por categoría. Cada recuadro tiene su botón para agregar
            un evento; se ordenan solos por fecha.
          </p>
        </div>
        <EventoFormDialog
          mode="create"
          nombresSugeridos={nombresSugeridos}
              marca={marca}
          trigger={
            <Button className="bg-fyo text-white hover:bg-fyo-dark">
              <Plus className="size-4" />
              Nuevo evento
            </Button>
          }
        />
      </div>

      <div className="flex flex-col gap-4">
        {catKeysConEventos.map((k) => {
          const meta = catMeta(k)
          return (
            <CategoriaCard
              key={k}
              catKey={k}
              label={meta.label}
              color={meta.main}
              eventos={grupos.get(k) ?? []}
              nombresSugeridos={nombresSugeridos}
              marca={marca}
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
              marca={marca}
          />
        )}
      </div>
    </div>
  )
}
