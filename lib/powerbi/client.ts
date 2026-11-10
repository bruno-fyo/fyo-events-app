// Conexión de solo lectura al modelo semántico de Power BI mediante una app de
// Entra ID (service principal) con acceso de "Visor" al área de trabajo
// "Marketing" (capacidad compartida Pro). Consulta con la API executeQueries (DAX).

export type FilaPbi = Record<string, unknown>

export class PowerBiNoConfigurado extends Error {}

const ENV = {
  tenant: process.env.POWERBI_TENANT_ID,
  clientId: process.env.POWERBI_CLIENT_ID,
  secret: process.env.POWERBI_CLIENT_SECRET,
  workspace: process.env.POWERBI_WORKSPACE_ID,
  dataset: process.env.POWERBI_DATASET_ID,
}

export function powerBiConfigurado(): boolean {
  return Object.values(ENV).every(Boolean)
}

let tokenCache: { token: string; vence: number } | null = null

async function obtenerToken(): Promise<string> {
  if (tokenCache && tokenCache.vence > Date.now() + 60_000) return tokenCache.token
  const res = await fetch(`https://login.microsoftonline.com/${ENV.tenant}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: ENV.clientId!,
      client_secret: ENV.secret!,
      scope: "https://analysis.windows.net/powerbi/api/.default",
    }),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`No se pudo autenticar contra Power BI (${res.status}).`)
  const json = (await res.json()) as { access_token: string; expires_in: number }
  tokenCache = { token: json.access_token, vence: Date.now() + json.expires_in * 1000 }
  return json.access_token
}

// Las claves que devuelve Power BI vienen como "Tabla[Columna]"; nos quedamos con
// la columna normalizada (sin tildes, espacios ni mayúsculas) para tolerar
// pequeñas diferencias de nombre en el modelo.
export function normalizarClave(k: string): string {
  const col = k.match(/\[([^\]]+)\]$/)?.[1] ?? k
  return col
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
}

export async function ejecutarDax(query: string): Promise<FilaPbi[]> {
  if (!powerBiConfigurado()) throw new PowerBiNoConfigurado()
  const token = await obtenerToken()
  const res = await fetch(
    `https://api.powerbi.com/v1.0/myorg/groups/${ENV.workspace}/datasets/${ENV.dataset}/executeQueries`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ queries: [{ query }], serializerSettings: { includeNulls: true } }),
      cache: "no-store",
    },
  )
  const json = (await res.json().catch(() => null)) as {
    results?: { tables?: { rows?: FilaPbi[] }[]; error?: { message?: string } }[]
    error?: { message?: string; code?: string; "pbi.error"?: { details?: { detail?: { value?: string } }[] } }
  } | null
  if (!res.ok || json?.error || json?.results?.[0]?.error) {
    const detalle =
      json?.error?.["pbi.error"]?.details?.[0]?.detail?.value ||
      json?.results?.[0]?.error?.message ||
      json?.error?.message ||
      `HTTP ${res.status}`
    throw new Error(detalle)
  }
  const filas = json?.results?.[0]?.tables?.[0]?.rows ?? []
  return filas.map((f) => {
    const out: FilaPbi = {}
    for (const [k, v] of Object.entries(f)) out[normalizarClave(k)] = v
    return out
  })
}
