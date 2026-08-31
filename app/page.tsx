import { AppShell } from "@/components/shell/app-shell"
import { getEventos } from "@/app/actions/eventos"

export const dynamic = "force-dynamic"

export default async function Page() {
  const eventos = await getEventos()
  const ultimaActualizacion = new Date().toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })

  return <AppShell eventos={eventos} ultimaActualizacion={ultimaActualizacion} />
}
