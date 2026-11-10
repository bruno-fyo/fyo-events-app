import { confirmadosDelListado } from "./invitados-excel"

self.onmessage = (e: MessageEvent<ArrayBuffer>) => {
  try {
    self.postMessage({ ok: true, lectura: confirmadosDelListado(e.data) })
  } catch (err) {
    self.postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) })
  }
}
