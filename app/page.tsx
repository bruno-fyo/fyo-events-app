import Link from "next/link"
import { Settings } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FyoHeader } from "@/components/fyo-header"
import { MetricsCards } from "@/components/metrics-cards"
import { EventosTab } from "@/components/eventos-tab"
import { CostosTab } from "@/components/costos-tab"
import { IaTab } from "@/components/ia-tab"
import { getEventos } from "@/app/actions/eventos"
import { deriveComparativo, deriveMetricas } from "@/lib/eventos-data"

export default async function Page() {
  const eventos = await getEventos()
  const metricas = deriveMetricas(eventos)
  const comparativoCostos = deriveComparativo(eventos)

  return (
    <main className="min-h-screen bg-background">
      <FyoHeader />

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-end">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-medium text-fyo transition-colors hover:border-fyo/40 hover:bg-fyo-light"
          >
            <Settings className="size-4" aria-hidden="true" />
            Administrar datos
          </Link>
        </div>

        <MetricsCards metricas={metricas} />

        <Tabs defaultValue="eventos" className="gap-6">
          <TabsList className="w-full justify-start gap-1 bg-card p-1 sm:w-auto">
            <TabsTrigger
              value="eventos"
              className="data-active:bg-fyo data-active:text-white"
            >
              Eventos
            </TabsTrigger>
            <TabsTrigger
              value="costos"
              className="data-active:bg-fyo data-active:text-white"
            >
              Costos
            </TabsTrigger>
            <TabsTrigger
              value="ia"
              className="data-active:bg-fyo data-active:text-white"
            >
              Consultar IA
            </TabsTrigger>
          </TabsList>

          <TabsContent value="eventos">
            <EventosTab eventos={eventos} />
          </TabsContent>
          <TabsContent value="costos">
            <CostosTab comparativoCostos={comparativoCostos} />
          </TabsContent>
          <TabsContent value="ia">
            <IaTab />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
