import { convertToModelMessages, streamText, type UIMessage } from "ai"
import { createAnthropic } from "@ai-sdk/anthropic"
import { eventos, comparativoCostos } from "@/lib/eventos-data"

const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export const maxDuration = 30

// Contexto de datos que el modelo puede usar para responder.
function buildContext() {
  const eventosResumen = eventos
    .map(
      (e) =>
        `- ${e.nombre} | ${e.fecha} | ${e.ubicacion} | ${e.tipoAccion} | estado: ${e.estado} | costo: $${e.costoTotal.toLocaleString("es-AR")}`,
    )
    .join("\n")

  const costosResumen = comparativoCostos
    .map(
      (c) =>
        `- ${c.categoria}: 23-24 $${c.temporada2324.toLocaleString("es-AR")} | 24-25 $${c.temporada2425.toLocaleString("es-AR")}`,
    )
    .join("\n")

  return `EVENTOS DE TERCEROS (ejercicio 2025·2026):\n${eventosResumen}\n\nCOSTOS POR CATEGORÍA (comparativo de temporadas):\n${costosResumen}`
}

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json()

  const result = streamText({
    model: anthropic("claude-sonnet-4-6"),
    system: `Sos el asistente interno de fyo para la gestión de eventos de terceros. Respondés en español rioplatense, de forma clara, concisa y profesional.

Usá EXCLUSIVAMENTE los datos provistos a continuación para responder preguntas sobre eventos, inversión, costos, estados y comparativos de temporadas. Si te preguntan algo que no se puede deducir de estos datos, decilo con honestidad.

Cuando muestres montos, usá formato de pesos argentinos (ej: $1.250.000). Cuando sea útil, ofrecé totales, promedios o variaciones porcentuales.

${buildContext()}`,
    messages: await convertToModelMessages(messages),
  })

  return result.toUIMessageStreamResponse()
}
