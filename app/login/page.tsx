"use client"

import { useState } from "react"
import Image from "next/image"
import { AlertCircle, CircleCheck, ShieldCheck } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { MicrosoftButton } from "@/components/login/microsoft-button"

const MENSAJE_DOMINIO =
  "Esa cuenta no pertenece a fyo. Ingresá con tu cuenta corporativa @fyo.com."

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  // Si el proxy nos devolvió al login por dominio no permitido, mostramos el
  // aviso desde el arranque (lectura client-only del query param).
  const [error, setError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null
    return new URLSearchParams(window.location.search).get("error") === "dominio"
      ? MENSAJE_DOMINIO
      : null
  })

  async function handleLogin() {
    setError(null)
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "azure",
        options: {
          scopes: "email openid profile",
          // Tras cerrar sesión, Microsoft vuelve a pedir la cuenta en vez de
          // reingresar en silencio con la última usada.
          queryParams: { prompt: "select_account" },
          // Ruteamos el callback por el proxy de v0 en preview; en producción
          // cae al /auth/callback del propio dominio, que intercambia el code.
          redirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
            `${window.location.origin}/auth/callback`,
        },
      })
      if (error) {
        setError(
          "No pudimos iniciar sesión. Probá de nuevo o contactá a sistemas.",
        )
        setLoading(false)
      }
      // Si no hay error, el navegador redirige a Microsoft: no reseteamos loading.
    } catch {
      setError(
        "No pudimos iniciar sesión. Probá de nuevo o contactá a sistemas.",
      )
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-svh flex-col bg-[#F6F9FA] font-sans lg:flex-row">
      <section
        className="relative flex flex-col justify-between gap-12 px-8 py-10 text-white sm:px-12 lg:w-[55%] lg:px-16 lg:py-14"
        style={{
          background:
            "radial-gradient(ellipse at 60% 45%, rgba(38,132,150,0.9) 0%, rgba(14,90,104,0.85) 35%, rgba(12,38,46,1) 80%), #0C262E",
        }}
      >
        <Image
          src="/fyo-logo-white.png"
          alt="fyo"
          width={140}
          height={64}
          priority
          className="h-auto w-28 lg:w-36"
        />

        <div className="max-w-xl">
          <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Sitio de Eventos
          </h1>
          <p className="mt-6 text-pretty text-lg leading-relaxed text-white/85">
            Accedé a todos los eventos de FYO, siempre actualizados y listos
            para agendarlos.
          </p>
          <ul className="mt-8 flex flex-col gap-4 text-base text-white/95 sm:text-lg">
            {[
              "Información del evento",
              "Participación de fyo",
              "Comunicaciones, flyers y material audiovisual",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <CircleCheck className="size-5 shrink-0" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-white/60">
          © {new Date().getFullYear()} FYO. Todos los derechos reservados.
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-[480px]">
          <h2 className="text-3xl font-bold text-fyo-darkbg sm:text-4xl">
            Bienvenido de nuevo
          </h2>
          <p className="mt-3 text-pretty text-lg leading-relaxed text-fyo-muted">
            Iniciá sesión con tu cuenta corporativa para acceder.
          </p>

          <div className="mt-10">
            <MicrosoftButton onClick={handleLogin} loading={loading} />
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-lg bg-fyo-error-bg p-3 text-[13px] text-fyo-error"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-8 flex items-center gap-3 rounded-xl border border-[#E2E8EC] bg-white/60 px-5 py-4 text-sm leading-relaxed text-fyo-muted">
            <ShieldCheck className="size-5 shrink-0 text-fyo" aria-hidden="true" />
            <p>
              Acceso seguro con tu cuenta corporativa{" "}
              <span className="font-semibold text-fyo-darkbg">@fyo.com</span>
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
