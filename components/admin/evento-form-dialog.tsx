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
import { Check, ChevronDown, Plus, Trash2 } from "lucide-react"
import {
  costosDe,
  contactoDe,
  tiposParticipacionDe,
  comunicacionDe,
  type ComunicacionLinks,
  type CostoDetalle,
  type Evento,
  type DiaEvento,
} from "@/lib/eventos-data"
import { EmpresaSwitch } from "@/components/evento/empresa-switch"

interface CostosForm {
  directos: Record<string, number>
  indirectos: Record<string, number>
  dirSel: string[]
  indSel: string[]
}

// Las líneas que ya tienen monto arrancan agregadas.
function costosIniciales(d?: CostoDetalle): CostosForm {
  const directos = { ...(d?.directos ?? {}) }
  const indirectos = { ...(d?.indirectos ?? {}) }
  const conMonto = (r: Record<string, number>) =>
    Object.entries(r).filter(([, v]) => Number(v) > 0).map(([k]) => k)
  return { directos, indirectos, dirSel: conMonto(directos), indSel: conMonto(indirectos) }
}
import { createEvento, updateEvento } from "@/app/actions/eventos"
import {
  CATEGORIAS_FORM,
  EMPRESAS,
  empresasDeEvento,
  PROVINCIAS_AR,
  grupoDeCategoria,
  type Empresa,
  ESTADO_META,
  ESTADO_CODES,
  PARTICIPACION_OPCIONES,
  CONTACTOS_FIJOS,
  HORARIOS,
  costScheme,
  EJERCICIOS,
  esWebinar,
  subtipoDeCategoria,
} from "@/lib/constants"
import { formatARS } from "@/lib/format"

interface Props {
  mode: "create" | "edit"
  evento?: Evento
  trigger: React.ReactNode
  // Categoría preseleccionada al crear desde un recuadro de categoría.
  defaultCat?: string
  // Nombres de eventos ya cargados, para autocompletar y mantener consistencia.
  nombresSugeridos?: string[]
  // Ubicaciones ya usadas, para autocompletar.
  ubicacionesSugeridas?: string[]
  marca?: "fyo" | "amauta"
}

const fieldCls =
  "h-9 w-full rounded-lg border border-input bg-background text-foreground px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

// Igual que fieldCls pero forzando el color de las opciones del desplegable
// para que se lean en modo oscuro y claro (evita blanco sobre blanco).
const selectCls = `${fieldCls} [&>option]:bg-popover [&>option]:text-popover-foreground`

