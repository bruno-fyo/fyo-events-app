import { convertToModelMessages, streamText, type UIMessage } from "ai"
import { createAnthropic } from "@ai-sdk/anthropic"
import { getEventos } from "@/app/actions/eventos"
import { deriveMetricas, deriveCostoEventos } from "@/lib/eventos-data"

const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export const maxDuration = 30

// Contexto de datos (leído en vivo desde la base) que el modelo puede usar.
async function buildContext() {
  const eventos = await getEventos()
  const detalleCostos = deriveCostoEventos(eventos)
  const m = deriveMetricas(eventos)

  const eventosResumen = eventos
    .map(
      (e) =>
        `- ${e.nombre} | ${e.fecha} | ${e.ubicacion} | ${e.tipoAccion} | estado: ${e.estado} | costo total: $${e.costoTotal.toLocaleString("es-AR")}`,
    )
    .join("\n")

  const costosResumen = detalleCostos
    .map(
      (c) =>
        `- ${c.nombre}: ejercicio ${c.ejercicioCostos} — $${c.total.toLocaleString("es-AR")}`,
    )
    .join("\n")

  const totalesResumen = m.inversionPorEjercicio
    .map((t) => `${t.ejercicio}: $${t.total.toLocaleString("es-AR")} (${t.eventos} eventos)`)
    .join(" | ")
  const metricasResumen = `Eventos totales: ${m.totalEventos} | Eventos con costo: ${m.eventosConCosto} | Inversión por ejercicio → ${totalesResumen}`

  return `MÉTRICAS DEL EJERCICIO:\n${metricasResumen}\n\nEVENTOS DE TERCEROS (ejercicio 2025·2026):\n${eventosResumen}\n\nCOSTOS POR EVENTO (imputados por ejercicio):\n${costosResumen}`
}

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json()
  const context = await buildContext()

  const result = streamText({
    model: anthropic("claude-sonnet-4-6"),
    system: `Sos el asistente interno de fyo para la gestión de eventos de terceros. Respondés en español rioplatense, de forma clara, concisa y profesional.

Usá EXCLUSIVAMENTE los datos provistos a continuación para responder preguntas sobre eventos, inversión, costos, estados y comparativos de temporadas. Si te preguntan algo que no se puede deducir de estos datos, decilo con honestidad.

Cuando muestres montos, usá formato de pesos argentinos (ej: $1.250.000). Cuando sea útil, ofrecé totales, promedios o variaciones porcentuales.

${context}`,
    messages: await convertToModelMessages(messages),
  })

  return result.toUIMessageStreamResponse()
}
