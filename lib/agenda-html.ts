import type { Evento } from "@/lib/eventos-data"
import { BRAND, MES_LARGO } from "@/lib/constants"

const GRAD = `linear-gradient(135deg, ${BRAND.dark} 0%, ${BRAND.main} 100%)`

// Logo fyo blanco sin fondo (URL pública para que se vea al abrir/compartir el HTML).
const LOGO_BLANCO =
  "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/LOGO%20fyo%20Blanco%20sin%20fondo-DlOvvyDNtr2UoyxF45m7FBFHaKrkxd.png"

function esc(s: string): string {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

// Fecha con nombre de mes completo. "10 al 12 de Marzo de 2026".
function fechaLarga(e: Evento): string {
  const inicio = e.fechaInicio
  if (!inicio) return e.fecha
  const [y1, m1, d1] = inicio.split("-").map(Number)
  const ini = `${d1} de ${MES_LARGO[m1 - 1]} de ${y1}`
  const fin = e.fechaFin
  if (!fin || fin === inicio) return ini
  const [y2, m2, d2] = fin.split("-").map(Number)
  if (y1 === y2 && m1 === m2) return `${d1} al ${d2} de ${MES_LARGO[m1 - 1]} de ${y1}`
  if (y1 === y2) return `${d1} de ${MES_LARGO[m1 - 1]} al ${d2} de ${MES_LARGO[m2 - 1]} de ${y1}`
  return `${d1} de ${MES_LARGO[m1 - 1]} de ${y1} al ${d2} de ${MES_LARGO[m2 - 1]} de ${y2}`
}

function eventoCard(e: Evento): string {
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
  addRow("Fecha", fechaLarga(e))
  addRow("Horario", e.horario)
  addRow("Ubicación", e.ubicacion)
  addRow("Participación", participacion)
  addRow("Participación fyo", e.propuesta)
  if (e.contacto?.nombre) {
    addRow("Contacto", `${e.contacto.nombre}${e.contacto.email ? ` (${e.contacto.email})` : ""}`)
  }

  const outlookBtn = e.outlookLink
    ? `<a href="${esc(e.outlookLink)}" style="display:inline-block;padding:9px 16px;border-radius:6px;background:${BRAND.main};color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Agendar en Outlook</a>`
    : ""
  const inscribirseBtn = e.formsLink
    ? `<a href="${esc(e.formsLink)}" style="display:inline-block;margin-left:8px;padding:9px 16px;border-radius:6px;border:1px solid ${BRAND.main};color:${BRAND.main};text-decoration:none;font-size:13px;font-weight:600;">Inscribirse al evento</a>`
    : ""
  const acciones =
    outlookBtn || inscribirseBtn
      ? `<div style="margin-top:14px;">${outlookBtn}${inscribirseBtn}</div>`
      : ""

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:1px solid #E0F4F8;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:18px 20px;">
        <h3 style="margin:0 0 10px;font-size:17px;color:${BRAND.dark};font-family:'Poppins',Arial,sans-serif;">${esc(e.nombre)}</h3>
        <table role="presentation" cellpadding="0" cellspacing="0">${rows.join("")}</table>
        ${acciones}
      </td>
    </tr>
  </table>`
}

// mesNombre: nombre de mes completo, ej. "Mayo".
export function buildAgendaHtml(mesNombre: string, eventos: Evento[]): string {
  const cards = eventos.map(eventoCard).join("")
  const mesUpper = mesNombre.toUpperCase()
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Agenda ${esc(mesNombre)} · fyo</title></head>
<body style="margin:0;padding:0;background:#f5f7f8;font-family:'Poppins',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7f8;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:14px;overflow:hidden;">
        <tr>
          <td style="background:${GRAD};padding:28px 32px;">
            <img src="${LOGO_BLANCO}" alt="fyo" height="34" style="display:block;height:34px;width:auto;border:0;">
            <div style="display:inline-block;margin-top:12px;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,0.18);color:#ffffff;font-size:12px;font-weight:600;letter-spacing:0.5px;">EVENTOS · ${esc(mesUpper)}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 8px;">
            <p style="margin:0 0 12px;font-size:15px;color:#1A2B35;line-height:1.6;">¡Hola!</p>
            <p style="margin:0 0 16px;font-size:15px;color:#1A2B35;line-height:1.6;">Te acercamos el cronograma de eventos de ${esc(mesNombre)} para que puedas agendarlos y/o hacerlos extensivos a tus clientes en los casos en que sean abiertos.</p>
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
          <td style="background:${GRAD};padding:22px 32px;text-align:center;">
            <img src="${LOGO_BLANCO}" alt="fyo" height="26" style="display:inline-block;height:26px;width:auto;border:0;">
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}
