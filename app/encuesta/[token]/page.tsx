import type { Metadata } from "next"
import { EncuestaForm } from "@/components/encuesta/encuesta-form"
import { EncuestaMensaje } from "@/components/encuesta/encuesta-mensaje"
import { getEstadoLink } from "@/app/actions/feedback"
import { getUsuarioActual } from "@/lib/auth/current-user"
import { marcaDeEmail } from "@/lib/auth/dominios"
import { formatFechaLarga } from "@/lib/encuesta-mail-html"

export const metadata: Metadata = {
  title: "Feedback del evento · fyo",
  robots: { index: false, follow: false },
}

export default async function EncuestaTokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const [estado, usuario] = await Promise.all([getEstadoLink(token), getUsuarioActual()])
  const marca = marcaDeEmail(usuario?.email) === "amauta" ? "amauta" : "fyo"

  if (estado.estado === "ok") {
    const nombre = usuario?.nombre.split(" ")[0] ?? ""
    return <EncuestaForm token={token} eventoNombre={estado.eventoNombre} usuarioNombre={nombre} marca={marca} />
  }

  const mensajes = {
    respondido: {
      titulo: "Ya respondiste este formulario",
      texto: "Tu feedback quedó registrado. ¡Muchas gracias!",
    },
    vencido: {
      titulo: "El plazo para responder venció",
      texto: estado.fechaLimite
        ? `El formulario estuvo disponible hasta el ${formatFechaLarga(estado.fechaLimite)}.`
        : "El formulario ya no está disponible.",
    },
    otro_usuario: {
      titulo: "Este link es personal",
      texto: "Fue enviado a otra casilla. Ingresá con la cuenta que recibió el mail.",
    },
    sin_base: {
      titulo: "Formulario no disponible",
      texto: "Todavía no está configurado. Probá de nuevo más tarde.",
    },
    invalido: {
      titulo: "Link inválido",
      texto: "Revisá que hayas abierto el link completo del mail.",
    },
  } as const

  const m = mensajes[estado.estado]
  return <EncuestaMensaje titulo={m.titulo} texto={m.texto} marca={marca} />
}
