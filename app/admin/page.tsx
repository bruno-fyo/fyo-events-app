import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { getEventos } from "@/app/actions/eventos"
import { AdminEventos } from "@/components/admin/admin-eventos"

export const metadata = {
  title: "Administrar datos · fyo Eventos",
}

export default async function AdminPage() {
  const eventos = await getEventos()

  return (
    <main className="min-h-screen bg-background">
      <header
        className="text-white"
        style={{
          background:
            "linear-gradient(90deg, rgba(0,74,84,0.98) 0%, rgba(0,104,128,0.95) 45%, rgba(0,142,170,0.9) 100%)",
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-7 sm:px-6 lg:px-8">
          <img
            src="/images/logo-fyo-blanco.png"
            alt="fyo"
            className="h-9 w-auto self-start"
          />
          <p className="mt-1 text-sm text-white/80">
            Administración · Eventos de terceros 2025·2026
          </p>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 text-sm font-medium text-fyo transition-colors hover:text-fyo-dark"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Volver al tablero
        </Link>

        <AdminEventos eventos={eventos} />
      </div>
    </main>
  )
}
