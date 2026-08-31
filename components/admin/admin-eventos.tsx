"use client"

import { useTransition } from "react"
import { toast } from "sonner"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
import { type Evento } from "@/lib/eventos-data"
import { estadoMeta } from "@/lib/constants"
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

export function AdminEventos({ eventos }: { eventos: Evento[] }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold text-foreground">
            Eventos ({eventos.length})
          </h2>
          <p className="text-sm text-fyo-gray">
            Agregá, editá o eliminá eventos. Los cambios se reflejan al instante
            en el tablero.
          </p>
        </div>
        <EventoFormDialog
          mode="create"
          trigger={
            <Button className="bg-fyo text-white hover:bg-fyo-dark">
              <Plus className="size-4" />
              Nuevo evento
            </Button>
          }
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-border/60">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Costo 23-24</TableHead>
              <TableHead className="text-right">Costo 24-25</TableHead>
              <TableHead className="w-24 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {eventos.map((e) => {
              const s = estadoMeta(e.estado)
              return (
                <TableRow key={e.id}>
                  <TableCell className="text-fyo-gray tabular-nums">
                    {e.orden}
                  </TableCell>
                  <TableCell className="font-medium">{e.nombre}</TableCell>
                  <TableCell className="text-fyo-gray">{e.fecha}</TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${s.bg} ${s.text}`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${s.dot}`}
                        aria-hidden="true"
                      />
                      {s.label}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-fyo-gray">
                    {e.costo2324 > 0 ? formatARS(e.costo2324) : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {e.costoTotal > 0 ? formatARS(e.costoTotal) : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <EventoFormDialog
                        mode="edit"
                        evento={e}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Editar ${e.nombre}`}
                            className="text-fyo hover:bg-fyo-light hover:text-fyo-dark"
                          >
                            <Pencil className="size-4" />
                          </Button>
                        }
                      />
                      <DeleteButton evento={e} />
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
