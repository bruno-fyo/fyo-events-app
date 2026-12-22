// Envío vía Microsoft Graph con permiso delegado Mail.Send: el mail sale desde
// la cuenta del usuario logueado, usando el token de Microsoft de su sesión.
export const GRAPH_TOKEN_COOKIE = "ms_graph_at"
// Azure emite tokens de ~60-90 min; lo descartamos antes para no usar uno vencido.
export const GRAPH_TOKEN_MAX_AGE = 55 * 60

export class GraphAuthError extends Error {}

// Pausado hasta que Tecnología revise el envío: el login ya no pide Mail.Send,
// así que sin esto cada envío caería en un pedido de reconexión sin salida.
export const ENVIO_MAIL_HABILITADO = false
export const MENSAJE_ENVIO_PAUSADO =
  "El envío de mails desde el sitio está pausado mientras Tecnología lo revisa."

const destinos = (lista: string[]) => lista.map((address) => ({ emailAddress: { address } }))

// Solo usa Mail.Send (sin aprobación de administrador). Las actualizaciones
// salen con "RE: <asunto original>" a los mismos destinatarios, así Outlook
// las agrupa en la misma conversación. Responder sobre el mail original
// exigiría Mail.ReadWrite, que el tenant de fyo no habilita sin admin.
export async function enviarMailEnHilo(opts: {
  token: string
  para: string[]
  cc: string[]
  subject: string
  html: string
  esRespuesta: boolean
}): Promise<{ enHilo: boolean }> {
  const res = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST",
    headers: { Authorization: `Bearer ${opts.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        subject: opts.esRespuesta ? `RE: ${opts.subject}` : opts.subject,
        body: { contentType: "HTML", content: opts.html },
        toRecipients: destinos(opts.para),
        ccRecipients: destinos(opts.cc),
      },
      saveToSentItems: true,
    }),
    cache: "no-store",
  })
  if (res.status === 401 || res.status === 403) throw new GraphAuthError(`graph_auth_${res.status}`)
  if (res.status !== 202) throw new Error(`graph_send_${res.status}`)
  return { enHilo: opts.esRespuesta }
}

export async function enviarMailHtml(opts: {
  token: string
  to: string
  subject: string
  html: string
}) {
  const res = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST",
    headers: { Authorization: `Bearer ${opts.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        subject: opts.subject,
        body: { contentType: "HTML", content: opts.html },
        toRecipients: [{ emailAddress: { address: opts.to } }],
      },
      saveToSentItems: false,
    }),
    cache: "no-store",
  })
  if (res.status === 401 || res.status === 403) throw new GraphAuthError(`graph_auth_${res.status}`)
  // Graph responde 202 Accepted cuando el mail quedó encolado.
  if (res.status !== 202) throw new Error(`graph_send_${res.status}`)
}
