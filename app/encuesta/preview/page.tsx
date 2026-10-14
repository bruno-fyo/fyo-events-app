import type { Metadata } from "next"
import { EncuestaForm } from "@/components/encuesta/encuesta-form"
import { PanelMarketingPreview } from "@/components/encuesta/panel-marketing-preview"
import { MailFeedbackPreview } from "@/components/encuesta/mail-feedback-preview"

export const metadata: Metadata = {
  title: "Preview · Feedback de eventos",
  robots: { index: false },
}

export default function EncuestaPreviewPage() {
  return (
    <div className="flex flex-col bg-background">
      <EncuestaForm eventoNombre="Expoagro 2026" usuarioNombre="Joaquín" />
      <PanelMarketingPreview />
      <MailFeedbackPreview />
    </div>
  )
}
