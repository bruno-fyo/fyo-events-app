// Envío vía Microsoft Graph con permiso delegado Mail.Send: el mail sale desde
// la cuenta del usuario logueado, usando el token de Microsoft de su sesión.
export const GRAPH_TOKEN_COOKIE = "ms_graph_at"
// Azure emite tokens de ~60-90 min; lo descartamos antes para no usar uno vencido.
export const GRAPH_TOKEN_MAX_AGE = 55 * 60

export class GraphAuthError extends Error {}
// El token es válido pero no tiene Mail.ReadWrite (hace falta para responder en el hilo).
export class GraphPermisoBandejaError extends GraphAuthError {}

const GRAPH = "https://graph.microsoft.com/v1.0"

async function graphJson<T>(token: string, path: string, init: RequestInit = {}): Promise<T | null> {
  const res = await fetch(`${GRAPH}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  })
  if (res.status === 401) throw new GraphAuthError("graph_auth_401")
  if (res.status === 403) throw new GraphPermisoBandejaError("graph_auth_403")
  if (!res.ok) throw new Error(`graph_${res.status}`)
  if (res.status === 202 || res.status === 204) return null
  const text = await res.text()
  return text ? (JSON.parse(text) as T) : null
}

export class GraphArchivoNoEncontradoError extends Error {}

// Descarga un archivo de OneDrive/SharePoint a partir de su link de "Compartir",
// con el permiso delegado Files.Read.All del usuario logueado.
export async function descargarArchivoCompartido(token: string, url: string): Promise<ArrayBuffer> {
  const id = `u!${Buffer.from(url).toString("base64").replace(/=+$/, "").replace(/\//g, "_").replace(/\+/g, "-")}`
  const res = await fetch(`${GRAPH}/shares/${id}/driveItem/content`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  })
  if (res.status === 401) throw new GraphAuthError("graph_auth_401")
  if (res.status === 403) throw new GraphPermisoBandejaError("graph_auth_403")
  if (res.status === 404 || res.status === 400) throw new GraphArchivoNoEncontradoError(`graph_${res.status}`)
  if (!res.ok) throw new Error(`graph_${res.status}`)
  return res.arrayBuffer()
}

type MensajeGraph = { id: string; internetMessageId?: string; conversationId?: string; body?: { content?: string } }

const destinos = (lista: string[]) => lista.map((address) => ({ emailAddress: { address } }))

// Envía un mail nuevo o, si se pasa responderA (internetMessageId de un mail
// enviado antes), lo manda como "Responder a todos" dentro de esa cadena.
export async function enviarMailEnHilo(opts: {
  token: string
  para: string[]
  cc: string[]
  subject: string
  html: string
  cuerpo: string
  responderA?: string | null
}): Promise<{ internetMessageId: string | null; conversationId: string | null; enHilo: boolean }> {
  let original: MensajeGraph | null = null
  if (opts.responderA) {
    const filtro = encodeURIComponent(`internetMessageId eq '${opts.responderA.replace(/'/g, "''")}'`)
    const found = await graphJson<{ value: MensajeGraph[] }>(
      opts.token,
      `/me/messages?$filter=${filtro}&$select=id&$top=1`,
    )
    original = found?.value?.[0] ?? null
  }

  let borrador: MensajeGraph | null
  if (original) {
    borrador = await graphJson<MensajeGraph>(opts.token, `/me/messages/${original.id}/createReplyAll`, {
      method: "POST",
      body: "{}",
    })
    if (!borrador) throw new Error("graph_reply_draft")
    // Outlook deja el historial citado en el borrador: el mail nuevo va arriba.
    const previo = borrador.body?.content ?? ""
    const contenido = /<body[^>]*>/i.test(previo)
      ? previo.replace(/<body[^>]*>/i, (m) => `${m}${opts.cuerpo}`)
      : `${opts.cuerpo}${previo}`
    await graphJson(opts.token, `/me/messages/${borrador.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        body: { contentType: "HTML", content: contenido },
        toRecipients: destinos(opts.para),
        ccRecipients: destinos(opts.cc),
      }),
    })
  } else {
    borrador = await graphJson<MensajeGraph>(opts.token, "/me/messages", {
      method: "POST",
      body: JSON.stringify({
        subject: opts.subject,
        body: { contentType: "HTML", content: opts.html },
        toRecipients: destinos(opts.para),
        ccRecipients: destinos(opts.cc),
      }),
    })
    if (!borrador) throw new Error("graph_draft")
  }

  await graphJson(opts.token, `/me/messages/${borrador.id}/send`, { method: "POST" })
  return {
    internetMessageId: borrador.internetMessageId ?? null,
    conversationId: borrador.conversationId ?? null,
    enHilo: !!original,
  }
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
