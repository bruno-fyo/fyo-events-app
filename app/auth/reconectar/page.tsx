"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { iniciarLoginMicrosoft } from "@/lib/auth/login-microsoft"

// Arranca el login de Microsoft como página de primer nivel. Se abre en una
// pestaña nueva cuando la app corre dentro de un iframe (preview de v0),
// porque Microsoft no permite mostrar su login embebido.
export default function ReconectarPage() {
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    iniciarLoginMicrosoft({
      permisoBandeja: params.get("bandeja") === "1",
      next: params.get("next"),
    }).then((res) => {
      if (res?.error) setError(res.error.message)
    })
  }, [])

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        {error ? (
          <p role="alert" className="text-destructive">No se pudo iniciar la conexión con Microsoft: {error}</p>
        ) : (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <p>Conectando con Microsoft…</p>
          </>
        )}
      </div>
    </main>
  )
}
