"use client"

import { useState } from "react"
import Image from "next/image"
import { Dialog, DialogContent, DialogClose } from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { EmpresaSwitch } from "@/components/evento/empresa-switch"
import { PanelMarketingPreview } from "@/components/encuesta/panel-marketing-preview"
import {
  participacionDe,
  comunicacionDe,
  tiposParticipacionDe,
  costosDe,
  contactoDe,
  tieneInfoDe,
  eventoRealizado,
  type Evento,
} from "@/lib/eventos-data"
import {
  CATEGORIAS,
  catMeta,
  estadoMeta,
  PARTICIPACION_OPCIONES,
  costoLabel,
  costoDesc,
  esWebinarSinDetalle,
  empresasDeEvento,
  type Empresa,
} from "@/lib/constants"
import { formatARS } from "@/lib/format"
import {
  X,
  CalendarPlus,
  CalendarCheck,
  Globe,
  FolderOpen,
  ClipboardList,
  Users,
  UserPlus,
  Mail,
  MapPin,
  Clock,
  CalendarDays,
  CircleDot,
  Check,
  ExternalLink,
} from "lucide-react"

const EMPRESA_LABEL: Record<Empresa, string> = { fyo: "fyo", amauta: "Amauta" }

function outlookUrl(e: Evento): string {
  if (e.outlookLink) return e.outlookLink
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: e.nombre,
    location: e.ubicacion || "",
  })
  if (e.fechaInicio) {
    const horaIni = e.horaInicio || "09:00"
    const horaFin = e.horaFin || "18:00"
    const fin = e.fechaFin || e.fechaInicio
    params.set("startdt", `${e.fechaInicio}T${horaIni}:00`)
    params.set("enddt", `${fin}T${horaFin}:00`)
  }
  return `https://outlook.office.com/calendar/0/deeplink/compose?${params.toString()}`
}

export function EventoModal({
  evento,
  onClose,
  puedeVerCostos,
  marca = "fyo",
}: {
  evento: Evento | null
  onClose: () => void
  puedeVerCostos: boolean
  marca?: Empresa
}) {
  if (!evento) return null
  return (
    <EventoModalContenido
      key={evento.id}
      evento={evento}
      onClose={onClose}
      puedeVerCostos={puedeVerCostos}
      marca={marca}
    />
  )
}

