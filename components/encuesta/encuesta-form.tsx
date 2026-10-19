"use client"

import { useState, useTransition } from "react"
import { prepararSubidas, responderFeedback } from "@/app/actions/feedback"
import { createClient } from "@/lib/supabase/client"
import Image from "next/image"
import { CheckCircle2, ImagePlus, Plus, Trash2, Video, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

type Contacto = {
  id: string
  grupoEconomico: string
  nombre: string
  apellido: string
  posicion: string
}

const COLUMNAS: { key: keyof Omit<Contacto, "id">; label: string; placeholder: string; obligatorio: boolean }[] = [
  { key: "grupoEconomico", label: "Grupo económico", placeholder: "Ej: Agro del Sur S.A.", obligatorio: true },
  { key: "nombre", label: "Nombre", placeholder: "Nombre", obligatorio: true },
  { key: "apellido", label: "Apellido", placeholder: "Apellido", obligatorio: true },
  { key: "posicion", label: "Posición", placeholder: "Ej: Gerente comercial (opcional)", obligatorio: false },
]

const nuevoContacto = (): Contacto => ({
  id: crypto.randomUUID(),
  grupoEconomico: "",
  nombre: "",
  apellido: "",
  posicion: "",
})

const contactoCompleto = (c: Contacto) =>
  COLUMNAS.every(({ key, obligatorio }) => !obligatorio || c[key].trim().length > 0)

const contactoVacio = (c: Contacto) =>
  COLUMNAS.every(({ key }) => c[key].trim().length === 0)

const BUCKET_MEDIA = "feedback-media"
const MAX_ARCHIVOS = 10
const MAX_BYTES_ARCHIVO = 50 * 1024 * 1024

export const FONDO_FORMS = {
  fyo: "bg-[url('/images/fondo-forms.png')] bg-right-top",
  amauta: "bg-[url('/images/fondo-forms-amauta.png')] bg-left-bottom",
} as const

function formatTamano(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`
}

type Props = {
  eventoNombre: string
  usuarioNombre: string
  // Sin token es la vista de preview: no guarda nada.
  token?: string
  marca?: "fyo" | "amauta"
}

export function EncuestaForm({ eventoNombre, usuarioNombre, token, marca = "fyo" }: Props) {
  const [pending, startTransition] = useTransition()
  const [archivos, setArchivos] = useState<File[]>([])
  const [errorArchivos, setErrorArchivos] = useState<string | null>(null)
  const [progreso, setProgreso] = useState<string | null>(null)

  function agregarArchivos(lista: FileList | null) {
    if (!lista) return
    const nuevos = Array.from(lista)
    const invalido = nuevos.find((f) => !/^(image|video)\//.test(f.type))
    const pesado = nuevos.find((f) => f.size > MAX_BYTES_ARCHIVO)
    const validos = nuevos.filter((f) => /^(image|video)\//.test(f.type) && f.size <= MAX_BYTES_ARCHIVO)
    const total = [...archivos, ...validos]
    setArchivos(total.slice(0, MAX_ARCHIVOS))
    setErrorArchivos(
      invalido
        ? `"${invalido.name}" no es una foto ni un video.`
        : pesado
          ? `"${pesado.name}" supera los 50 MB.`
          : total.length > MAX_ARCHIVOS
            ? `Podés subir hasta ${MAX_ARCHIVOS} archivos.`
            : null,
    )
  }

  async function subirArchivos(tk: string): Promise<{ ok: true; rutas: string[] } | { ok: false; error: string }> {
    if (archivos.length === 0) return { ok: true, rutas: [] }
    const prep = await prepararSubidas(
      tk,
      archivos.map((f) => ({ nombre: f.name, tipo: f.type, tamano: f.size })),
    )
    if (!prep.ok) return prep
    const storage = createClient().storage.from(BUCKET_MEDIA)
    const rutas: string[] = []
    for (const [i, s] of prep.subidas.entries()) {
      setProgreso(`Subiendo archivos (${i + 1}/${prep.subidas.length})...`)
      const { error } = await storage.uploadToSignedUrl(s.ruta, s.token, archivos[i], {
        contentType: archivos[i].type,
      })
      if (error) return { ok: false, error: `No se pudo subir "${archivos[i].name}". Probá de nuevo.` }
      rutas.push(s.ruta)
    }
    return { ok: true, rutas }
  }
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)
  const [calificacion, setCalificacion] = useState<number | null>(null)
  const [sinClientes, setSinClientes] = useState(false)
  const [contactos, setContactos] = useState<Contacto[]>(() => [nuevoContacto()])
  const [negocio, setNegocio] = useState("")
  const [comentario, setComentario] = useState("")
  const [intentoEnviar, setIntentoEnviar] = useState(false)
  const [enviado, setEnviado] = useState(false)

  const contactosCargados = contactos.filter((c) => !contactoVacio(c))
  const hayIncompletos = contactosCargados.some((c) => !contactoCompleto(c))
  const errorCalificacion = intentoEnviar && calificacion === null
  const errorClientes =
    intentoEnviar && !sinClientes && (contactosCargados.length === 0 || hayIncompletos)

  function actualizar(id: string, key: keyof Omit<Contacto, "id">, valor: string) {
    setContactos((prev) => prev.map((c) => (c.id === id ? { ...c, [key]: valor } : c)))
  }

  function quitar(id: string) {
    setContactos((prev) => (prev.length === 1 ? [nuevoContacto()] : prev.filter((c) => c.id !== id)))
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setIntentoEnviar(true)
    const clientesOk = sinClientes || (contactosCargados.length > 0 && !hayIncompletos)
    if (calificacion === null || !clientesOk) return
    if (!token) {
      setEnviado(true)
      return
    }
    setErrorEnvio(null)
    startTransition(async () => {
      const subida = await subirArchivos(token)
      setProgreso(null)
      if (!subida.ok) {
        setErrorEnvio(subida.error)
        return
      }
      const res = await responderFeedback(token, {
        archivos: subida.rutas,
        calificacion,
        sinClientes,
        contactos: sinClientes
          ? []
          : contactosCargados.map(({ grupoEconomico, nombre, apellido, posicion }) => ({
              grupoEconomico,
              nombre,
              apellido,
              posicion,
            })),
        negocio,
        comentario,
      })
      if (res.ok) setEnviado(true)
      else setErrorEnvio(res.error)
    })
  }

  return (
    <div
      className={cn(
        "relative min-h-dvh overflow-hidden bg-fyo-dark bg-cover bg-fixed px-4 py-10 md:py-16 lg:pt-36",
        FONDO_FORMS[marca],
      )}
    >

      <main className="relative mx-auto flex w-full max-w-3xl flex-col rounded-2xl bg-card text-card-foreground shadow-2xl">
        <header className="flex flex-col gap-3 border-b border-border px-6 py-8 md:px-10">
          {marca === "fyo" && (
            <Image
              src="/images/logo-fyo.png"
              alt="fyo"
              width={96}
              height={40}
              className="h-auto w-20 lg:hidden"
            />
          )}
          <p className="text-xs font-semibold tracking-wide text-fyo uppercase">Feedback colaboradores</p>
          <h1 className="text-2xl font-semibold text-balance md:text-3xl">{eventoNombre}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {"¡Nos importa conocer tu opinión! Muchas gracias."}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Hola, <span className="font-medium text-foreground">{usuarioNombre}</span>. Tu respuesta queda asociada a tu
            nombre y correo. El link se puede usar una sola vez.
          </p>
        </header>

        {enviado ? (
          <section className="flex flex-col items-center gap-4 px-6 py-16 text-center md:px-10" aria-live="polite">
            <CheckCircle2 className="size-12 text-fyo" aria-hidden="true" />
            <h2 className="text-xl font-semibold">{"¡Gracias por tu respuesta!"}</h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Ya registramos tu feedback. Este link quedó deshabilitado y no se puede volver a completar.
            </p>
            {!token && (
              <Button variant="outline" onClick={() => { setEnviado(false); setIntentoEnviar(false) }}>
                Volver al formulario (solo en preview)
              </Button>
            )}
          </section>
        ) : (
          <form onSubmit={enviar} noValidate className="flex flex-col gap-10 px-6 py-8 md:px-10">
            <p className="text-sm text-muted-foreground">
              <span className="text-destructive">*</span> Obligatorio
            </p>

            <fieldset className="flex flex-col gap-4">
              <legend className="mb-4 text-base font-medium">
                {"1. En general, ¿cómo calificarías el evento?"} <span className="text-destructive">*</span>
              </legend>
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Calificación del 1 al 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={calificacion === n}
                      onClick={() => setCalificacion(n)}
                      className={cn(
                        "h-12 rounded-lg border text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                        calificacion === n
                          ? "border-fyo bg-fyo text-primary-foreground"
                          : "border-border bg-background hover:border-fyo hover:bg-fyo-tint hover:text-fyo-dark",
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Muy malo</span>
                  <span>Muy bueno</span>
                </div>
              </div>
              {errorCalificacion && <p className="text-sm text-destructive">Elegí una calificación.</p>}
            </fieldset>

            <fieldset className="flex flex-col gap-4">
              <legend className="mb-1 text-base font-medium">
                {"2. A lo largo del evento, ¿con qué clientes te encontraste?"}{" "}
                <span className="text-destructive">*</span>
              </legend>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Cargá una fila por persona. Si te encontraste con varias personas del mismo grupo, agregá una fila para
                cada una.
              </p>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={sinClientes}
                  onChange={(e) => setSinClientes(e.target.checked)}
                  className="size-4 accent-fyo"
                />
                No me encontré con clientes
              </label>

              {!sinClientes && (
                <div className="flex flex-col gap-3">
                  <div className="hidden grid-cols-[1.4fr_1fr_1fr_1.2fr_2.25rem] gap-2 px-1 text-xs font-semibold text-muted-foreground uppercase md:grid">
                    {COLUMNAS.map((col) => (
                      <span key={col.key}>
                        {col.label}
                        {col.obligatorio ? (
                          <span className="text-destructive"> *</span>
                        ) : (
                          <span className="font-normal normal-case"> (opcional)</span>
                        )}
                      </span>
                    ))}
                    <span className="sr-only">Acciones</span>
                  </div>

                  {contactos.map((c, i) => {
                    const incompleto = intentoEnviar && !contactoVacio(c) && !contactoCompleto(c)
                    return (
                      <div
                        key={c.id}
                        className={cn(
                          "grid grid-cols-2 gap-2 rounded-lg border border-border p-3 md:grid-cols-[1.4fr_1fr_1fr_1.2fr_2.25rem] md:border-0 md:p-0",
                          incompleto && "border-destructive",
                        )}
                      >
                        <span className="col-span-2 text-xs font-semibold text-muted-foreground md:hidden">
                          Cliente {i + 1}
                        </span>
                        {COLUMNAS.map((col) => (
                          <Input
                            key={col.key}
                            aria-label={`${col.label} del cliente ${i + 1}${col.obligatorio ? " (obligatorio)" : " (opcional)"}`}
                            aria-required={col.obligatorio}
                            placeholder={col.obligatorio ? `${col.placeholder} *` : col.placeholder}
                            value={c[col.key]}
                            onChange={(e) => actualizar(c.id, col.key, e.target.value)}
                            aria-invalid={incompleto && col.obligatorio && !c[col.key].trim() ? true : undefined}
                            className={cn("h-10 bg-background", col.key === "grupoEconomico" && "col-span-2 md:col-span-1")}
                          />
                        ))}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => quitar(c.id)}
                          className="col-span-2 h-10 w-full text-muted-foreground hover:text-destructive md:col-span-1 md:w-9"
                          aria-label={`Quitar cliente ${i + 1}`}
                        >
                          <Trash2 />
                          <span className="md:sr-only">Quitar</span>
                        </Button>
                      </div>
                    )
                  })}

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setContactos((prev) => [...prev, nuevoContacto()])}
                    className="h-10 self-start border-dashed"
                  >
                    <Plus data-icon="inline-start" />
                    Agregar cliente
                  </Button>
                </div>
              )}

              {errorClientes && (
                <p className="text-sm text-destructive">
                  {hayIncompletos
                    ? "Completá Grupo económico, Nombre y Apellido de cada cliente (o borrá la fila)."
                    : "Cargá al menos un cliente o marcá que no te encontraste con ninguno."}
                </p>
              )}
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-base font-medium">
                {"3. ¿Realizaste algún negocio en el marco del evento?"}{" "}
                <span className="text-sm font-normal text-muted-foreground">(opcional)</span>
              </legend>
              <Textarea
                value={negocio}
                onChange={(e) => setNegocio(e.target.value)}
                placeholder="Contanos qué negocio cerraste o quedó encaminado"
                aria-label="Negocios realizados en el marco del evento (opcional)"
                className="min-h-28 bg-background"
              />
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-base font-medium">
                {"4. ¿Algún comentario y/o sugerencia que quieras dejarnos de nuestra participación como sponsors?"}
              </legend>
              <Textarea
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                placeholder="Escribí tu respuesta"
                aria-label="Comentarios y sugerencias sobre nuestra participación como sponsors"
                className="min-h-28 bg-background"
              />
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-base font-medium">
                {"5. ¿Querés compartirnos fotos o videos del evento?"}{" "}
                <span className="text-sm font-normal text-muted-foreground">(opcional)</span>
              </legend>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Hasta {MAX_ARCHIVOS} archivos de 50 MB como máximo cada uno.
              </p>
              <label
                className={cn(
                  "flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-background px-4 py-6 text-center text-sm transition-colors hover:border-fyo hover:bg-fyo-tint focus-within:ring-3 focus-within:ring-ring/50",
                  archivos.length >= MAX_ARCHIVOS && "pointer-events-none opacity-50",
                )}
              >
                <ImagePlus className="size-6 text-fyo" aria-hidden="true" />
                <span className="font-medium">Elegí fotos o videos</span>
                <span className="text-xs text-muted-foreground">JPG, PNG, HEIC, MP4, MOV…</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  disabled={archivos.length >= MAX_ARCHIVOS || pending}
                  onChange={(e) => {
                    agregarArchivos(e.target.files)
                    e.target.value = ""
                  }}
                  className="sr-only"
                />
              </label>
              {archivos.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {archivos.map((f, i) => (
                    <li
                      key={`${f.name}-${f.size}-${i}`}
                      className="flex items-center gap-3 rounded-md border border-border px-3 py-2 text-sm"
                    >
                      {f.type.startsWith("video/") ? (
                        <Video className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      ) : (
                        <ImagePlus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <span className="text-xs text-muted-foreground">{formatTamano(f.size)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={pending}
                        onClick={() => setArchivos((prev) => prev.filter((_, j) => j !== i))}
                        className="size-7 text-muted-foreground hover:text-destructive"
                        aria-label={`Quitar ${f.name}`}
                      >
                        <X />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {errorArchivos && <p className="text-sm text-destructive">{errorArchivos}</p>}
            </fieldset>

            {errorEnvio && (
              <p role="alert" className="text-sm text-destructive">
                {errorEnvio}
              </p>
            )}
            <Button
              type="submit"
              disabled={pending}
              className="h-11 self-start bg-fyo px-8 text-primary-foreground hover:bg-fyo-hover"
            >
              {pending ? (progreso ?? "Enviando...") : "Enviar"}
            </Button>
          </form>
        )}
      </main>
    </div>
  )
}
