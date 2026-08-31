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
import { Check, ChevronDown } from "lucide-react"
import type { Evento } from "@/lib/eventos-data"
import { createEvento, updateEvento } from "@/app/actions/eventos"
import {
  CATEGORIAS,
  ESTADO_META,
  ESTADO_CODES,
  PARTICIPACION_OPCIONES,
  CONTACTOS_FIJOS,
  HORARIOS,
  COSTOS_DIRECTOS,
  COSTOS_INDIRECTOS,
} from "@/lib/constants"
import { formatARS } from "@/lib/format"

interface Props {
  mode: "create" | "edit"
  evento?: Evento
  trigger: React.ReactNode
}

const fieldCls =
  "h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

export function EventoFormDialog({ mode, evento, trigger }: Props) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  // Participación (multi-select)
  const [participacion, setParticipacion] = useState<string[]>(
    evento?.participacion ?? [],
  )
  const [partOpen, setPartOpen] = useState(false)

  // Contacto responsable (lista fija)
  const [contacto, setContacto] = useState({
    nombre: evento?.contacto?.nombre ?? "",
    email: evento?.contacto?.email ?? "",
    cargo: evento?.contacto?.cargo ?? "",
  })
  const contactoIdx = CONTACTOS_FIJOS.findIndex((c) => c.email === contacto.email)

  // Detalle de costos línea por línea (fuente de verdad del total 24-25)
  const [directos, setDirectos] = useState<Record<string, number>>(
    () => ({ ...(evento?.costoDetalle?.directos ?? {}) }),
  )
  const [indirectos, setIndirectos] = useState<Record<string, number>>(
    () => ({ ...(evento?.costoDetalle?.indirectos ?? {}) }),
  )
  const totalDirectos = COSTOS_DIRECTOS.reduce(
    (a, it) => a + (directos[it.key] || 0),
    0,
  )
  const totalIndirectos = COSTOS_INDIRECTOS.reduce(
    (a, it) => a + (indirectos[it.key] || 0),
    0,
  )
  const totalEvento = totalDirectos + totalIndirectos

  function togglePart(op: string) {
    setParticipacion((prev) =>
      prev.includes(op) ? prev.filter((p) => p !== op) : [...prev, op],
    )
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const inicio = String(formData.get("fechaInicio") ?? "")
    const fin = String(formData.get("fechaFin") ?? "")
    if (!inicio) {
      toast.error("Ingresá la fecha de inicio: define el mes y el ejercicio.")
      return
    }
    if (fin && fin < inicio) {
      toast.error("La fecha de fin no puede ser anterior a la de inicio.")
      return
    }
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
            Completá los datos del evento. Los campos con * son obligatorios.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Hidden inputs para multi-select y contacto */}
          <input type="hidden" name="participacion" value={participacion.join(", ")} />
          <input type="hidden" name="contactoNombre" value={contacto.nombre} />
          <input type="hidden" name="contactoEmail" value={contacto.email} />
          <input type="hidden" name="contactoCargo" value={contacto.cargo} />
          {/* Fallback: conserva el total previo si aún no se cargó el detalle */}
          <input type="hidden" name="costoTotalPrev" value={evento?.costoTotal ?? 0} />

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

            <div className="flex flex-col gap-2">
              <Label htmlFor="nombreCorto">Nombre corto (gráfico)</Label>
              <Input
                id="nombreCorto"
                name="nombreCorto"
                defaultValue={evento?.nombreCorto ?? ""}
                placeholder="Opcional — se usa en la comparativa de costos"
              />
            </div>

            {/* Fecha y hora de inicio / fin */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="fechaInicio">Fecha de inicio *</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    id="fechaInicio"
                    name="fechaInicio"
                    type="date"
                    required
                    defaultValue={evento?.fechaInicio ?? ""}
                    className={fieldCls}
                  />
                  <select
                    name="horaInicio"
                    defaultValue={evento?.horaInicio ?? ""}
                    className={fieldCls}
                    aria-label="Hora de inicio"
                  >
                    <option value="">Hora</option>
                    {HORARIOS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-xs text-fyo-gray">
                  Define el mes y el ejercicio automáticamente.
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="fechaFin">Fecha de fin</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    id="fechaFin"
                    name="fechaFin"
                    type="date"
                    defaultValue={evento?.fechaFin ?? ""}
                    className={fieldCls}
                  />
                  <select
                    name="horaFin"
                    defaultValue={evento?.horaFin ?? ""}
                    className={fieldCls}
                    aria-label="Hora de fin"
                  >
                    <option value="">Hora</option>
                    {HORARIOS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-xs text-fyo-gray">
                  Dejar vacía si el evento dura un solo día.
                </span>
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

            {/* Tipo de participación (multi-select) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>Tipo de participación</Label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setPartOpen((o) => !o)}
                    className={`${fieldCls} flex items-center justify-between text-left`}
                  >
                    <span
                      className={
                        participacion.length ? "text-foreground" : "text-fyo-gray"
                      }
                    >
                      {participacion.length
                        ? `${participacion.length} seleccionada${participacion.length > 1 ? "s" : ""}`
                        : "Seleccionar…"}
                    </span>
                    <ChevronDown className="size-4 shrink-0 text-fyo-gray" />
                  </button>
                  {partOpen && (
                    <>
                      <button
                        type="button"
                        className="fixed inset-0 z-10 cursor-default"
                        aria-hidden="true"
                        tabIndex={-1}
                        onClick={() => setPartOpen(false)}
                      />
                      <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-md">
                        {PARTICIPACION_OPCIONES.map((op) => {
                          const on = participacion.includes(op)
                          return (
                            <button
                              key={op}
                              type="button"
                              onClick={() => togglePart(op)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                            >
                              <span
                                className={`flex size-4 items-center justify-center rounded border ${
                                  on
                                    ? "border-fyo bg-fyo text-white"
                                    : "border-input"
                                }`}
                              >
                                {on && <Check className="size-3" />}
                              </span>
                              {op}
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )}
                </div>
                {participacion.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {participacion.map((p) => (
                      <span
                        key={p}
                        className="rounded-full bg-fyo-light px-2 py-0.5 text-xs font-medium text-fyo-dark"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                )}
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
          </fieldset>

          {/* ── Costos ── */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Costos del evento (temporada 24-25)
            </legend>

            {/* Costos Directos — línea por línea */}
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Costos Directos
                </p>
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {formatARS(totalDirectos)}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {COSTOS_DIRECTOS.map((it) => (
                  <div key={it.key} className="flex flex-col gap-1.5">
                    <Label htmlFor={`dir_${it.key}`} className="text-xs">
                      {it.label}
                    </Label>
                    <Input
                      id={`dir_${it.key}`}
                      name={`dir_${it.key}`}
                      type="number"
                      min="0"
                      step="1"
                      value={directos[it.key] ?? ""}
                      placeholder="0"
                      onChange={(e) =>
                        setDirectos((prev) => ({
                          ...prev,
                          [it.key]: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Costos Indirectos — línea por línea */}
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Costos Indirectos
                </p>
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {formatARS(totalIndirectos)}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {COSTOS_INDIRECTOS.map((it) => (
                  <div key={it.key} className="flex flex-col gap-1.5">
                    <Label htmlFor={`ind_${it.key}`} className="text-xs">
                      {it.label}
                    </Label>
                    <Input
                      id={`ind_${it.key}`}
                      name={`ind_${it.key}`}
                      type="number"
                      min="0"
                      step="1"
                      value={indirectos[it.key] ?? ""}
                      placeholder="0"
                      onChange={(e) =>
                        setIndirectos((prev) => ({
                          ...prev,
                          [it.key]: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Total del evento (calculado) + presupuesto próxima temporada */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg bg-fyo px-4 py-3 text-white">
                <span className="text-sm font-semibold">Total del evento 24-25</span>
                <span className="text-lg font-bold tabular-nums">
                  {formatARS(totalEvento)}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="costo2526">Presupuesto 25-26 ($)</Label>
                <Input
                  id="costo2526"
                  name="costo2526"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={evento?.costo2526 ?? 0}
                />
              </div>
            </div>

            <p className="text-xs text-fyo-gray">
              Los costos van en pesos, sin puntos ni símbolos. El total 24-25 se
              calcula sumando las líneas de detalle.
            </p>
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
              <Label htmlFor="propuesta">Participación fyo</Label>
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

            {/* Contacto responsable (lista fija) */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="contactoSelect">Contacto responsable</Label>
              <select
                id="contactoSelect"
                value={contactoIdx >= 0 ? String(contactoIdx) : ""}
                onChange={(e) => {
                  const i = Number(e.target.value)
                  const c = CONTACTOS_FIJOS[i]
                  if (c) setContacto({ nombre: c.nombre, email: c.email, cargo: c.cargo })
                  else setContacto({ nombre: "", email: "", cargo: "" })
                }}
                className={fieldCls}
              >
                <option value="">— Seleccionar responsable —</option>
                {CONTACTOS_FIJOS.map((c, i) => (
                  <option key={c.email} value={i}>
                    {c.nombre} · {c.cargo}
                  </option>
                ))}
              </select>
              {contacto.email && (
                <span className="text-xs text-fyo-gray">
                  {contacto.nombre} — {contacto.email}
                  {contacto.cargo ? ` · ${contacto.cargo}` : ""}
                </span>
              )}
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
