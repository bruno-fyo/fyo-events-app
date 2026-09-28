"use client"

import { useState } from "react"
import Image from "next/image"
import { AlertCircle } from "lucide-react"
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
    <main className="flex min-h-svh items-center justify-center bg-fyo-darkbg px-4 py-10">
      <div className="w-full max-w-[420px] rounded-3xl bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,0.15)] sm:p-12">
        <div className="flex flex-col items-center">
          <Image
            src="/fyo-logo-color.png"
            alt="Logo fyo"
            width={120}
            height={64}
            priority
            className="mb-6 h-auto w-24 sm:w-[120px]"
          />
          <p className="mb-8 text-center font-sans text-[15px] font-medium text-fyo-muted">
            Ingresá con tu cuenta para continuar
          </p>
        </div>

        <MicrosoftButton onClick={handleLogin} loading={loading} />

        <p className="mt-3 text-center font-sans text-[13px] font-normal text-fyo-muted">
          Usá tu cuenta corporativa @fyo.com
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-lg bg-fyo-error-bg p-3 text-[13px] text-fyo-error"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </main>
  )
}
