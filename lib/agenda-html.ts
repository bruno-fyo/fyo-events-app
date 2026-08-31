import type { Evento } from "@/lib/eventos-data"
import { BRAND } from "@/lib/constants"

const GRAD = `linear-gradient(135deg, ${BRAND.dark} 0%, ${BRAND.main} 100%)`

function esc(s: string): string {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function eventoCard(e: Evento): string {
  const tieneForm = Boolean(e.formsLink)
  const primaryHref = tieneForm ? e.formsLink : e.web || "#"
  const primaryLabel = tieneForm ? "Inscribirse al evento" : "Ver sitio del evento"
  const participacion = e.participacion?.length ? e.participacion.join(" · ") : ""

  const rows: string[] = []
  const addRow = (label: string, value: string) => {
    if (!value) return
    rows.push(
      `<tr>
        <td style="padding:4px 12px 4px 0;color:#97999B;font-size:13px;white-space:nowrap;vertical-align:top;">${esc(label)}</td>
        <td style="padding:4px 0;color:#1A2B35;font-size:13px;">${esc(value)}</td>
      </tr>`,
    )
  }
  addRow("Fecha", e.fecha)
  addRow("Horario", e.horario)
  addRow("Ubicación", e.ubicacion)
  addRow("Participación", participacion)
  addRow("Propuesta", e.propuesta)
  if (e.contacto?.nombre) {
    addRow("Contacto", `${e.contacto.nombre}${e.contacto.email ? ` (${e.contacto.email})` : ""}`)
  }

  const outlookBtn = e.outlookLink
    ? `<a href="${esc(e.outlookLink)}" style="display:inline-block;margin-left:8px;padding:9px 16px;border-radius:6px;border:1px solid ${BRAND.main};color:${BRAND.main};text-decoration:none;font-size:13px;font-weight:600;">Agendar en Outlook</a>`
    : ""

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:1px solid #E0F4F8;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:18px 20px;">
        <h3 style="margin:0 0 10px;font-size:17px;color:${BRAND.dark};font-family:'Poppins',Arial,sans-serif;">${esc(e.nombre)}</h3>
        <table role="presentation" cellpadding="0" cellspacing="0">${rows.join("")}</table>
        <div style="margin-top:14px;">
          <a href="${esc(primaryHref)}" style="display:inline-block;padding:9px 16px;border-radius:6px;background:${BRAND.main};color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">${primaryLabel}</a>
          ${outlookBtn}
        </div>
      </td>
    </tr>
  </table>`
}

export function buildAgendaHtml(mesLabel: string, eventos: Evento[]): string {
  const cards = eventos.map(eventoCard).join("")
  const mesUpper = mesLabel.toUpperCase()
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Agenda ${esc(mesLabel)} · fyo</title></head>
<body style="margin:0;padding:0;background:#f5f7f8;font-family:'Poppins',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7f8;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:14px;overflow:hidden;">
        <tr>
          <td style="background:${GRAD};padding:28px 32px;">
            <div style="font-size:26px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">fyo</div>
            <div style="display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,0.18);color:#ffffff;font-size:12px;font-weight:600;letter-spacing:0.5px;">EVENTOS · ${esc(mesUpper)}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 8px;">
            <p style="margin:0 0 16px;font-size:15px;color:#1A2B35;line-height:1.6;">¡Hola! Te acercamos el cronograma de eventos de ${esc(mesLabel)} para que no te pierdas ninguna de nuestras propuestas.</p>
            <div style="display:inline-block;margin-bottom:20px;padding:6px 14px;border-radius:999px;background:${BRAND.light};color:${BRAND.dark};font-size:13px;font-weight:600;">Agenda ${esc(mesLabel)}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:0 32px 8px;">
            ${cards || `<p style="color:#97999B;font-size:14px;">No hay eventos cargados para este mes.</p>`}
          </td>
        </tr>
        <tr>
          <td style="padding:12px 32px 28px;">
            <p style="margin:0;font-size:14px;color:#1A2B35;line-height:1.6;">¡Muchas gracias!<br><strong>Equipo fyo</strong> | Área Marketing y Comunicación</p>
          </td>
        </tr>
        <tr>
          <td style="background:${GRAD};padding:20px 32px;text-align:center;">
            <div style="font-size:20px;font-weight:700;color:#ffffff;">fyo</div>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}
