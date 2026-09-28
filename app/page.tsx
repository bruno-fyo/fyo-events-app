import { AppShell } from "@/components/shell/app-shell"
import { redirect } from "next/navigation"
import { getEventos } from "@/app/actions/eventos"
import { getUsuarioActual } from "@/lib/auth/current-user"

export const dynamic = "force-dynamic"

export default async function Page() {
  const [eventos, usuario] = await Promise.all([
    getEventos(),
    getUsuarioActual(),
  ])
  if (!usuario) redirect("/login")
  const ultimaActualizacion = new Date().toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  return (
    <AppShell
      eventos={eventos}
      ultimaActualizacion={ultimaActualizacion}
      usuario={usuario}
    />
  )
}
