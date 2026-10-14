// Envío vía Microsoft Graph con permiso delegado Mail.Send: el mail sale desde
// la cuenta del usuario logueado, usando el token de Microsoft de su sesión.
export const GRAPH_TOKEN_COOKIE = "ms_graph_at"
// Azure emite tokens de ~60-90 min; lo descartamos antes para no usar uno vencido.
export const GRAPH_TOKEN_MAX_AGE = 55 * 60

export class GraphAuthError extends Error {}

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
