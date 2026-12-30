import { AppShell } from "@/components/shell/app-shell"
import { redirect } from "next/navigation"
import { getEventos } from "@/app/actions/eventos"
import { getSesionConPermisos } from "@/lib/auth/permisos"
import { getMarcaVista } from "@/lib/auth/marca-vista"

export const dynamic = "force-dynamic"

export default async function Page() {
  const [eventos, sesion] = await Promise.all([
    getEventos(),
    getSesionConPermisos(),
  ])
  if (!sesion) redirect("/login")
  const marca = await getMarcaVista(sesion.usuario.email)
  const ultimaActualizacion = new Date().toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  return (
    <AppShell
      eventos={eventos}
      ultimaActualizacion={ultimaActualizacion}
      usuario={sesion.usuario}
      permisos={sesion.permisos}
      marca={marca}
    />
  )
}