function EventoModalContenido({
  evento,
  onClose,
  puedeVerCostos,
  marca,
}: {
  evento: Evento
  onClose: () => void
  puedeVerCostos: boolean
  marca: Empresa
}) {
  const meta = catMeta(evento.primaryCat)
  const est = estadoMeta(evento.estado)
  const esWebinar = esWebinarSinDetalle(evento)
  const realizado = eventoRealizado(evento)

  // Cualquiera puede alternar fyo / Amauta; arranca en la empresa del usuario.
  const [vistaElegida, setVista] = useState<Empresa>(marca)
  // El switch solo existe si en el admin se tildaron ambas empresas;
  // si el evento es de una sola, se muestra siempre esa.
  const empresasCargadas = empresasDeEvento(evento)
  const ambasEmpresas = empresasCargadas.includes("fyo") && empresasCargadas.includes("amauta")
  const vista: Empresa = ambasEmpresas
    ? vistaElegida
    : (empresasCargadas[0] ?? (evento.primaryCat === "amauta" ? "amauta" : marca))
  const conInfo = (e: Empresa) =>
    empresasDeEvento(evento).includes(e) && tieneInfoDe(evento, e, puedeVerCostos)
  const otra: Empresa = vista === "fyo" ? "amauta" : "fyo"
  // Si la empresa elegida no tiene nada cargado, se muestra lo que haya de la otra.
  const vistaEfectiva: Empresa = !conInfo(vista) && conInfo(otra) ? otra : vista

  const textoPart = participacionDe(evento, vistaEfectiva)
  const tiposPart = !esWebinar ? tiposParticipacionDe(evento, vistaEfectiva) : []
  const tiposVisibles = PARTICIPACION_OPCIONES.filter((op) => tiposPart.includes(op))
  const costos = costosDe(evento, vistaEfectiva)
  const contacto = contactoDe(evento, vistaEfectiva)

  const hasParticipacion = !!textoPart || tiposVisibles.length > 0
  const comunic = comunicacionDe(evento, vistaEfectiva)
  const carpetaDifusion = comunic.carpeta || evento.spLink || ""
  const hasComunicacion = !!carpetaDifusion
  const hasLeads = !!(evento.formsLink || evento.powerBiLink)
  const hasCostos = puedeVerCostos && costos.total > 0

  const [tabElegida, setTab] = useState("evento")
  const disponibles: Record<string, boolean> = {
    evento: true,
    participacion: hasParticipacion,
    comunicacion: hasComunicacion,
    leads: hasLeads,
    costos: hasCostos,
    feedback: realizado,
  }
  const tab = disponibles[tabElegida] ? tabElegida : "evento"
  const vistaLabel = EMPRESA_LABEL[vistaEfectiva]
  const empresas = new Set<Empresa>(empresasDeEvento(evento))
  if (evento.primaryCat === "amauta" || evento.cats.includes("amauta")) empresas.add("amauta")
  const compartido = empresas.has("fyo") && empresas.has("amauta")
  // El color sigue a la empresa elegida en el switch, aunque se muestre info de la otra.
  const usaTemaAmauta = evento.primaryCat === "amauta" || (empresas.has("amauta") && vista === "amauta")
  const tema = usaTemaAmauta ? catMeta("amauta") : meta
  const imagenHeader =
    compartido && vista === "amauta"
      ? { src: "/images/categorias/amauta-campo.jpg", pos: "center 60%" }
      : meta.imagen
        ? { src: meta.imagen, pos: meta.imagenPos ?? "center" }
        : null

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="block w-[calc(100%-2rem)] max-w-3xl gap-0 overflow-hidden p-0 sm:max-w-3xl"
        style={
          usaTemaAmauta
            ? ({
                "--fyo": tema.main,
                "--fyo-dark": tema.dark,
                "--fyo-light": tema.light,
              } as React.CSSProperties)
            : undefined
        }
      >
        {/* Header con gradiente de la categoría */}
        <div
          className="relative isolate overflow-hidden p-6 text-white"
          style={
            usaTemaAmauta
              ? { background: `linear-gradient(120deg, ${tema.dark} 0%, ${tema.main} 100%)` }
              : meta.imagen
                ? { backgroundColor: meta.dark }
                : { background: `linear-gradient(120deg, ${meta.dark} 0%, ${meta.main} 100%)` }
          }
        >
          {imagenHeader?.src && (
            <>
              <Image
                key={imagenHeader.src}
                src={imagenHeader.src}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 768px"
                className="-z-20 object-cover"
                style={{ objectPosition: imagenHeader.pos }}
                priority
              />
              {/* Velo para que el texto blanco se lea sobre cualquier foto */}
              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-gradient-to-r from-black/75 via-black/45 to-black/20"
              />
            </>
          )}
          <div className="absolute right-4 top-4 flex items-center gap-2">
            {ambasEmpresas && (
              <EmpresaSwitch value={vista} onChange={setVista} variant="sobreImagen" />
            )}
            <DialogClose
              className="rounded-full p-1.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
              aria-label="Cerrar"
            >
              <X className="size-5" />
            </DialogClose>
          </div>
          <h2
            className={`max-w-[85%] text-pretty text-2xl font-bold ${ambasEmpresas ? "pr-36" : "pr-8"}`}
          >
            {evento.nombre}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-white/85">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">
              <span className="size-1.5 rounded-full bg-white" />
              {est.label}
            </span>
            <span>{evento.fecha}</span>
          </div>
          {realizado ? (
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm font-semibold text-white/85 ring-1 ring-white/25">
              <CalendarCheck className="size-4" />
              Este evento ya se realizó
            </span>
          ) : (
            <a
              href={outlookUrl(evento)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold"
              style={{ color: tema.dark }}
            >
              <CalendarPlus className="size-4" />
              Agendar en Outlook
            </a>
          )}
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="gap-0">
          <div className="border-b border-border px-4 pt-3">
            <TabsList variant="line" className="h-auto w-full flex-wrap justify-start">
              <TabsTrigger value="evento" className="flex-none">Descripción</TabsTrigger>
              {hasParticipacion && (
                <TabsTrigger value="participacion" className="flex-none">
                  Participación
                </TabsTrigger>
              )}
              {hasComunicacion && (
                <TabsTrigger value="comunicacion" className="flex-none">
                  Material de difusión
                </TabsTrigger>
              )}
              {hasLeads && (
                <TabsTrigger value="leads" className="flex-none">
                  Encuentro con clientes
                </TabsTrigger>
              )}
              {hasCostos && (
                <TabsTrigger value="costos" className="flex-none">
                  Costos
                </TabsTrigger>
              )}
              {realizado && (
                <TabsTrigger value="feedback" className="flex-none">
                  Feedback
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          <div className="max-h-[65vh] overflow-y-auto p-6">
            {/* 1. EVENTO */}
            <TabsContent value="evento" className="flex flex-col gap-5">
              <Field titulo="Evento">
                {evento.descripcion ? (
                  <p className="text-sm leading-relaxed text-foreground">
                    {evento.descripcion}
                  </p>
                ) : (
                  <Locked />
                )}
              </Field>

              <Field titulo="Información">
                <div className="grid grid-cols-2 gap-3">
                  <DatoItem icon={CalendarDays} label="Fecha" value={evento.fecha} color={tema.main} />
                  <DatoItem
                    icon={Clock}
                    color={tema.main}
                    label="Horario"
                    value={
                      evento.dias.length > 1
                        ? "Ver cronograma"
                        : evento.horario || "A confirmar"
                    }
                  />
                  {!esWebinar && (
                    <DatoItem icon={MapPin} label="Ubicación" value={evento.ubicacion || "—"} color={tema.main} />
                  )}
                  <DatoItem icon={CircleDot} label="Estado" value={est.label} color={tema.main} />
                </div>
              </Field>

              {evento.dias.length > 1 && (
                <Field titulo="Cronograma">
                  <div className="divide-y divide-border rounded-lg border border-border">
                    {evento.dias.map((d, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between px-3 py-2 text-sm"
                      >
                        <span className="flex items-center gap-2 font-medium text-foreground">
                          <span className="text-xs font-semibold" style={{ color: tema.main }}>
                            {`Día ${i + 1}`}
                          </span>
                          {diaFecha(d.fecha)}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {d.horaInicio && d.horaFin
                            ? `${d.horaInicio} a ${d.horaFin} h`
                            : d.horaInicio
                              ? `Desde ${d.horaInicio} h`
                              : "A confirmar"}
                        </span>
                      </div>
                    ))}
                  </div>
                </Field>
              )}

              {!esWebinar && evento.auspiciantes && (
                <Field titulo="Sponsors confirmados">
                  <p className="text-sm leading-relaxed text-foreground">
                    {evento.auspiciantes}
                  </p>
                </Field>
              )}

              {evento.cats.length > 0 && (
                <Field titulo="Categorías">
                  <div className="flex flex-wrap gap-1.5">
                    {evento.cats.map((c) => {
                      const cm = catMeta(c)
                      return (
                        <span
                          key={c}
                          className="rounded-full px-2.5 py-1 text-xs font-semibold"
                          style={{ backgroundColor: cm.light, color: cm.dark }}
                        >
                          {cm.label}
                        </span>
                      )
                    })}
                  </div>
                </Field>
              )}

              {(contacto.nombre || contacto.email) && (
              <Field titulo={`Contacto responsable ${vistaLabel}`}>
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-10 items-center justify-center rounded-full text-sm font-semibold text-white"
                      style={{ backgroundColor: tema.main }}
                    >
                      {iniciales(contacto.nombre)}
                    </span>
                    <div className="leading-tight">
                      <p className="text-sm font-semibold text-foreground">
                        {contacto.nombre || "—"}
                      </p>
                      {contacto.cargo && (
                        <p className="text-xs text-muted-foreground">
                          {contacto.cargo}
                        </p>
                      )}
                      {contacto.email && (
                        <a
                          href={`mailto:${contacto.email}`}
                          className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                          style={{ color: tema.main }}
                        >
                          <Mail className="size-3" />
                          {contacto.email}
                        </a>
                      )}
                    </div>
                  </div>
              </Field>
              )}

              {evento.web && (
                <Field titulo="Sitio web del evento">
                  <a
                    href={evento.web}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                    style={{ backgroundColor: tema.main }}
                  >
                    <Globe className="size-4" />
                    Acceder al sitio
                  </a>
                </Field>
              )}
            </TabsContent>

            {/* 2. PARTICIPACIÓN (de la empresa elegida en el switch) */}
            {hasParticipacion && (
              <TabsContent value="participacion" className="flex flex-col gap-5">
                {textoPart && (
                  <Field titulo="Participación">
                    <p className="whitespace-pre-line rounded-lg bg-muted p-3 text-sm leading-relaxed text-foreground">
                      {textoPart}
                    </p>
                  </Field>
                )}
                {tiposVisibles.length > 0 && (
                  <Field titulo="Tipo de participación">
                    <div className="flex flex-wrap gap-2">
                      {tiposVisibles.map((op) => (
                        <span
                          key={op}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white"
                          style={{ backgroundColor: tema.main }}
                        >
                          <Check className="size-3.5" />
                          {op}
                        </span>
                      ))}
                    </div>
                  </Field>
                )}
              </TabsContent>
            )}

            {/* 3. COMUNICACIÓN */}
            <TabsContent value="comunicacion" className="flex flex-col gap-3">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Encontrá todo el material para difundir con tus clientes en esta carpeta.
              </p>
              {hasComunicacion ? (
                <ComunicacionBtn icon={FolderOpen} label="Abrir carpeta" href={carpetaDifusion} />
              ) : (
                <div
                  aria-disabled="true"
                  className="flex flex-col items-center gap-2 rounded-lg border border-border p-5 opacity-60"
                >
                  <FolderOpen className="size-6 text-fyo" />
                  <span className="text-sm font-semibold text-foreground">Abrir carpeta</span>
                  <span className="text-xs text-muted-foreground">
                    Todavía no se cargó el material de este evento
                  </span>
                </div>
              )}
            </TabsContent>

            {/* 4. ENCUESTA · CLIENTES · LEADS */}
            {hasLeads && (
              <TabsContent value="leads" className="flex flex-col gap-3">
                <RecursoBloque
                  icon={ClipboardList}
                  titulo="Encuesta del evento"
                  desc="Formulario de satisfacción y feedback de los asistentes."
                  accion="Abrir en Microsoft Forms"
                  href={evento.formsLink}
                />
                <RecursoBloque
                  icon={Users}
                  titulo="Encuentros con Clientes"
                  desc="Reporte de reuniones y encuentros registrados durante el evento."
                  accion="Ver reporte en Power BI"
                  href={evento.powerBiLink}
                />
                <RecursoBloque
                  icon={UserPlus}
                  titulo="Leads"
                  desc="Tablero de leads y contactos generados en el evento."
                  accion="Ver tablero en Power BI"
                  href={evento.powerBiLink}
                />
              </TabsContent>
            )}

            {/* 5. COSTOS (de la empresa elegida en el switch) */}
            {hasCostos && costos && (
              <TabsContent value="costos" className="flex flex-col gap-5">
                <CostoSeccion titulo="Costos Directos" valores={costos.detalle.directos} />
                <CostoSeccion titulo="Costos Indirectos" valores={costos.detalle.indirectos} />
                <div className="mt-6 flex flex-col gap-2 border-t border-border pt-6">
                  <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                    <span className="text-sm text-muted-foreground">Total directo</span>
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {costos.directo > 0 ? formatARS(costos.directo) : "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                    <span className="text-sm text-muted-foreground">Total indirecto</span>
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {costos.indirecto > 0 ? formatARS(costos.indirecto) : "-"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-fyo px-4 py-3 text-white">
                  <span className="text-sm font-semibold">{`Total ${vistaLabel}`}</span>
                  <span className="text-lg font-bold tabular-nums">
                    {formatARS(costos.total)}
                  </span>
                </div>
              </TabsContent>
            )}

            {/* 6. FEEDBACK (preview con datos de ejemplo) */}
            <TabsContent value="feedback">
                <PanelMarketingPreview
                  embebido
                  evento={{
                    id: evento.id,
                    nombre: evento.nombre,
                    fechaFin: evento.dias.at(-1)?.fecha || evento.fechaFin || evento.fechaInicio || "",
                    fechaInicio: evento.dias[0]?.fecha || evento.fechaInicio || "",
                    ejercicio: evento.ejercicio,
                    tipo: CATEGORIAS[evento.primaryCat]?.label ?? "",
                    costoDirecto: evento.costoDirecto,
                    costoIndirecto: evento.costoIndirecto,
                  }}
                />
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

// ── Subcomponentes ────────────────���─────────────────────────���──────────────

function iniciales(nombre: string): string {
  const parts = nombre.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "—"
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase()
}

const MES_ES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

// "2025-10-04" → "4 Oct 2025"
function diaFecha(iso: string): string {
  if (!iso) return "—"
  const [y, m, d] = iso.split("-").map(Number)
  if (!y || !m || !d) return iso
  return `${d} ${MES_ES[m - 1]} ${y}`
}

function Field({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {titulo}
      </p>
      {children}
    </div>
  )
}

function DatoItem({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType
  label: string
  value: string
  color: string
}) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-border p-2.5">
      <Icon className="mt-0.5 size-4 shrink-0" style={{ color }} />
      <div className="leading-tight">
        <p className="text-[11px] font-medium uppercase text-muted-foreground">
          {label}
        </p>
        <p className="text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  )
}

function Locked(_: { mensaje?: string; lines?: number }) {
  return <p className="text-sm italic text-muted-foreground">Pendiente de carga</p>
}

function ComunicacionBtn({
  icon: Icon,
  label,
  href,
}: {
  icon: React.ElementType
  label: string
  href?: string
}) {
  const inner = (
    <>
      <Icon className="size-6 text-fyo" />
      <span className="text-sm font-semibold text-foreground">{label}</span>
    </>
  )
  if (!href) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-border p-5">
        {inner}
      </div>
    )
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex flex-col items-center gap-2 rounded-lg border border-border p-5 transition-colors hover:border-fyo hover:bg-fyo-light/40"
    >
      {inner}
    </a>
  )
}

function RecursoBloque({
  icon: Icon,
  titulo,
  desc,
  accion,
  href,
}: {
  icon: React.ElementType
  titulo: string
  desc: string
  accion: string
  href?: string
}) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-border p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fyo-light text-fyo-dark">
        <Icon className="size-5" />
      </span>
      <div className="flex-1">
        <p className="text-sm font-semibold text-foreground">{titulo}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-fyo px-3 py-1.5 text-xs font-semibold text-white hover:bg-fyo-dark"
        >
          <ExternalLink className="size-3.5" />
          {accion}
        </a>
      ) : (
        <span className="inline-flex shrink-0 items-center justify-center rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground">
          Pendiente de carga
        </span>
      )}
    </div>
  )
}

