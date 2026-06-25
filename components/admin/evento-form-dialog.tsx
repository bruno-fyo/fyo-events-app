"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ESTADOS, type Evento } from "@/lib/eventos-data"
import { createEvento, updateEvento } from "@/app/actions/eventos"

interface Props {
  mode: "create" | "edit"
  evento?: Evento
  trigger: React.ReactNode
}

export function EventoFormDialog({ mode, evento, trigger }: Props) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const res =
        mode === "create"
          ? await createEvento(formData)
          : await updateEvento(evento!.id, formData)
      if (res?.ok) {
        toast.success(
          mode === "create" ? "Evento creado." : "Evento actualizado.",
        )
        setOpen(false)
      } else {
        toast.error(res?.error ?? "Ocurrió un error.")
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger as React.ReactElement} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Nuevo evento" : "Editar evento"}
          </DialogTitle>
          <DialogDescription>
            Completá los datos del evento. Los costos se ingresan en pesos, sin
            puntos ni símbolos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="nombre">Nombre *</Label>
            <Input
              id="nombre"
              name="nombre"
              defaultValue={evento?.nombre ?? ""}
              required
              placeholder="Ej: EXPOAGRO"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="nombreCorto">Nombre corto (gráfico)</Label>
              <Input
                id="nombreCorto"
                name="nombreCorto"
                defaultValue={evento?.nombreCorto ?? ""}
                placeholder="Opcional"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="fecha">Fecha</Label>
              <Input
                id="fecha"
                name="fecha"
                defaultValue={evento?.fecha ?? ""}
                placeholder="Ej: 10-13 Mar 2026"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="ubicacion">Ubicación</Label>
            <Input
              id="ubicacion"
              name="ubicacion"
              defaultValue={evento?.ubicacion ?? ""}
              placeholder="Ej: San Nicolás, Buenos Aires"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="tipoAccion">Tipo de acción</Label>
            <Textarea
              id="tipoAccion"
              name="tipoAccion"
              defaultValue={evento?.tipoAccion ?? ""}
              rows={2}
              placeholder="Ej: Sponsoreo + Disertación"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="costo2324">Costo 23-24 ($)</Label>
              <Input
                id="costo2324"
                name="costo2324"
                type="number"
                min="0"
                step="1"
                defaultValue={evento?.costo2324 ?? 0}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="costoTotal">Costo 24-25 ($)</Label>
              <Input
                id="costoTotal"
                name="costoTotal"
                type="number"
                min="0"
                step="1"
                defaultValue={evento?.costoTotal ?? 0}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="estado">Estado</Label>
              <select
                id="estado"
                name="estado"
                defaultValue={evento?.estado ?? "Planificado"}
                className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {ESTADOS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="orden">Orden</Label>
              <Input
                id="orden"
                name="orden"
                type="number"
                min="0"
                step="1"
                defaultValue={evento?.orden ?? 0}
                placeholder="0 = al final"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="web">Sitio web</Label>
            <Input
              id="web"
              name="web"
              type="url"
              defaultValue={evento?.web ?? ""}
              placeholder="https://..."
            />
          </div>

          <DialogFooter className="-mx-4 -mb-4">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-fyo text-white hover:bg-fyo-dark"
            >
              {isPending
                ? "Guardando..."
                : mode === "create"
                  ? "Crear evento"
                  : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
