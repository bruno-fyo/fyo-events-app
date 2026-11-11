"use client"

import { useMemo, useState, useTransition } from "react"
import useSWR from "swr"
import { FileSpreadsheet, Loader2, Mail, Plus, Send, Trash2, Users, X } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { eventosDeCategoria, type Evento } from "@/lib/eventos-data"
import { NAV } from "@/lib/constants"
import { iniciarLoginMicrosoft } from "@/lib/auth/login-microsoft"
import {
  getEstadoInvitacion,
  enviarInvitacion,
  type EstadoInvitacion,
} from "@/app/actions/invitaciones"
import {
  COLABORADOR_VACIO,
  COLUMNAS_CONFIRMADOS,
  CONFIRMADO_VACIO,
  buildInvitacionHtml,
  claveConfirmado,
  introPorDefecto,
  linksInvitacion,
  type Colaborador,
  type Confirmado,
  type TipoInvitacion,
} from "@/lib/invitacion-html"
import type { MarcaAgenda } from "@/lib/agenda-html"
import type { LecturaListado } from "@/lib/invitados-excel"

const EMAIL_CORPORATIVO = /^[^\s@]+@(fyo\.com|amauta\.ag)$/i
const SELECT =
  "h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-fyo"

type Fila = Confirmado & { id: string; cruzado: boolean }

let seq = 0
const conId = (c: Confirmado, cruzado = true): Fila => ({ ...c, cruzado, id: `c${++seq}` })

type FilaColaborador = Colaborador & { id: string }
const conIdColab = (c: Colaborador): FilaColaborador => ({ ...c, id: `k${++seq}` })