function CostoSeccion({
  titulo,
  valores,
}: {
  titulo: string
  valores: Record<string, number>
}) {
  // Solo mostramos las líneas con un costo asignado (> 0). El label se busca
  // en el diccionario maestro para soportar cualquier esquema de categoría.
  const conCosto = Object.entries(valores).filter(([, v]) => (v ?? 0) > 0)
  if (conCosto.length === 0) return null
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {titulo}
      </p>
      <div className="divide-y divide-border rounded-lg border border-border">
        {conCosto.map(([key, valor]) => (
          <div
            key={key}
            className="group relative flex items-start justify-between gap-4 px-3 py-2 text-sm"
          >
            <span className="flex min-w-0 items-start gap-1.5 text-pretty text-foreground">
              <span className="min-w-0">{costoLabel(key)}</span>
              <span
                className="mt-0.5 shrink-0 cursor-help text-muted-foreground"
                tabIndex={0}
                aria-label={costoDesc(key)}
              >
                <CircleDot className="size-3.5" />
              </span>
              {/* Tooltip: se abre hacia abajo para que no lo corte el borde superior del bloque */}
              <span className="pointer-events-none absolute left-3 right-3 top-full z-20 mt-1 hidden max-w-sm whitespace-normal rounded-md bg-foreground px-2.5 py-1.5 text-xs leading-snug text-background shadow-md group-hover:block group-focus-within:block">
                {costoDesc(key)}
              </span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-foreground">
              {formatARS(valor)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
