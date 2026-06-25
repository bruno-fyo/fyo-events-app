import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FyoHeader } from "@/components/fyo-header"
import { MetricsCards } from "@/components/metrics-cards"
import { EventosTab } from "@/components/eventos-tab"
import { CostosTab } from "@/components/costos-tab"
import { IaTab } from "@/components/ia-tab"

export default function Page() {
  return (
    <main className="min-h-screen bg-background">
      <FyoHeader />

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        <MetricsCards />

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
            <EventosTab />
          </TabsContent>
          <TabsContent value="costos">
            <CostosTab />
          </TabsContent>
          <TabsContent value="ia">
            <IaTab />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
