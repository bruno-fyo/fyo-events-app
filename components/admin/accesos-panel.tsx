"use client"

import { useState, useTransition, type FormEvent } from "react"
import { toast } from "sonner"
import { Crown, Eye, Megaphone, Plus, Trash2, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  agregarAcceso,
  quitarAcceso,
  type AccesoUsuario,
} from "@/app/actions/accesos"
import type { NivelAsignable } from "@/lib/auth/permisos"

const GRUPOS: {
  nivel: NivelAsignable
  titulo: string
  descripcion: string
  icon: typeof Eye
}[] = [
  {
    nivel: "costos",
    titulo: "Acceso a costos",
    descripcion: "Ven los costos de cada evento y la comparativa de costos.",
    icon: Eye,
  },
  {
    nivel: "marketing",
    titulo: "Equipo de marketing",
    descripcion:
      "Además de los costos, pueden administrar datos y generar la agenda del mes.",
    icon: Megaphone,
  },
]

export function AccesosPanel({
  adminEmail,
  accesos,
  error,
}: {
  adminEmail: string
  accesos: AccesoUsuario[]
  error: string | null
}) {
  return (
    <section
      aria-labelledby="accesos-titulo"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 text-card-foreground"
    >
      <div className="flex flex-col gap-1">
        <h2 id="accesos-titulo" className="text-lg font-semibold">
          Accesos
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Quien no figure en ninguna lista ve los eventos pero no los costos.
        </p>
      </div>

      <div className="flex items-center gap-3 rounded-xl bg-fyo/10 px-4 py-3">
        <Crown className="size-4 shrink-0 text-fyo" aria-hidden="true" />
        <p className="text-sm">
          <span className="font-semibold">Administrador principal:</span>{" "}
          {adminEmail}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {GRUPOS.map((g) => (
          <GrupoAcceso
            key={g.nivel}
            {...g}
            emails={accesos.filter((a) => a.nivel === g.nivel).map((a) => a.email)}
            deshabilitado={Boolean(error)}
          />
        ))}
      </div>
    </section>
  )
}

function GrupoAcceso({
  nivel,
  titulo,
  descripcion,
  icon: Icon,
  emails,
  deshabilitado,
}: (typeof GRUPOS)[number] & { emails: string[]; deshabilitado: boolean }) {
  const [email, setEmail] = useState("")
  const [isPending, startTransition] = useTransition()
  const inputId = `acceso-${nivel}`

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const valor = email.trim()
    if (!valor) return
    startTransition(async () => {
      const res = await agregarAcceso(valor, nivel)
      if (res.ok) {
        toast.success(`Acceso otorgado a ${valor.toLowerCase()}`)
        setEmail("")
      } else toast.error(res.error)
    })
  }

  function handleQuitar(target: string) {
    startTransition(async () => {
      const res = await quitarAcceso(target)
      if (res.ok) toast.success(`Acceso quitado a ${target}`)
      else toast.error(res.error)
    })
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-fyo/10 text-fyo">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-0.5">
          <h3 className="font-semibold">{titulo}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {descripcion}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          Email para {titulo}
        </label>
        <Input
          id={inputId}
          type="email"
          placeholder="nombre@fyo.com o nombre@amauta.ag"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={deshabilitado || isPending}
          autoComplete="off"
        />
        <Button type="submit" disabled={deshabilitado || isPending || !email.trim()}>
          <Plus className="size-4" aria-hidden="true" />
          Agregar
        </Button>
      </form>

      {emails.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay emails.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {emails.map((m) => (
            <li key={m} className="flex items-center justify-between gap-2 py-2">
              <span className="truncate text-sm">{m}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleQuitar(m)}
                disabled={isPending}
                aria-label={`Quitar acceso a ${m}`}
              >
                <Trash2 className="size-4 text-destructive" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
