"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Check, ChevronDown, LifeBuoy, Mail } from "lucide-react"
import type { Evento } from "@/lib/eventos-data"
import { cumpleFiltroCategoria, deriveInicioStats, diaDeEvento } from "@/lib/eventos-data"
import {
  catMeta,
  empresasDeEvento,
  filtroDeNav,
  estadoMeta,
  mesesDeEjercicio,
  EJERCICIOS,
  ESTADO_CODES,
  LINEAS_SERVICIO,
  lineasDeEvento,
  lineasPorDefecto,
  PROVINCIAS_AR,
  type LineaServicio,
} from "@/lib/constants"
import { InicioCalendario } from "@/components/inicio/inicio-calendario"

const MES_DESDE_ACTUAL = "desde"
const TODAS_LAS_LINEAS = LINEAS_SERVICIO.map((l) => l.value)
const OPCIONES_PROVINCIA = PROVINCIAS_AR.map((p) => ({ value: p as string, label: p }))
const TODAS_LAS_PROVINCIAS = OPCIONES_PROVINCIA.map((p) => p.value)

function mesLabel(mes: string): string {
  if (!mes) return "Fecha a confirmar"
  const d = new Date(mes + "-01T00:00:00")
  const s = d.toLocaleDateString("es-AR", { month: "long", year: "numeric" })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Ejercicio agropecuario (Oct→Sep) que contiene la fecha actual.
function ejercicioActual(): string {
  const now = new Date()
  const y = now.getFullYear()
  const startY = now.getMonth() + 1 >= 10 ? y : y - 1
  return `${String(startY).slice(2)}-${String(startY + 1).slice(2)}`
}

const MES_EN_CURSO = "en-curso"

// Mes en curso "YYYY-MM".
function mesActual(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

function EstadoBadge({ code }: { code: string }) {
  const m = estadoMeta(code)
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
      <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
      {m.label}
    </span>
  )
}

function AyudaCard({ marca }: { marca: "fyo" | "amauta" }) {
  const email = marca === "amauta" ? "marketing@amauta.ag" : "marketing@fyo.com"
  return (
    <section
      aria-labelledby="ayuda-titulo"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-fyo/10 text-fyo">
          <LifeBuoy className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="ayuda-titulo" className="text-base font-semibold text-foreground">
            ¿Necesitás ayuda?
          </h2>
          <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">
            ¿Tenés alguna duda o necesitás información de un evento que no
            encontrás? Escribinos y te ayudamos.
          </p>
        </div>
      </div>
      <a
        href={`mailto:${email}`}
        className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-fyo px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-fyo-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fyo focus-visible:ring-offset-2 sm:self-auto"
      >
        <Mail className="size-4" aria-hidden="true" />
        {email}
      </a>
    </section>
  )
}

export function InicioView({
  marca,
  navId,
  eventos,
  showBanner,
  titulo,
  nombreUsuario,
  onOpenEvento,
}: {
  marca: "fyo" | "amauta"
  navId: string
  eventos: Evento[]
  showBanner: boolean
  titulo: string
  nombreUsuario: string
  onOpenEvento: (e: Evento) => void
}) {
  const primerNombre = nombreUsuario.split(/\s+/).filter(Boolean)[0] ?? ""
  // En la pantalla de Inicio arrancamos en el ejercicio y el mes en curso;
  // en las vistas por categoría mostramos todo para no ocultar eventos.
  const ejInicial = EJERCICIOS.includes(ejercicioActual() as never)
    ? ejercicioActual()
    : EJERCICIOS[EJERCICIOS.length - 1]
  // En el calendario siempre hay un mes concreto: el actual si cae en el ejercicio, si no el primero.
  const mesInicialDe = (ej: string) => {
    const ms = mesesDeEjercicio(ej)
    const actual = mesActual()
    return ms.some((m) => m.value === actual) ? actual : ms[0].value
  }
  const [ejercicio, setEjercicio] = useState<string>(ejInicial)
  const [mes, setMes] = useState<string>(showBanner ? mesInicialDe(ejInicial) : "all")
  const [estado, setEstado] = useState<string>(showBanner ? "planned" : "all")
  const [lineas, setLineas] = useState<LineaServicio[]>(
    showBanner ? lineasPorDefecto(marca) : TODAS_LAS_LINEAS,
  )

  const filtroCat = filtroDeNav(navId)
  const [valorCat, setValorCat] = useState<string>("all")
  const [provincias, setProvincias] = useState<string[]>(TODAS_LAS_PROVINCIAS)
  const filtraProvincia = marca === "amauta" && provincias.length !== TODAS_LAS_PROVINCIAS.length

  const meses = useMemo(() => mesesDeEjercicio(ejercicio), [ejercicio])
  const hoyMes = mesActual()

  const delEjercicio = useMemo(
    () => eventos.filter((e) => e.ejercicio === ejercicio),
    [eventos, ejercicio],
  )
  const stats = useMemo(() => deriveInicioStats(delEjercicio), [delEjercicio])

  const filtrados = useMemo(
    () =>
      delEjercicio.filter(
        (e) =>
          // En el Inicio, "Todos" oculta los "No participamos"; se ven solo si se filtran explícitamente.
          !(showBanner && estado === "all" && e.estado === "no") &&
          (mes === "all" ||
            (mes === MES_DESDE_ACTUAL ? !e.mes || e.mes >= hoyMes : e.mes === mes)) &&
          (estado === "all" || e.estado === estado) &&
          (lineas.length === TODAS_LAS_LINEAS.length ||
            [...lineasDeEvento(e)].some((l) => lineas.includes(l))) &&
          (!filtroCat || valorCat === "all" || cumpleFiltroCategoria(e, filtroCat, valorCat)) &&
          (!filtraProvincia || provincias.includes(e.provincia)),
      ),
    [delEjercicio, mes, estado, lineas, hoyMes, showBanner, filtroCat, valorCat, filtraProvincia, provincias],
  )

  const estadoOpciones = ESTADO_CODES

  // Agrupar por mes (ordenado; sin mes va al final)
  const grupos = useMemo(() => {
    const map = new Map<string, Evento[]>()
    for (const e of filtrados) {
      const key = e.mes || ""
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(e)
    }
    return [...map.entries()].sort(([a], [b]) => {
      if (a === "") return 1
      if (b === "") return -1
      return a.localeCompare(b)
    })
  }, [filtrados])

  return (
    <div className="flex flex-col gap-6">
      {showBanner && (
        <section className="relative overflow-hidden rounded-2xl">
          <img
            src="/images/banner-campo.png"
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "var(--marca-hero)",
            }}
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-6 p-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-md">
              <p className="text-sm font-medium text-white/80">
                Sitio de eventos
              </p>
              <h1 className="mt-1 text-pretty text-3xl font-bold text-white">
                {primerNombre ? `Hola, ${primerNombre}` : "Hola"}
              </h1>
            </div>
            <div className="flex gap-3">
              {[
                { label: "Planificados", value: stats.planificados },
                { label: "Realizados", value: stats.realizados },
                { label: "Próximos", value: stats.proximos },
              ].map((s) => (
                <div
                  key={s.label}
                  className="min-w-24 rounded-xl bg-white/15 px-4 py-3 text-center backdrop-blur-sm"
                >
                  <p className="text-3xl font-extrabold text-white">
                    {s.value}
                  </p>
                  <p className="text-xs font-medium text-white/80">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Header de sección */}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-2xl font-bold text-foreground">{titulo}</h2>
        <p className="text-sm text-muted-foreground">
          {showBanner
            ? "Hacé clic en un día para ver sus eventos."
            : "Hacé clic en un evento para ver el detalle completo"}
        </p>
      </div>

      {/* Filtros (desplegables para no recargar la vista) */}
      <div className="flex flex-wrap items-end gap-3">
        <FiltroSelect
          label="Ejercicio"
          value={ejercicio}
          onChange={(v) => {
            setEjercicio(v)
            setMes(showBanner ? mesInicialDe(v) : "all")
          }}
        >
          {EJERCICIOS.map((ej) => (
            <option key={ej} value={ej}>
              {ej}
            </option>
          ))}
        </FiltroSelect>

        <FiltroSelect
          label="Mes"
          value={showBanner && mes === hoyMes ? MES_EN_CURSO : mes}
          onChange={(v) => {
            if (v === MES_EN_CURSO) {
              setEjercicio(ejInicial)
              setMes(mesInicialDe(ejInicial))
            } else {
              setMes(v)
            }
          }}
        >
          {showBanner ? (
            <option value={MES_EN_CURSO}>Mes en curso</option>
          ) : (
            <>
              <option value="all">Todos</option>
              <option value={MES_DESDE_ACTUAL}>Desde el mes en curso</option>
            </>
          )}
          {meses
            .filter((m) => !(showBanner && m.value === hoyMes && mes === hoyMes))
            .map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
        </FiltroSelect>

        <FiltroSelect label="Estado" value={estado} onChange={setEstado}>
          <option value="all">Todos</option>
          {estadoOpciones.map((c) => (
            <option key={c} value={c}>
              {estadoMeta(c).label}
            </option>
          ))}
        </FiltroSelect>

        {filtroCat && (
          <FiltroSelect label={filtroCat.label} value={valorCat} onChange={setValorCat}>
            <option value="all">Todos</option>
            {filtroCat.opciones.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </FiltroSelect>
        )}

        <FiltroMultiple
          id="lineas"
          label="Línea de servicio"
          opciones={LINEAS_SERVICIO}
          value={lineas}
          onChange={setLineas}
        />

        {marca === "amauta" && (
          <FiltroMultiple
            id="provincias"
            label="Ubicación"
            opciones={OPCIONES_PROVINCIA}
            value={provincias}
            onChange={setProvincias}
          />
        )}
      </div>

      {/* Calendario */}
      {showBanner ? (
        <div className="flex flex-col gap-3">
          <p className="text-xs italic text-muted-foreground">
            Fechas sujetas a modificaciones
          </p>
          <InicioCalendario
            mes={mes}
            eventos={filtrados}
            marca={marca}
            onOpenEvento={onOpenEvento}
          />
        </div>
      ) : grupos.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          No hay eventos que coincidan con los filtros seleccionados.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          <p className="text-xs italic text-muted-foreground">
            Fechas sujetas a modificaciones
          </p>
          {grupos.map(([key, items]) => (
            <div key={key || "sin-fecha"}>
              <h3 className="mb-2.5 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {mesLabel(key)}
              </h3>
              <div className="flex flex-col gap-2">
                {items.map((e) => {
                  const participaAmauta =
                    e.primaryCat === "amauta" ||
                    e.cats.includes("amauta") ||
                    empresasDeEvento(e).includes("amauta")
                  const meta =
                    marca === "amauta" && participaAmauta ? catMeta("amauta") : catMeta(e.primaryCat)
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => onOpenEvento(e)}
                      className="group flex items-stretch gap-3 overflow-hidden rounded-lg text-left text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md"
                      style={{
                        background: `linear-gradient(90deg, ${meta.dark} 0%, ${meta.main} 100%)`,
                      }}
                    >
                      <span className="flex min-w-14 items-center justify-center px-2 text-center text-2xl font-extrabold leading-none">
                        {diaDeEvento(e)}
                      </span>
                      <span
                        className="my-2 w-px bg-white/30"
                        aria-hidden="true"
                      />
                      <span className="flex flex-1 flex-wrap items-center justify-between gap-2 py-3 pr-4">
                        <span className="flex flex-col">
                          <span className="text-sm font-semibold">
                            {e.nombre}
                          </span>
                          <span className="text-xs text-white/80">
                            {e.fecha}
                            {e.ubicacion ? ` · ${e.ubicacion}` : ""}
                          </span>
                        </span>
                        <EstadoBadge code={e.estado} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {showBanner && <AyudaCard marca={marca} />}
    </div>
  )
}

function FiltroMultiple<T extends string>({
  id,
  label,
  opciones,
  value,
  onChange,
}: {
  id: string
  label: string
  opciones: readonly { value: T; label: string }[]
  value: T[]
  onChange: (v: T[]) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onDown(ev: MouseEvent) {
      if (ref.current && !ref.current.contains(ev.target as Node)) setOpen(false)
    }
    function onKey(ev: KeyboardEvent) {
      if (ev.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const todas = value.length === opciones.length
  const elegidas = opciones.filter((o) => value.includes(o.value))
  const resumen = todas
    ? "Todas"
    : value.length === 0
      ? "Ninguna"
      : elegidas.length > 2
        ? `${elegidas.length} seleccionadas`
        : elegidas.map((o) => o.label).join(", ")
  const labelId = `${id}-label`

  function toggle(l: T) {
    onChange(value.includes(l) ? value.filter((x) => x !== l) : [...value, l])
  }

  const opcion =
    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-popover-foreground hover:bg-muted"
  const caja = (on: boolean) =>
    `flex size-4 shrink-0 items-center justify-center rounded border ${
      on ? "border-fyo bg-fyo text-white" : "border-border"
    }`

  return (
    <div ref={ref} className="relative flex flex-col gap-1">
      <span
        id={labelId}
        className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
      >
        {label}
      </span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 min-w-44 max-w-64 items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus:border-fyo focus:ring-2 focus:ring-fyo/20"
      >
        <span className="truncate">{resumen}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-labelledby={labelId}
          className="absolute left-0 top-full z-20 mt-1 flex max-h-72 w-56 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-lg"
        >
          <button
            type="button"
            role="option"
            aria-selected={todas}
            onClick={() => onChange(todas ? [] : opciones.map((o) => o.value))}
            className={opcion}
          >
            <span className={caja(todas)}>
              {todas && <Check className="size-3" aria-hidden="true" />}
            </span>
            Todas
          </button>
          {opciones.map((l) => {
            const on = value.includes(l.value)
            return (
              <button
                key={l.value}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => toggle(l.value)}
                className={opcion}
              >
                <span className={caja(on)}>
                  {on && <Check className="size-3" aria-hidden="true" />}
                </span>
                {l.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function FiltroSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  children: React.ReactNode
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 min-w-36 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus:border-fyo focus:ring-2 focus:ring-fyo/20 [&>option]:bg-popover [&>option]:text-popover-foreground"
      >
        {children}
      </select>
    </label>
  )
}
