import Image from "next/image"
import { Info } from "lucide-react"
import { cn } from "@/lib/utils"

const FONDO = {
  fyo: "bg-[url('/images/fondo-forms.png')] bg-right-top",
  amauta: "bg-[url('/images/fondo-forms-amauta.png')] bg-left-bottom",
} as const

export function EncuestaMensaje({
  titulo,
  texto,
  marca = "fyo",
}: {
  titulo: string
  texto: string
  marca?: "fyo" | "amauta"
}) {
  return (
    <div
      className={cn(
        "relative min-h-dvh overflow-hidden bg-fyo-dark bg-cover bg-fixed px-4 py-10 md:py-16 lg:pt-36",
        FONDO[marca],
      )}
    >
      <main className="relative mx-auto flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl bg-card px-6 py-14 text-center text-card-foreground shadow-2xl md:px-10">
        {marca === "fyo" && (
          <Image src="/images/logo-fyo.png" alt="fyo" width={96} height={40} className="h-auto w-20 lg:hidden" />
        )}
        <Info className="size-10 text-fyo" aria-hidden="true" />
        <h1 className="text-xl font-semibold text-balance">{titulo}</h1>
        <p className="max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">{texto}</p>
      </main>
    </div>
  )
}
