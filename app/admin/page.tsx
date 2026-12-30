import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { getEventos } from "@/app/actions/eventos"
import { listarAccesos } from "@/app/actions/accesos"
import { getSesionConPermisos, ADMIN_PRINCIPAL_EMAIL } from "@/lib/auth/permisos"
import { getMarcaVista } from "@/lib/auth/marca-vista"
import { AdminEventos } from "@/components/admin/admin-eventos"
import { AccesosPanel } from "@/components/admin/accesos-panel"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Administrar datos · fyo Eventos",
}

export default async function AdminPage() {
  const sesion = await getSesionConPermisos()
  if (!sesion) redirect("/login")
  if (!sesion.permisos.administrar) redirect("/")
  const esAmauta = (await getMarcaVista(sesion.usuario.email)) === "amauta"

  const [eventos, accesos] = await Promise.all([
    getEventos(),
    sesion.permisos.gestionarAccesos ? listarAccesos() : Promise.resolve(null),
  ])

  return (
    <main className="min-h-screen bg-background">
      <header className="text-white" style={{ background: "var(--marca-header)" }}>
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 self-start">
            {esAmauta ? (
              <img
                src="/images/amauta-logo-blanco.png"
                alt="Amauta"
                className="h-7 w-auto"
              />
            ) : (
              <>
                <img
                  src="/images/logo-fyo-blanco.png"
                  alt="fyo"
                  className="h-9 w-auto"
                />
                <span className="h-8 w-px bg-white/50" aria-hidden="true" />
                <img
                  src="/images/amauta-logo-blanco.png"
                  alt="Amauta"
                  className="h-5 w-auto"
                />
              </>
            )}
          </div>
          <p className="mt-1 text-sm text-white/80">
            Administración · Eventos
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

        {accesos && (
          <AccesosPanel
            adminEmail={ADMIN_PRINCIPAL_EMAIL}
            accesos={accesos.ok ? accesos.accesos : []}
            error={accesos.ok ? null : accesos.error}
          />
        )}

        <AdminEventos eventos={eventos} marca={esAmauta ? "amauta" : "fyo"} />
      </div>
    </main>
  )
}
