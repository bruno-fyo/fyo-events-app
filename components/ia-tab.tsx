"use client"

import { useState, useRef, useEffect } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Sparkles, Send, Bot, User } from "lucide-react"

const SUGERENCIAS = [
  "¿Cuál es la inversión total del ejercicio?",
  "¿Qué eventos están planificados para 2026?",
  "Compará los costos de stand institucional entre temporadas",
  "¿En qué eventos no participamos y por qué conviene revisarlos?",
]

function getText(parts: Array<{ type: string; text?: string }>): string {
  return parts
    .filter((p) => p.type === "text")
    .map((p) => p.text ?? "")
    .join("")
}

export function IaTab() {
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  })
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)

  const loading = status === "submitted" || status === "streaming"

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages])

  function enviar(texto: string) {
    const t = texto.trim()
    if (!t || loading) return
    sendMessage({ text: t })
    setInput("")
  }

  return (
    <Card className="flex h-[32rem] flex-col overflow-hidden border-border/60 shadow-sm">
      <div className="flex items-center gap-2 border-b border-border/60 bg-fyo-light px-4 py-3">
        <span className="flex size-8 items-center justify-center rounded-lg bg-fyo text-white">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-fyo-dark">Consultar IA</p>
          <p className="text-xs text-fyo-gray">
            Preguntá sobre eventos, inversión y costos
          </p>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-fyo-light text-fyo">
              <Bot className="size-6" aria-hidden="true" />
            </span>
            <p className="max-w-sm text-sm text-fyo-gray">
              Hacé una pregunta sobre los eventos de terceros o empezá con una
              sugerencia.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((m) => {
              const isUser = m.role === "user"
              return (
                <div
                  key={m.id}
                  className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}
                >
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                      isUser ? "bg-fyo text-white" : "bg-fyo-light text-fyo"
                    }`}
                  >
                    {isUser ? (
                      <User className="size-4" aria-hidden="true" />
                    ) : (
                      <Bot className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? "rounded-tr-sm bg-fyo text-white"
                        : "rounded-tl-sm bg-muted text-foreground"
                    }`}
                  >
                    {getText(m.parts) || (
                      <span className="text-fyo-gray">…</span>
                    )}
                  </div>
                </div>
              )
            })}
            {status === "submitted" && (
              <div className="flex gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fyo-light text-fyo">
                  <Bot className="size-4" aria-hidden="true" />
                </span>
                <div className="rounded-2xl rounded-tl-sm bg-muted px-4 py-3">
                  <span className="flex gap-1">
                    <span className="size-1.5 animate-bounce rounded-full bg-fyo-gray [animation-delay:-0.3s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-fyo-gray [animation-delay:-0.15s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-fyo-gray" />
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 border-t border-border/60 px-4 py-3">
          {SUGERENCIAS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => enviar(s)}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-fyo-gray transition-colors hover:border-fyo/40 hover:text-fyo"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          enviar(input)
        }}
        className="flex items-center gap-2 border-t border-border/60 p-3"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escribí tu consulta…"
          className="flex-1"
          aria-label="Mensaje para la IA"
        />
        <Button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-fyo text-white hover:bg-fyo-dark"
        >
          <Send className="size-4" aria-hidden="true" />
          <span className="sr-only">Enviar</span>
        </Button>
      </form>
    </Card>
  )
}
