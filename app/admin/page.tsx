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
      <header className="bg-fyo text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 sm:px-6 lg:px-8">
          <span className="font-heading text-2xl font-bold tracking-tight">
            fyo
          </span>
          <p className="text-sm text-white/80">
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