export function InvitacionModal({
  open,
  onOpenChange,
  eventos,
  marca,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  eventos: Evento[]
  marca: MarcaAgenda
}) {
  const proximos = useMemo(() => {
    const hoy = new Date().toISOString().slice(0, 10)
    return eventos
      .filter((e) => e.estado !== "no" && (e.fechaFin || e.fechaInicio || "9999") >= hoy)
      .sort((a, b) => (a.fechaInicio ?? "").localeCompare(b.fechaInicio ?? ""))
  }, [eventos])
  const categorias = useMemo(
    () =>
      NAV.flatMap((g) => g.items)
        .filter((item) => item.kind === "category")
        .map((item) => ({ id: item.id, label: item.label, cantidad: eventosDeCategoria(proximos, item.id).length }))
        .filter((c) => c.cantidad > 0)
        .sort((a, b) => a.label.localeCompare(b.label, "es")),
    [proximos],
  )
  const [categoriaId, setCategoriaId] = useState("")
  const eventosCategoria = useMemo(
    () => (categoriaId ? eventosDeCategoria(proximos, categoriaId) : []),
    [proximos, categoriaId],
  )
  const [eventoId, setEventoId] = useState<number | null>(null)
  const evento = eventosCategoria.find((e) => e.id === eventoId) ?? null

  const { data, isLoading, mutate } = useSWR(
    open && evento ? ["invitacion", evento.id] : null,
    ([, id]) => getEstadoInvitacion(id as number),
    { revalidateOnFocus: false },
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[4vh] right-0 left-0 mx-auto max-h-[92vh] flex translate-x-0 translate-y-0 flex-col gap-0 overflow-clip p-0 sm:max-w-5xl">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
          <DialogTitle className="flex items-center gap-2 font-heading text-lg">
            <Users className="size-5 text-fyo" aria-hidden="true" />
            Invitación a clientes
          </DialogTitle>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-6">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Categoría</span>
              <select
                value={categoriaId}
                onChange={(e) => {
                  setCategoriaId(e.target.value)
                  setEventoId(null)
                }}
                className={SELECT}
              >
                <option value="">Elegí una categoría…</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.cantidad})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Evento</span>
              <select
                value={eventoId ?? ""}
                onChange={(e) => setEventoId(e.target.value ? Number(e.target.value) : null)}
                disabled={!categoriaId}
                className={`${SELECT} disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <option value="">{categoriaId ? "Elegí un evento…" : "Primero elegí la categoría"}</option>
                {eventosCategoria.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre} · {e.fecha}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!evento ? (
            <p className="py-10 text-center text-sm text-fyo-gray">
              Elegí el evento para armar el mail a los comerciales.
            </p>
          ) : isLoading || !data ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-fyo-gray">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Cargando…
            </div>
          ) : !data.ok ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {data.error}
            </p>
          ) : (
            <InvitacionEditor
              key={`${evento.id}-${data.envios.length}`}
              evento={evento}
              marca={marca}
              estado={data}
              onEnviado={() => mutate()}
              onCerrar={() => onOpenChange(false)}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

const TIMEOUT_LECTURA_MS = 45_000

// Lee el Excel en un Web Worker para que un archivo pesado no congele la pantalla.
// Si el navegador no permite workers, cae a leerlo en el hilo principal.
async function leerListadoEnSegundoPlano(datos: ArrayBuffer): Promise<LecturaListado> {
  let worker: Worker
  try {
    worker = new Worker(new URL("../../lib/invitados-excel.worker.ts", import.meta.url), { type: "module" })
  } catch {
    const { confirmadosDelListado } = await import("@/lib/invitados-excel")
    return confirmadosDelListado(datos)
  }
  return new Promise<LecturaListado>((resolve, reject) => {
    const timer = setTimeout(() => {
      worker.terminate()
      reject(new Error("timeout"))
    }, TIMEOUT_LECTURA_MS)
    worker.onmessage = (e: MessageEvent<{ ok: true; lectura: LecturaListado } | { ok: false; error: string }>) => {
      clearTimeout(timer)
      worker.terminate()
      if (e.data.ok) resolve(e.data.lectura)
      else reject(new Error(e.data.error))
    }
    worker.onerror = (e) => {
      clearTimeout(timer)
      worker.terminate()
      reject(new Error(e.message || "worker"))
    }
    worker.postMessage(datos, [datos])
  })
}

const NOTA_POR_DEFECTO = "El año pasado algunos clientes nos sugirieron el horario; lo tuvimos en cuenta."

function InvitacionEditor({
  evento,
  marca,
  estado,
  onEnviado,
  onCerrar,
}: {
  evento: Evento
  marca: MarcaAgenda
  estado: Extract<EstadoInvitacion, { ok: true }>
  onEnviado: () => void
  onCerrar: () => void
}) {
  const hayPrevio = estado.envios.length > 0
  const [tipo, setTipo] = useState<TipoInvitacion>(hayPrevio ? "actualizacion" : "primer")
  const [intro, setIntro] = useState(() => introPorDefecto(hayPrevio ? "actualizacion" : "primer", evento))
  const [nota, setNota] = useState(hayPrevio ? "" : NOTA_POR_DEFECTO)
  const [para, setPara] = useState<string[]>(estado.ultimo?.para ?? [])
  const [cc, setCc] = useState<string[]>(estado.ultimo?.cc ?? [])
  const [filas, setFilas] = useState<Fila[]>(() => (estado.ultimo?.confirmados ?? []).map((c) => conId(c)))
  const [colaboradores, setColaboradores] = useState<FilaColaborador[]>([])
  const [responsableComercial, setResponsableComercial] = useState(estado.ultimo?.responsableComercial ?? "")
  const [cargando, setCargando] = useState(false)
  const [avisoCarga, setAvisoCarga] = useState<{ ok: boolean; texto: string; reconectar?: boolean } | null>(null)
  const [enviando, startEnvio] = useTransition()
  const [accion, setAccion] = useState<"prueba" | "envio" | null>(null)
  const [resultado, setResultado] = useState<{
    ok: boolean
    mensaje: string
    reconectar?: boolean
  } | null>(null)

  const links = linksInvitacion(evento, marca)
  const anteriores = useMemo(
    () => new Set((estado.ultimo?.confirmados ?? []).map(claveConfirmado)),
    [estado.ultimo],
  )

  const previewHtml = useMemo(
    () =>
      buildInvitacionHtml({
        evento,
        marca,
        tipo,
        intro,
        nota,
        responsableComercial,
        vistaPrevia: true,
        confirmados: filas.map((f) => ({
          ...f,
          nuevo: tipo !== "primer" && !anteriores.has(claveConfirmado(f)),
        })),
        colaboradores: colaboradores.map(({ id: _id, ...c }) => c),
      }).html,
    [evento, marca, tipo, intro, nota, responsableComercial, filas, anteriores, colaboradores],
  )

  function aplicarLectura(
    confirmados: Confirmado[],
    colabs: Colaborador[],
    totalInvitados: number,
    tieneConfirmacion: boolean,
  ) {
    if (!tieneConfirmacion) {
      setAvisoCarga({ ok: false, texto: "No encontramos la columna “Confirmación” en el Excel." })
      return
    }
    setFilas(confirmados.map((c) => conId(c)))
    setColaboradores(colabs.map(conIdColab))
    setAvisoCarga({
      ok: true,
      texto: `Se cargaron ${confirmados.length} clientes confirmados (con “Si”) de ${totalInvitados} invitados${
        colabs.length ? ` y ${colabs.length} ${colabs.length === 1 ? "colaborador" : "colaboradores"}` : ""
      }.`,
    })
  }

  function editarColab(id: string, cambios: Partial<Colaborador>) {
    setColaboradores((prev) => prev.map((c) => (c.id === id ? { ...c, ...cambios } : c)))
  }

  function cambiarTipo(t: TipoInvitacion) {
    setTipo(t)
    setIntro(introPorDefecto(t, evento))
    if (t === "confirmados") setNota("")
    else if (t === "primer" && !nota.trim()) setNota(NOTA_POR_DEFECTO)
    setResultado(null)
  }

  async function leerArchivo(file: File) {
    setCargando(true)
    setAvisoCarga(null)
    setFilas([])
    setColaboradores([])
    try {
      const r = await leerListadoEnSegundoPlano(await file.arrayBuffer())
      aplicarLectura(r.confirmados, r.colaboradores, r.totalInvitados, r.tieneConfirmacion)
    } catch (err) {
      console.error("[invitacion] error leyendo Excel:", err)
      setAvisoCarga({
        ok: false,
        texto:
          err instanceof Error && err.message === "timeout"
            ? "El archivo tardó demasiado en leerse. Guardalo de nuevo como .xlsx (Archivo › Guardar como) y volvé a subirlo."
            : "No pudimos leer el archivo. Probá con el .xlsx descargado.",
      })
    } finally {
      setCargando(false)
    }
  }

  function editar(id: string, key: keyof Confirmado, valor: string) {
    setFilas((prev) => prev.map((f) => (f.id === id ? { ...f, [key]: valor } : f)))
  }

  function enviar(prueba: boolean) {
    setResultado(null)
    setAccion(prueba ? "prueba" : "envio")
    startEnvio(async () => {
      const res = await enviarInvitacion({
        eventoId: evento.id,
        tipo,
        intro,
        nota,
        responsableComercial,
        confirmados: filas.map(({ id: _id, cruzado: _c, ...c }) => c),
        colaboradores: colaboradores.map(({ id: _id, ...c }) => c),
        para,
        cc,
        prueba,
      })
      if (!res.ok) {
        setResultado({ ok: false, mensaje: res.error, reconectar: res.reconectar })
        return
      }
      setResultado({
        ok: true,
        mensaje: res.prueba
          ? "Te mandamos la prueba a tu mail."
          : `Listo, se envió a ${res.destinatarios} ${res.destinatarios === 1 ? "persona" : "personas"}${
              res.enHilo ? " como respuesta en el mismo hilo" : ""
            }.`,
      })
      if (!res.prueba) onEnviado()
    })
  }

  const listo = para.length > 0 && !enviando

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium text-foreground">Tipo de envío</legend>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["primer", "Primer envío", "Abre la cadena de mails"],
                ["actualizacion", "Actualización", "Las veces que quieras"],
                ["confirmados", "Confirmados", "Listado final, sin links para invitar"],
              ] as const
            ).map(([valor, titulo, desc]) => (
              <label
                key={valor}
                className={`flex cursor-pointer flex-col rounded-lg border px-3 py-2 text-sm transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 ${
                  tipo === valor ? "border-fyo bg-fyo/10" : "border-border bg-card"
                }`}
              >
                <input
                  type="radio"
                  name="tipo-envio"
                  value={valor}
                  checked={tipo === valor}

                  onChange={() => cambiarTipo(valor)}
                  className="sr-only"
                />
                <span className="font-medium text-foreground">{titulo}</span>
                <span className="text-xs text-fyo-gray">{desc}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
          <p className="mb-2 font-medium text-foreground">Datos que toma del evento</p>
          <ul className="flex flex-col gap-1 text-fyo-gray">
            <li>Excel de invitados: {links.invitados ? "cargado" : <Falta texto="falta cargarlo en Comunicaciones" />}</li>
            <li>Flyer y forms: {links.flyer ? "carpeta de Comunicaciones" : <Falta texto="sin carpeta en Comunicaciones" />}</li>
          </ul>
          {tipo === "confirmados" && (
            <p className="mt-2 text-xs text-fyo-gray">
              En el envío de confirmados no van el listado de invitados, el flyer ni la frase para sumar a alguien más: es la versión final.
            </p>
          )}
        </div>

        <CasillasInput id="inv-para" label="Para" valores={para} onChange={setPara} />
        <CasillasInput id="inv-cc" label="CC" opcional valores={cc} onChange={setCc} />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="inv-intro" className="text-sm font-medium">
            Texto inicial
          </label>
          <Textarea id="inv-intro" rows={3} value={intro} onChange={(e) => setIntro(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="inv-nota" className="text-sm font-medium">
            Nota destacada <span className="font-normal text-muted-foreground">(opcional)</span>
          </label>
          <Textarea id="inv-nota" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="inv-resp" className="text-sm font-medium">
            Responsable comercial del evento
          </label>
          <Input
            id="inv-resp"
            value={responsableComercial}
            onChange={(e) => setResponsableComercial(e.target.value)}
            placeholder="Ej: Alejandro Ibarra"
          />
          <p className="text-xs text-fyo-gray">
            Sale en los datos del evento y, en el primer envío y las actualizaciones, en “Si desean sumar a alguien más…”.
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <p className="text-sm font-medium text-foreground">Confirmados desde el Excel de invitados</p>
          <p className="text-xs text-fyo-gray">
            Descargá el Excel de invitados y subilo acá: trae solo las filas con “Si” en la columna Confirmación.
            Reemplaza la tabla de abajo.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <label
              className={`relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-fyo px-4 text-sm font-medium text-fyo transition-colors hover:bg-fyo/10 focus-within:ring-2 focus-within:ring-fyo ${
                cargando ? "pointer-events-none opacity-60" : ""
              }`}
            >
              {cargando ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileSpreadsheet className="size-4" aria-hidden="true" />
              )}
              {filas.length ? "Subir Excel actualizado" : "Subir Excel descargado"}
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ""
                  if (f) leerArchivo(f)
                }}
              />
            </label>
          </div>
          {avisoCarga && (
            <p role="status" className={`text-sm ${avisoCarga.ok ? "text-foreground" : "text-destructive"}`}>
              {avisoCarga.texto}
              {avisoCarga.reconectar && (
                <>
                  {" "}
                  <button
                    type="button"
                    onClick={() => iniciarLoginMicrosoft()}
                    className="font-semibold underline underline-offset-2"
                  >
                    Reconectar
                  </button>
                </>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <span className="text-sm font-medium text-foreground">Vista previa</span>
        <iframe
          title="Vista previa del mail"
          srcDoc={previewHtml}
          sandbox=""
          className="h-[560px] w-full rounded-xl border border-border bg-white"
        />
      </div>

      <div className="flex flex-col gap-2 lg:col-span-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">
            Confirmados <span className="font-normal text-fyo-gray">({filas.length})</span>
          </span>
          <button
            type="button"
            onClick={() => setFilas((prev) => [...prev, conId({ ...CONFIRMADO_VACIO })])}
            className="flex items-center gap-1 text-sm font-medium text-fyo hover:underline"
          >
            <Plus className="size-4" aria-hidden="true" /> Agregar fila
          </button>
        </div>
        <div className="max-h-[420px] overflow-auto rounded-xl border border-border">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="sticky top-0 z-10 bg-muted text-left text-xs text-fyo-gray">
              <tr>
                {COLUMNAS_CONFIRMADOS.map((c) => (
                  <th key={c.key} className="px-2 py-2 font-medium">{c.label}</th>
                ))}
                <th className="w-10"><span className="sr-only">Quitar</span></th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNAS_CONFIRMADOS.length + 1} className="px-3 py-6 text-center text-fyo-gray">
                    Todavía no hay confirmados. Traelos desde el Excel o agregá filas a mano.
                  </td>
                </tr>
              ) : (
                filas.map((f) => {
                  const nuevo = tipo !== "primer" && !anteriores.has(claveConfirmado(f))
                  return (
                    <tr key={f.id} className={`border-t border-border ${!f.cruzado ? "bg-destructive/5" : nuevo ? "bg-fyo/5" : ""}`}>
                      {COLUMNAS_CONFIRMADOS.map((c) => (
                        <td key={c.key} className="p-1">
                          <Input
                            aria-label={c.label}
                            value={f[c.key]}
                            onChange={(e) => editar(f.id, c.key, e.target.value)}
                            className="h-8 border-transparent bg-transparent px-1.5 text-sm hover:border-border focus-visible:border-border"
                          />
                        </td>
                      ))}
                      <td className="p-1 text-center">
                        <button
                          type="button"
                          onClick={() => setFilas((prev) => prev.filter((x) => x.id !== f.id))}
                          aria-label={`Quitar ${f.nombre || f.grupo || "fila"}`}
                          className="rounded-md p-1.5 text-fyo-gray hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-fyo-gray">
          En verde: nuevos desde el último envío (salen con la marca NUEVO).
        </p>
      </div>

      <div className="flex flex-col gap-2 lg:col-span-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">
            Colaboradores confirmados <span className="font-normal text-fyo-gray">({colaboradores.length})</span>
          </span>
          <button
            type="button"
            onClick={() => setColaboradores((prev) => [...prev, conIdColab({ ...COLABORADOR_VACIO })])}
            className="flex items-center gap-1 text-sm font-medium text-fyo hover:underline"
          >
            <Plus className="size-4" aria-hidden="true" /> Agregar fila
          </button>
        </div>
        <div className="max-h-[320px] overflow-auto rounded-xl border border-border">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="sticky top-0 z-10 bg-muted text-left text-xs text-fyo-gray">
              <tr>
                <th className="px-2 py-2 font-medium">Área</th>
                <th className="px-2 py-2 font-medium">Nombre y apellido</th>
                <th className="w-24 px-2 py-2 text-center font-medium">Disertante</th>
                <th className="w-10"><span className="sr-only">Quitar</span></th>
              </tr>
            </thead>
            <tbody>
              {colaboradores.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-fyo-gray">
                    Se cargan desde la pestaña “fyo” del Excel de invitados, o agregalos a mano.
                  </td>
                </tr>
              ) : (
                colaboradores.map((c) => (
                  <tr key={c.id} className="border-t border-border">
                    <td className="p-1">
                      <Input
                        aria-label="Área"
                        value={c.area}
                        onChange={(e) => editarColab(c.id, { area: e.target.value })}
                        className="h-8 border-transparent bg-transparent px-1.5 text-sm hover:border-border focus-visible:border-border"
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        aria-label="Nombre y apellido"
                        value={c.nombre}
                        onChange={(e) => editarColab(c.id, { nombre: e.target.value })}
                        className="h-8 border-transparent bg-transparent px-1.5 text-sm hover:border-border focus-visible:border-border"
                      />
                    </td>
                    <td className="p-1 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${c.nombre || "Colaborador"} es disertante`}
                        checked={c.disertante}
                        onChange={(e) => editarColab(c.id, { disertante: e.target.checked })}
                        className="size-4 accent-fyo"
                      />
                    </td>
                    <td className="p-1 text-center">
                      <button
                        type="button"
                        onClick={() => setColaboradores((prev) => prev.filter((x) => x.id !== c.id))}
                        aria-label={`Quitar ${c.nombre || "fila"}`}
                        className="rounded-md p-1.5 text-fyo-gray hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-fyo-gray">En el mail sale una X en la columna Disertante.</p>
      </div>

      {resultado && (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm lg:col-span-2 ${
            resultado.ok ? "bg-fyo/10 text-fyo" : "bg-destructive/10 text-destructive"
          }`}
        >
          {resultado.mensaje}
          {resultado.reconectar && (
            <>
              {" "}
              <button
                type="button"
                onClick={() => iniciarLoginMicrosoft()}
                className="font-semibold underline underline-offset-2"
              >
                Reconectar
              </button>
            </>
          )}
        </p>
      )}

      {estado.sinScript && (
        <p role="note" className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300 lg:col-span-2">
          Modo prueba: todavía no se corrió el script 012. Podés armar el mail y mandarte una prueba a tu casilla; el envío a los comerciales se habilita cuando esté el script.
        </p>
      )}

      {hayPrevio && (
        <div className="text-xs text-fyo-gray lg:col-span-2">
          Último envío: {new Date(estado.envios[0].enviadoAt).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}{" "}
          por {estado.envios[0].enviadoPor} · {estado.envios.length} {estado.envios.length === 1 ? "envío" : "envíos"} en total
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2 lg:col-span-2">
        <Button variant="outline" onClick={onCerrar} className="rounded-lg">
          Cerrar
        </Button>
        <Button
          variant="outline"
          onClick={() => enviar(true)}
          disabled={enviando}
          className="gap-2 rounded-lg border-fyo text-fyo hover:bg-fyo/10"
        >
          {enviando && accion === "prueba" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Mail className="size-4" aria-hidden="true" />}
          Enviarme una prueba
        </Button>
        <Button onClick={() => enviar(false)} disabled={!listo || estado.sinScript} className="gap-2 rounded-lg bg-fyo text-white hover:bg-fyo-dark">
          {enviando && accion === "envio" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
          {tipo === "actualizacion" ? "Enviar actualización" : tipo === "confirmados" ? "Enviar confirmados" : "Enviar"}
        </Button>
      </div>
    </div>
  )
}

function Falta({ texto }: { texto: string }) {
  return <span className="text-destructive">{texto}</span>
}

function ArchivoInput({
  id,
  label,
  opcional,
  archivo,
  onChange,
}: {
  id: string
  label: string
  opcional?: boolean
  archivo: File | null
  onChange: (f: File | null) => void
}) {
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <label htmlFor={id} className="font-medium text-foreground">
        {label} {opcional && <span className="font-normal text-muted-foreground">(opcional)</span>}
      </label>
      <div className="flex items-center gap-2">
        <label
          htmlFor={id}
          className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-fyo-gray hover:border-fyo hover:text-fyo"
        >
          <FileSpreadsheet className="size-4" aria-hidden="true" />
          <span className="max-w-64 truncate">{archivo ? archivo.name : "Elegir .xlsx"}</span>
        </label>
        {archivo && (
          <button type="button" onClick={() => onChange(null)} aria-label="Quitar archivo" className="text-fyo-gray hover:text-destructive">
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
        <input
          id={id}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="sr-only"
          onChange={(e) => {
            onChange(e.target.files?.[0] ?? null)
            e.target.value = ""
          }}
        />
      </div>
    </div>
  )
}

function CasillasInput({
  id,
  label,
  opcional,
  valores,
  onChange,
}: {
  id: string
  label: string
  opcional?: boolean
  valores: string[]
  onChange: (v: string[]) => void
}) {
  const [borrador, setBorrador] = useState("")
  const [error, setError] = useState<string | null>(null)

  function agregar(texto: string) {
    const nuevos = texto
      .split(/[,;\s]+/)
      .map((s) => s.trim().replace(/^<|>$/g, "").toLowerCase())
      .filter(Boolean)
    const invalidos = nuevos.filter((e) => !EMAIL_CORPORATIVO.test(e))
    onChange(Array.from(new Set([...valores, ...nuevos.filter((e) => EMAIL_CORPORATIVO.test(e))])))
    setError(invalidos.length ? `Revisá estas casillas (@fyo.com o @amauta.ag): ${invalidos.join(", ")}` : null)
    setBorrador(invalidos.join(", "))
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label} {opcional && <span className="font-normal text-muted-foreground">(opcional)</span>}
        <span className="ml-2 font-normal text-fyo-gray">{valores.length}</span>
      </label>
      <div className="flex max-h-32 min-h-11 flex-wrap items-center gap-1.5 overflow-y-auto rounded-lg border border-input bg-background p-2 focus-within:ring-3 focus-within:ring-ring/50">
        {valores.map((email) => (
          <span key={email} className="flex items-center gap-1 rounded-md bg-fyo-tint px-2 py-0.5 text-xs font-medium text-fyo-dark">
            {email}
            <button
              type="button"
              onClick={() => onChange(valores.filter((v) => v !== email))}
              aria-label={`Quitar ${email}`}
              className="rounded hover:text-destructive"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <Input
          id={id}
          value={borrador}
          onChange={(e) => setBorrador(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault()
              agregar(borrador)
            }
          }}
          onBlur={() => borrador && agregar(borrador)}
          onPaste={(e) => {
            e.preventDefault()
            agregar(`${borrador},${e.clipboardData.getData("text")}`)
          }}
          placeholder={valores.length ? "" : "Pegá los mails separados por coma"}
          className="h-7 min-w-48 flex-1 border-0 bg-transparent px-1 focus-visible:ring-0"
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