export function EventoFormDialog({
  mode,
  evento,
  trigger,
  defaultCat,
  nombresSugeridos,
  ubicacionesSugeridas,
  marca = "fyo",
}: Props) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  // Tipos de participación de cada empresa (multi-select)
  const [tipos, setTipos] = useState<Record<Empresa, string[]>>(() => ({
    fyo: evento ? tiposParticipacionDe(evento, "fyo") : [],
    amauta: evento ? tiposParticipacionDe(evento, "amauta") : [],
  }))
  const [partOpen, setPartOpen] = useState(false)

  // Cronograma día por día (fecha + horario de inicio y fin de cada día)
  const [dias, setDias] = useState<DiaEvento[]>(() => {
    if (evento?.dias && evento.dias.length > 0) {
      return evento.dias.map((d) => ({ ...d }))
    }
    if (evento?.fechaInicio) {
      const base: DiaEvento[] = [
        {
          fecha: evento.fechaInicio,
          horaInicio: evento.horaInicio ?? "",
          horaFin: evento.horaFin ?? "",
        },
      ]
      if (evento.fechaFin && evento.fechaFin !== evento.fechaInicio) {
        base.push({
          fecha: evento.fechaFin,
          horaInicio: evento.horaInicio ?? "",
          horaFin: evento.horaFin ?? "",
        })
      }
      return base
    }
    return [{ fecha: "", horaInicio: "", horaFin: "" }]
  })

  function updateDia(i: number, patch: Partial<DiaEvento>) {
    setDias((prev) => prev.map((d, idx) => (idx === i ? { ...d, ...patch } : d)))
  }
  function addDia() {
    setDias((prev) => [...prev, { fecha: "", horaInicio: "", horaFin: "" }])
  }
  function removeDia(i: number) {
    setDias((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev))
  }

  // Ejercicio al que se imputan los costos del evento
  const [ejercicioCostos, setEjercicioCostos] = useState<string>(
    evento?.ejercicioCostos || evento?.ejercicio || "25-26",
  )

  // Empresas que participan: un mismo evento se carga una sola vez para fyo y Amauta.
  const [empresas, setEmpresas] = useState<Empresa[]>(() =>
    evento ? empresasDeEvento(evento) : [marca],
  )
  function toggleEmpresa(emp: Empresa) {
    setEmpresas((prev) =>
      prev.includes(emp)
        ? prev.length > 1
          ? prev.filter((x) => x !== emp)
          : prev
        : [...prev, emp],
    )
  }
  const conFyo = empresas.includes("fyo")
  const conAmauta = empresas.includes("amauta")

  // Empresa cuya información se está cargando (participación y costos).
  const [vista, setVista] = useState<Empresa>(marca)
  const vistaEf: Empresa = empresas.includes(vista) ? vista : empresas[0]
  const vistaLabel = vistaEf === "amauta" ? "Amauta" : "fyo"

  // Categoría principal (9 opciones) + tipo para "Eventos del sector" y "Webinars".
  const catInicial = evento?.primaryCat ?? defaultCat ?? ""
  const [grupo, setGrupo] = useState<string>(() => grupoDeCategoria(catInicial))
  const [sub, setSub] = useState<string>(() => {
    if (catInicial === "amauta") {
      return evento?.cats.find((c) => c !== "amauta" && grupoDeCategoria(c) === "sector") ?? "sector"
    }
    return catInicial
  })
  const grupoMeta = CATEGORIAS_FORM.find((c) => c.value === grupo)
  const subs = grupoMeta?.subs ?? []
  const subValido = subs.some((s) => s.key === sub) ? sub : (subs[0]?.key ?? "")

  // Key que se guarda (la usan la barra lateral, los filtros y la agenda).
  let primaryCat = grupo
  if (subs.length > 0) primaryCat = subValido
  if (grupo === "sector" && !conFyo) primaryCat = "amauta"
  const cats =
    grupo === "sector" && conFyo && conAmauta ? [primaryCat, "amauta"] : primaryCat ? [primaryCat] : []
  const scheme = costScheme(primaryCat)

  // Tipo / localidad / modalidad, solo en las categorías que lo usan.
  const subtipoCfg = subtipoDeCategoria(grupo)
  const [subtipo, setSubtipo] = useState<string>(evento?.subtipo ?? "")
  const subtipoEf = subtipoCfg?.opciones.includes(subtipo) ? subtipo : ""

  // Participación de Amauta: los eventos viejos solo de Amauta la tienen en `propuesta`.
  const propuestaAmautaInicial =
    evento?.propuestaAmauta ||
    (evento && !empresasDeEvento(evento).includes("fyo") ? evento.propuesta : "")

  // Contacto responsable de cada empresa (lista fija)
  const [contactos, setContactos] = useState<Record<Empresa, { nombre: string; email: string; cargo: string }>>(
    () => {
      const de = (emp: Empresa) => {
        const c = evento ? contactoDe(evento, emp) : null
        return { nombre: c?.nombre ?? "", email: c?.email ?? "", cargo: c?.cargo ?? "" }
      }
      return { fyo: de("fyo"), amauta: de("amauta") }
    },
  )
  // Carpeta de material de difusión de cada empresa.
  const [comunic, setComunic] = useState<Record<Empresa, ComunicacionLinks>>(() => ({
    fyo: evento ? comunicacionDe(evento, "fyo") : { carpeta: "" },
    amauta: evento ? comunicacionDe(evento, "amauta") : { carpeta: "" },
  }))
  function patchComunic(k: keyof ComunicacionLinks, v: string) {
    setComunic((prev) => ({ ...prev, [vistaEf]: { ...prev[vistaEf], [k]: v } }))
  }

  const contactoFyo = conFyo ? contactos.fyo : { nombre: "", email: "", cargo: "" }
  const contactoAmauta = conAmauta ? contactos.amauta : { nombre: "", email: "", cargo: "" }

  // Detalle de costos de cada empresa, línea por línea.
  const [costos, setCostos] = useState<Record<Empresa, CostosForm>>(() => ({
    fyo: costosIniciales(evento ? costosDe(evento, "fyo").detalle : undefined),
    amauta: costosIniciales(evento ? costosDe(evento, "amauta").detalle : undefined),
  }))
  function patchCostos(fn: (c: CostosForm) => CostosForm) {
    setCostos((prev) => ({ ...prev, [vistaEf]: fn(prev[vistaEf]) }))
  }
  // Solo cuentan las líneas agregadas que existen en el esquema de la categoría.
  function limpiar(c: CostosForm) {
    const pick = (items: { key: string }[], sel: string[], vals: Record<string, number>) => {
      const out: Record<string, number> = {}
      for (const it of items) if (sel.includes(it.key) && vals[it.key] > 0) out[it.key] = vals[it.key]
      return out
    }
    return {
      directos: pick(scheme.directos, c.dirSel, c.directos),
      indirectos: pick(scheme.indirectos, c.indSel, c.indirectos),
    }
  }
  const sumar = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0)
  const detalleFyo = conFyo ? limpiar(costos.fyo) : { directos: {}, indirectos: {} }
  const detalleAmauta = conAmauta ? limpiar(costos.amauta) : { directos: {}, indirectos: {} }
  const detalleVista = vistaEf === "amauta" ? detalleAmauta : detalleFyo
  const cv = costos[vistaEf]
  const totalDirectos = sumar(detalleVista.directos)
  const totalIndirectos = sumar(detalleVista.indirectos)
  const totalEmpresa = totalDirectos + totalIndirectos

  const tiposVista = tipos[vistaEf]
  function togglePart(op: string) {
    setTipos((prev) => {
      const actual = prev[vistaEf]
      return {
        ...prev,
        [vistaEf]: actual.includes(op) ? actual.filter((p) => p !== op) : [...actual, op],
      }
    })
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const conFecha = dias.filter((d) => d.fecha)
    if (conFecha.length === 0) {
      toast.error("Ingresá al menos la fecha del primer día del evento.")
      return
    }
    startTransition(async () => {
      const res =
        mode === "create"
          ? await createEvento(formData)
          : await updateEvento(evento!.id, formData)
      if (res?.ok) {
        if (res.aviso) toast.warning(res.aviso)
        else toast.success(mode === "create" ? "Evento creado." : "Evento actualizado.")
        setOpen(false)
      } else {
        toast.error(res?.error ?? "Ocurrió un error.")
      }
    })
  }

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
          {/* Hidden inputs para multi-select, contacto y cronograma */}
          <input type="hidden" name="participacion" value={conFyo ? tipos.fyo.join(", ") : ""} />
          <input
            type="hidden"
            name="participacionAmauta"
            value={conAmauta ? tipos.amauta.join(", ") : ""}
          />
          <input type="hidden" name="costoDetalleFyo" value={JSON.stringify(detalleFyo)} />
          <input type="hidden" name="costoDetalleAmauta" value={JSON.stringify(detalleAmauta)} />
          <input type="hidden" name="contactoNombre" value={contactoFyo.nombre} />
          <input type="hidden" name="contactoEmail" value={contactoFyo.email} />
          <input type="hidden" name="contactoCargo" value={contactoFyo.cargo} />
          <input type="hidden" name="contactoAmautaNombre" value={contactoAmauta.nombre} />
          <input type="hidden" name="contactoAmautaEmail" value={contactoAmauta.email} />
          <input type="hidden" name="contactoAmautaCargo" value={contactoAmauta.cargo} />
          <input type="hidden" name="dias" value={JSON.stringify(dias)} />
          <input type="hidden" name="comunicaciones" value={JSON.stringify(comunic)} />
          <input type="hidden" name="ejercicioCostos" value={ejercicioCostos} />
          {/* Fallback: conserva el total previo si aún no se cargó el detalle */}
          <input type="hidden" name="costoTotalPrev" value={evento?.costoTotal ?? 0} />
          <input type="hidden" name="empresas" value={empresas.join(", ")} />
          <input type="hidden" name="primaryCat" value={primaryCat} />
          <input type="hidden" name="subtipo" value={subtipoEf} />
          <input type="hidden" name="cats" value={cats.join(", ")} />

          {/* ── Empresa ── */}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Empresa
            </legend>
            <div className="flex flex-wrap gap-2">
              {EMPRESAS.map((emp) => {
                const on = empresas.includes(emp.value)
                return (
                  <button
                    key={emp.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleEmpresa(emp.value)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                      on
                        ? "border-fyo bg-fyo text-white"
                        : "border-input text-foreground hover:bg-muted"
                    }`}
                  >
                    <span
                      className={`flex size-4 items-center justify-center rounded border ${
                        on ? "border-white" : "border-input"
                      }`}
                    >
                      {on && <Check className="size-3" />}
                    </span>
                    {emp.label}
                  </button>
                )
              })}
            </div>
            <span className="text-xs text-fyo-gray">
              Si participan las dos empresas, marcá ambas: el evento se carga una sola vez.
            </span>
          </fieldset>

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
                autoComplete="off"
                list={nombresSugeridos?.length ? "nombres-eventos" : undefined}
                placeholder="Ej: EXPOAGRO"
              />
              {nombresSugeridos?.length ? (
                <>
                  <datalist id="nombres-eventos">
                    {nombresSugeridos.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                  <span className="text-xs text-fyo-gray">
                    Al escribir aparecen los nombres ya usados: reutilizá el
                    mismo para que la comparativa coincida entre ejercicios.
                  </span>
                </>
              ) : null}
            </div>

            {/* Cronograma: uno o varios días, cada uno con su horario */}
            <div className="flex flex-col gap-2">
              <Label>Fechas y horarios *</Label>
              <div className="flex flex-col gap-2">
                {dias.map((dia, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-[1fr_auto] gap-2 rounded-lg border border-border p-2.5 sm:grid-cols-[auto_1fr_1fr_auto] sm:items-end"
                  >
                    <div className="flex flex-col gap-1 sm:col-auto">
                      <span className="text-[11px] font-medium uppercase text-fyo-gray">
                        {`Día ${i + 1}`}
                      </span>
                      <input
                        type="date"
                        value={dia.fecha}
                        onChange={(e) => updateDia(i, { fecha: e.target.value })}
                        className={fieldCls}
                        aria-label={`Fecha del día ${i + 1}`}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium uppercase text-fyo-gray">
                        Desde
                      </span>
                      <select
                        value={dia.horaInicio}
                        onChange={(e) =>
                          updateDia(i, { horaInicio: e.target.value })
                        }
                        className={selectCls}
                        aria-label={`Hora de inicio del día ${i + 1}`}
                      >
                        <option value="">Hora</option>
                        {HORARIOS.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium uppercase text-fyo-gray">
                        Hasta
                      </span>
                      <select
                        value={dia.horaFin}
                        onChange={(e) => updateDia(i, { horaFin: e.target.value })}
                        className={selectCls}
                        aria-label={`Hora de fin del día ${i + 1}`}
                      >
                        <option value="">Hora</option>
                        {HORARIOS.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDia(i)}
                      disabled={dias.length === 1}
                      className="flex h-9 items-center justify-center rounded-lg border border-border px-2.5 text-fyo-gray transition-colors hover:border-rose-300 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={`Quitar día ${i + 1}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addDia}
                className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-dashed border-fyo/50 px-3 py-1.5 text-xs font-semibold text-fyo transition-colors hover:bg-fyo-light/50"
              >
                <Plus className="size-3.5" />
                Agregar día
              </button>
              <span className="text-xs text-fyo-gray">
                El primer día define el mes y el ejercicio. Sumá días para
                eventos de más de una jornada.
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="ubicacion">Ubicación</Label>
                <Input
                  id="ubicacion"
                  name="ubicacion"
                  defaultValue={evento?.ubicacion ?? ""}
                  autoComplete="off"
                  list={ubicacionesSugeridas?.length ? "ubicaciones-eventos" : undefined}
                  placeholder="Ej: San Nicolás, Buenos Aires"
                />
                {ubicacionesSugeridas?.length ? (
                  <>
                    <datalist id="ubicaciones-eventos">
                      {ubicacionesSugeridas.map((u) => (
                        <option key={u} value={u} />
                      ))}
                    </datalist>
                    <span className="text-xs text-fyo-gray">
                      Al escribir aparecen los lugares ya usados.
                    </span>
                  </>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="estado">Estado</Label>
                <select
                  id="estado"
                  name="estado"
                  defaultValue={evento?.estado ?? "planned"}
                  className={selectCls}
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
                <Label htmlFor="grupoCat">Categoría principal</Label>
                <select
                  id="grupoCat"
                  value={grupo}
                  onChange={(e) => setGrupo(e.target.value)}
                  className={selectCls}
                >
                  <option value="">— Sin categoría —</option>
                  {CATEGORIAS_FORM.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              {subs.length > 0 && !(grupo === "sector" && !conFyo) && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="subCat">
                    {grupo === "sector" ? "Línea de fyo" : "Tipo de webinar"}
                  </Label>
                  <select
                    id="subCat"
                    value={subValido}
                    onChange={(e) => setSub(e.target.value)}
                    className={selectCls}
                  >
                    {subs.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {subtipoCfg && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="subtipo">{subtipoCfg.label}</Label>
                  <select
                    id="subtipo"
                    value={subtipoEf}
                    onChange={(e) => setSubtipo(e.target.value)}
                    className={selectCls}
                  >
                    <option value="">— Elegir —</option>
                    {subtipoCfg.opciones.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </fieldset>

          {/* ── Contenido ── */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Contenido
            </legend>
            <div className="flex flex-col gap-2">
              <Label htmlFor="descripcion">Descripción del evento</Label>
              <Textarea id="descripcion" name="descripcion" rows={2} defaultValue={evento?.descripcion ?? ""} />
            </div>
            <input type="hidden" name="perfilAsistentes" value={evento?.perfilAsistentes ?? ""} />
            <div className="flex flex-col gap-2">
              <Label htmlFor="auspiciantes">Sponsors confirmados</Label>
              <Textarea id="auspiciantes" name="auspiciantes" rows={2} defaultValue={evento?.auspiciantes ?? ""} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="web">
                {esWebinar({ primaryCat, cats: [] })
                  ? "Link de inscripción"
                  : "Link del sitio web del evento"}
              </Label>
              <Input id="web" name="web" type="url" defaultValue={evento?.web ?? ""} placeholder="https://..." />
            </div>
            {/* Se conservan los links ya cargados para no borrarlos al guardar. */}
            <input type="hidden" name="formsLink" value={evento?.formsLink ?? ""} />
            <input type="hidden" name="outlookLink" value={evento?.outlookLink ?? ""} />
            <input type="hidden" name="powerBiLink" value={evento?.powerBiLink ?? ""} />
          </fieldset>

          {/* ── Información por empresa: participación y costos ── */}
          <fieldset className="flex flex-col gap-4 rounded-xl border border-fyo/30 bg-fyo-light/20 p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              {`Participación, comunicaciones y costos de ${vistaLabel}`}
            </legend>

            {conFyo && conAmauta ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-fyo-gray">
                  Cargá la información de cada empresa por separado.
                </span>
                <EmpresaSwitch value={vistaEf} onChange={setVista} label="Cargar información de" />
              </div>
            ) : null}

            {/* Los textos de ambas empresas quedan montados para conservar su valor. */}
            <div className={vistaEf === "fyo" ? "flex flex-col gap-2" : "hidden"}>
              <Label htmlFor="propuesta">Participación fyo</Label>
              <Textarea
                id="propuesta"
                name="propuesta"
                rows={2}
                defaultValue={evento?.propuesta ?? ""}
                placeholder={
                  esWebinar({ primaryCat, cats: [] })
                    ? "En webinars: disertantes (nombre y cargo)"
                    : undefined
                }
              />
            </div>
            <div className={vistaEf === "amauta" ? "flex flex-col gap-2" : "hidden"}>
              <Label htmlFor="propuestaAmauta">Participación Amauta</Label>
              <Textarea
                id="propuestaAmauta"
                name="propuestaAmauta"
                rows={2}
                defaultValue={propuestaAmautaInicial}
              />
            </div>
            <div className={vistaEf === "amauta" ? "flex flex-col gap-2" : "hidden"}>
              <Label htmlFor="provincia">Provincia / país</Label>
              <select
                id="provincia"
                name="provincia"
                defaultValue={evento?.provincia ?? ""}
                className={fieldCls}
              >
                <option value="">Seleccionar…</option>
                {PROVINCIAS_AR.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Tipo de participación (multi-select) */}
            <div className="flex flex-col gap-2">
              <Label>{`Tipo de participación ${vistaLabel}`}</Label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPartOpen((o) => !o)}
                  className={`${fieldCls} flex items-center justify-between text-left`}
                >
                  <span className={tiposVista.length ? "text-foreground" : "text-fyo-gray"}>
                    {tiposVista.length
                      ? `${tiposVista.length} seleccionada${tiposVista.length > 1 ? "s" : ""}`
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
                        const on = tiposVista.includes(op)
                        return (
                          <button
                            key={op}
                            type="button"
                            onClick={() => togglePart(op)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                          >
                            <span
                              className={`flex size-4 items-center justify-center rounded border ${
                                on ? "border-fyo bg-fyo text-white" : "border-input"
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
              {tiposVista.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tiposVista.map((p) => (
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

            {/* Comunicaciones — links de OneDrive / SharePoint / redes */}
            <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
              <div className="flex flex-col gap-0.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {`Comunicaciones ${vistaLabel}`}
                </p>
                <span className="text-xs text-fyo-gray">
                  Pegá el link compartido de la carpeta de OneDrive o SharePoint con todo el
                  material de difusión.
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="com-carpeta">Material de difusión</Label>
                <Input
                  id="com-carpeta"
                  type="url"
                  inputMode="url"
                  value={comunic[vistaEf].carpeta}
                  onChange={(e) => patchComunic("carpeta", e.target.value)}
                  placeholder="https://..."
                  autoComplete="off"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="com-invitados">Excel de clientes a invitar</Label>
                <Input
                  id="com-invitados"
                  type="url"
                  inputMode="url"
                  value={comunic[vistaEf].invitados ?? ""}
                  onChange={(e) => patchComunic("invitados", e.target.value)}
                  placeholder="https://..."
                  autoComplete="off"
                />
                <span className="text-xs text-fyo-gray">
                  Se incluye en el mail de invitación a clientes.
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="ejercicioCostos">Ejercicio de los costos</Label>
              <select
                id="ejercicioCostos"
                value={ejercicioCostos}
                onChange={(e) => setEjercicioCostos(e.target.value)}
                className={selectCls}
              >
                {EJERCICIOS.map((ej) => (
                  <option key={ej} value={ej}>
                    {`Ejercicio ${ej}`}
                  </option>
                ))}
              </select>
              <span className="text-xs text-fyo-gray">
                Ejercicio al que se imputa la inversión de este evento.
              </span>
            </div>

            {/* Costos Directos — línea por línea (según categoría) */}
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {scheme.indirectos.length > 0 ? "Costos Directos" : "Detalle de costos"}
                </p>
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {formatARS(totalDirectos)}
                </span>
              </div>
              <CostoLineas
                prefijo="dir"
                items={scheme.directos}
                seleccionados={cv.dirSel}
                valores={cv.directos}
                onAgregar={(k) => patchCostos((c) => ({ ...c, dirSel: [...c.dirSel, k] }))}
                onQuitar={(k) =>
                  patchCostos((c) => ({
                    ...c,
                    dirSel: c.dirSel.filter((x) => x !== k),
                    directos: { ...c.directos, [k]: 0 },
                  }))
                }
                onCambiar={(k, v) =>
                  patchCostos((c) => ({ ...c, directos: { ...c.directos, [k]: v } }))
                }
              />
            </div>

            {/* Costos Indirectos — solo para esquemas que los usan */}
            {scheme.indirectos.length > 0 && (
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Costos Indirectos
                </p>
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {formatARS(totalIndirectos)}
                </span>
              </div>
              <CostoLineas
                prefijo="ind"
                items={scheme.indirectos}
                seleccionados={cv.indSel}
                valores={cv.indirectos}
                onAgregar={(k) => patchCostos((c) => ({ ...c, indSel: [...c.indSel, k] }))}
                onQuitar={(k) =>
                  patchCostos((c) => ({
                    ...c,
                    indSel: c.indSel.filter((x) => x !== k),
                    indirectos: { ...c.indirectos, [k]: 0 },
                  }))
                }
                onCambiar={(k, v) =>
                  patchCostos((c) => ({ ...c, indirectos: { ...c.indirectos, [k]: v } }))
                }
              />
            </div>
            )}

            {/* Totales (calculados) */}
            <div className="flex items-center justify-between rounded-lg bg-fyo px-4 py-3 text-white">
              <span className="text-sm font-semibold">{`Total ${vistaLabel}`}</span>
              <span className="text-lg font-bold tabular-nums">
                {formatARS(totalEmpresa)}
              </span>
            </div>

            <p className="text-xs text-fyo-gray">
              Los costos van en pesos, sin puntos ni símbolos. Cada empresa
              tiene su propio total: no se suman entre sí.
            </p>
          </fieldset>

          {/* ── Contacto responsable (lista fija) ── */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-fyo">
              Contacto
            </legend>
            <div className={`grid grid-cols-1 gap-4 ${empresas.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {empresas.map((emp) => {
                const actual = contactos[emp]
                const idx = CONTACTOS_FIJOS.findIndex((c) => c.email === actual.email)
                const label = emp === "amauta" ? "Amauta" : "fyo"
                const id = `contactoSelect-${emp}`
                return (
                  <div key={emp} className="flex flex-col gap-2">
                    <Label htmlFor={id}>{`Contacto responsable ${label}`}</Label>
                    <select
                      id={id}
                      value={idx >= 0 ? String(idx) : ""}
                      onChange={(e) => {
                        const c = CONTACTOS_FIJOS[Number(e.target.value)]
                        const nuevo = c
                          ? { nombre: c.nombre, email: c.email, cargo: c.cargo }
                          : { nombre: "", email: "", cargo: "" }
                        setContactos((prev) => ({ ...prev, [emp]: nuevo }))
                      }}
                      className={selectCls}
                    >
                      <option value="">— Seleccionar responsable —</option>
                      {CONTACTOS_FIJOS.map((c, i) => (
                        <option key={c.email} value={i}>
                          {c.nombre} · {c.cargo}
                        </option>
                      ))}
                    </select>
                    {actual.email && (
                      <span className="text-xs text-fyo-gray">
                        {actual.nombre} — {actual.email}
                        {actual.cargo ? ` · ${actual.cargo}` : ""}
                      </span>
                    )}
                  </div>
                )
              })}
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

// Desplegable para sumar líneas de costo + lista de las agregadas con su monto.
function CostoLineas({
  prefijo,
  items,
  seleccionados,
  valores,
  onAgregar,
  onQuitar,
  onCambiar,
}: {
  prefijo: "dir" | "ind"
  items: { key: string; label: string }[]
  seleccionados: string[]
  valores: Record<string, number>
  onAgregar: (key: string) => void
  onQuitar: (key: string) => void
  onCambiar: (key: string, valor: number) => void
}) {
  const agregados = items.filter((it) => seleccionados.includes(it.key))
  const disponibles = items.filter((it) => !seleccionados.includes(it.key))

  return (
    <div className="flex flex-col gap-2">
      {agregados.length === 0 && (
        <p className="text-xs text-fyo-gray">Todavía no agregaste costos.</p>
      )}
      {agregados.map((it) => (
        <div key={it.key} className="flex items-center gap-2">
          <Label htmlFor={`${prefijo}_${it.key}`} className="min-w-0 flex-1 text-sm">
            {it.label}
          </Label>
          <Input
            id={`${prefijo}_${it.key}`}
            name={`${prefijo}_${it.key}`}
            type="number"
            min="0"
            step="1"
            value={valores[it.key] || ""}
            placeholder="0"
            className="w-36 tabular-nums"
            onChange={(e) =>
              onCambiar(it.key, Math.max(0, Math.round(Number(e.target.value) || 0)))
            }
          />
          <button
            type="button"
            onClick={() => onQuitar(it.key)}
            className="flex h-9 items-center justify-center rounded-lg border border-border px-2.5 text-fyo-gray transition-colors hover:border-rose-300 hover:text-rose-600"
            aria-label={`Quitar ${it.label}`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      {disponibles.length > 0 && (
        <select
          value=""
          onChange={(e) => e.target.value && onAgregar(e.target.value)}
          className={`${selectCls} border-dashed text-fyo`}
          aria-label="Agregar costo"
        >
          <option value="">+ Agregar costo…</option>
          {disponibles.map((it) => (
            <option key={it.key} value={it.key}>
              {it.label}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
