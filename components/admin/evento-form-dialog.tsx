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
import type { Evento } from "@/lib/eventos-data"
import { createEvento, updateEvento } from "@/app/actions/eventos"
import { CATEGORIAS, ESTADO_META, ESTADO_CODES } from "@/lib/constants"

interface Props {
  mode: "create" | "edit"
  evento?: Evento
  trigger: React.ReactNode
}

const fieldCls =
  "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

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

  const catKeys = Object.keys(CATEGORIAS)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger as React.ReactElement} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Nuevo evento" : "Editar evento"}
          </DialogTitle>
          <DialogDescription>
            Los costos van en pesos, sin puntos ni símbolos. Los campos vacíos se
            muestran difuminados en el modal público.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* ── Datos generales ── */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Datos generales
            </legend>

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
                <Label htmlFor="fecha">Fecha (texto)</Label>
                <Input
                  id="fecha"
                  name="fecha"
                  defaultValue={evento?.fecha ?? ""}
                  placeholder="Ej: 10-13 Mar 2026"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="fechaInicio">
                  Fecha inicio (calendario/agenda)
                </Label>
                <Input
                  id="fechaInicio"
                  name="fechaInicio"
                  type="date"
                  defaultValue={evento?.fechaInicio ?? ""}
                  className={fieldCls}
                />
                <span className="text-xs text-fyo-gray">
                  Define el mes y el ejercicio automáticamente.
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="horario">Horario</Label>
                <Input
                  id="horario"
                  name="horario"
                  defaultValue={evento?.horario ?? ""}
                  placeholder="Ej: 9 a 18 h"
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
                <Label htmlFor="participacion">
                  Participación (separar con comas)
                </Label>
                <Input
                  id="participacion"
                  name="participacion"
                  defaultValue={evento?.participacion?.join(", ") ?? ""}
                  placeholder="Sponsoreo, Stand, Disertación"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="estado">Estado</Label>
                <select
                  id="estado"
                  name="estado"
                  defaultValue={evento?.estado ?? "planned"}
                  className={fieldCls}
                >
                  {ESTADO_CODES.map((code) => (
                    <option key={code} value={code}>
                      {ESTADO_META[code].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          {/* ── Categoría ── */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Categoría
            </legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="primaryCat">Categoría principal</Label>
                <select
                  id="primaryCat"
                  name="primaryCat"
                  defaultValue={evento?.primaryCat ?? ""}
                  className={fieldCls}
                >
                  <option value="">— Sin categoría —</option>
                  {catKeys.map((k) => (
                    <option key={k} value={k}>
                      {CATEGORIAS[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="cats">Categorías extra (comas)</Label>
                <Input
                  id="cats"
                  name="cats"
                  defaultValue={evento?.cats?.join(", ") ?? ""}
                  placeholder="Claves: sector, webinars..."
                />
              </div>
            </div>
          </fieldset>

          {/* ── Costos ── */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Costos
            </legend>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="costo2324">23-24 ($)</Label>
                <Input id="costo2324" name="costo2324" type="number" min="0" step="1" defaultValue={evento?.costo2324 ?? 0} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="costoTotal">24-25 ($)</Label>
                <Input id="costoTotal" name="costoTotal" type="number" min="0" step="1" defaultValue={evento?.costoTotal ?? 0} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="costoDirecto">Directo ($)</Label>
                <Input id="costoDirecto" name="costoDirecto" type="number" min="0" step="1" defaultValue={evento?.costoDirecto ?? 0} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="costoIndirecto">Indirecto ($)</Label>
                <Input id="costoIndirecto" name="costoIndirecto" type="number" min="0" step="1" defaultValue={evento?.costoIndirecto ?? 0} />
              </div>
            </div>
          </fieldset>

          {/* ── Contenido del modal ── */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Contenido del modal
            </legend>
            <div className="flex flex-col gap-2">
              <Label htmlFor="descripcion">Descripción</Label>
              <Textarea id="descripcion" name="descripcion" rows={2} defaultValue={evento?.descripcion ?? ""} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="propuesta">Propuesta</Label>
              <Textarea id="propuesta" name="propuesta" rows={2} defaultValue={evento?.propuesta ?? ""} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="perfilAsistentes">Perfil de asistentes</Label>
                <Textarea id="perfilAsistentes" name="perfilAsistentes" rows={2} defaultValue={evento?.perfilAsistentes ?? ""} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="auspiciantes">Auspiciantes</Label>
                <Textarea id="auspiciantes" name="auspiciantes" rows={2} defaultValue={evento?.auspiciantes ?? ""} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="contactoNombre">Contacto — nombre</Label>
                <Input id="contactoNombre" name="contactoNombre" defaultValue={evento?.contacto?.nombre ?? ""} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="contactoEmail">Contacto — email</Label>
                <Input id="contactoEmail" name="contactoEmail" type="email" defaultValue={evento?.contacto?.email ?? ""} />
              </div>
            </div>
          </fieldset>

          {/* ── Links ── */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Links
            </legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="web">Sitio web</Label>
                <Input id="web" name="web" type="url" defaultValue={evento?.web ?? ""} placeholder="https://..." />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="formsLink">Forms (inscripción)</Label>
                <Input id="formsLink" name="formsLink" type="url" defaultValue={evento?.formsLink ?? ""} placeholder="https://forms..." />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="outlookLink">Outlook</Label>
                <Input id="outlookLink" name="outlookLink" type="url" defaultValue={evento?.outlookLink ?? ""} placeholder="https://outlook..." />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="spLink">SharePoint</Label>
                <Input id="spLink" name="spLink" type="url" defaultValue={evento?.spLink ?? ""} placeholder="https://sharepoint..." />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="powerBiLink">Power BI</Label>
                <Input id="powerBiLink" name="powerBiLink" type="url" defaultValue={evento?.powerBiLink ?? ""} placeholder="https://app.powerbi..." />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="orden">Orden</Label>
                <Input id="orden" name="orden" type="number" min="0" step="1" defaultValue={evento?.orden ?? 0} placeholder="0 = al final" />
              </div>
            </div>
          </fieldset>

          <DialogFooter>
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
