// Envío vía Microsoft Graph (Microsoft 365). Requiere una app registrada en el
// tenant corporativo con permiso de aplicación Mail.Send + admin consent.
const TENANT_ID = process.env.MICROSOFT_GRAPH_TENANT_ID
const CLIENT_ID = process.env.MICROSOFT_GRAPH_CLIENT_ID
const CLIENT_SECRET = process.env.MICROSOFT_GRAPH_CLIENT_SECRET
const SENDER = process.env.MICROSOFT_GRAPH_SENDER_EMAIL

let tokenCache: { token: string; expiresAt: number } | null = null

export function graphConfigurado(): boolean {
  return Boolean(TENANT_ID && CLIENT_ID && CLIENT_SECRET && SENDER)
}

async function getToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt - 60_000 > Date.now()) return tokenCache.token

  const res = await fetch(`https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: CLIENT_ID!,
      client_secret: CLIENT_SECRET!,
      scope: "https://graph.microsoft.com/.default",
      grant_type: "client_credentials",
    }),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`graph_token_${res.status}`)
  const json = (await res.json()) as { access_token: string; expires_in: number }
  tokenCache = { token: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 }
  return json.access_token
}

export async function enviarMailHtml(opts: { to: string; subject: string; html: string }) {
  if (!graphConfigurado()) throw new Error("graph_no_configurado")
  const token = await getToken()
  const res = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(SENDER!)}/sendMail`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          subject: opts.subject,
          body: { contentType: "HTML", content: opts.html },
          toRecipients: [{ emailAddress: { address: opts.to } }],
        },
        saveToSentItems: false,
      }),
      cache: "no-store",
    },
  )
  // Graph responde 202 Accepted cuando el mail quedó encolado.
  if (res.status !== 202) throw new Error(`graph_send_${res.status}`)
}
