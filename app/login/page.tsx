"use client"

import { useState } from "react"
import Image from "next/image"
import { AlertCircle, CircleCheck, ShieldCheck } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { MicrosoftButton } from "@/components/login/microsoft-button"

const MENSAJE_DOMINIO =
  "Esa cuenta no está habilitada. Ingresá con tu cuenta corporativa @fyo.com o @amauta.ag."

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
        <div className="flex items-center gap-4">
          <Image
            src="/fyo-logo-white.png"
            alt="fyo"
            width={140}
            height={64}
            priority
            className="h-auto w-24 lg:w-28"
          />
          <span className="h-8 w-px bg-white/50 lg:h-10" aria-hidden="true" />
          <Image
            src="/images/amauta-logo-blanco.png"
            alt="Amauta"
            width={1000}
            height={162}
            priority
            className="h-auto w-28 lg:w-32"
          />
        </div>

        <div className="max-w-md">
          <h1 className="text-balance text-3xl font-bold tracking-tight lg:text-4xl">
            Sitio de Eventos
          </h1>
          <p className="mt-4 text-pretty text-base leading-relaxed text-white/85">
            Accedé a todos los eventos de las empresas del grupo, siempre
            actualizados y listos para agendarlos.
          </p>
          <ul className="mt-6 flex flex-col gap-3 text-sm text-white/95 lg:text-base">
            {[
              "Información del evento",
              "Participación de fyo y Amauta",
              "Comunicaciones, flyers y material audiovisual",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/60">
          © {new Date().getFullYear()} FYO. Todos los derechos reservados.
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-bold text-fyo-darkbg lg:text-3xl">
            Bienvenido de nuevo
          </h2>
          <p className="mt-2 text-pretty text-sm leading-relaxed text-fyo-muted lg:text-base">
            Iniciá sesión con tu cuenta corporativa para acceder.
          </p>

          <div className="mt-8">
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
              <span className="font-semibold text-fyo-darkbg">@fyo.com</span> o{" "}
              <span className="font-semibold text-fyo-darkbg">@amauta.ag</span>
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
