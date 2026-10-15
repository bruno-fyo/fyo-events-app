import { MES_LARGO } from "@/lib/constants"
import { TEMAS, esc, footerHtml, safeUrl, type MarcaAgenda } from "@/lib/agenda-html"

const DIA_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]

export const DIAS_HABILES_DISPONIBLE = 2
export const DIAS_HABILES_EXTENSION = 1

export type TipoMailFeedback = "original" | "recordatorio"

// Suma días hábiles (saltea sábado y domingo). Fechas en "AAAA-MM-DD".
export function sumarDiasHabiles(fecha: string, dias: number): string {
  const [y, m, d] = fecha.split("-").map(Number)
  const actual = new Date(Date.UTC(y, m - 1, d))
  let restantes = dias
  while (restantes > 0) {
    actual.setUTCDate(actual.getUTCDate() + 1)
    const dow = actual.getUTCDay()
    if (dow !== 0 && dow !== 6) restantes--
  }
  return actual.toISOString().slice(0, 10)
}

export function hoyAR(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date())
}

export function fechaAR(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(iso))
}

// "2026-03-13" (viernes) → "2026-03-17" (martes): día del envío + 2 días hábiles.
export function fechaLimiteFeedback(fechaEnvio: string): string {
  return sumarDiasHabiles(fechaEnvio, DIAS_HABILES_DISPONIBLE)
}

// Feriados no se descuentan por ahora: solo se saltean sábados y domingos.
export function fechaLimiteRecordatorio(fechaReenvio: string): string {
  return sumarDiasHabiles(fechaReenvio, DIAS_HABILES_EXTENSION)
}

export function formatFechaLarga(fecha: string): string {
  const [y, m, d] = fecha.split("-").map(Number)
  const f = new Date(Date.UTC(y, m - 1, d))
  return `${DIA_SEMANA[f.getUTCDay()]} ${f.getUTCDate()} de ${MES_LARGO[f.getUTCMonth()]} de ${f.getUTCFullYear()}`
}

export function asuntoFeedback(eventoNombre: string, tipo: TipoMailFeedback = "original"): string {
  return tipo === "recordatorio"
    ? `Recordatorio: tu feedback de ${eventoNombre} sigue pendiente`
    : `Feedback del evento: ${eventoNombre}`
}

type Datos = {
  marca: MarcaAgenda
  eventoNombre: string
  fechaEvento: string
  lugar?: string
  // Fecha límite del link en "AAAA-MM-DD" (ya calculada en días hábiles).
  fechaLimite: string
  link: string
  tipo?: TipoMailFeedback
}

export function buildEncuestaMailHtml({
  marca,
  eventoNombre,
  fechaEvento,
  lugar,
  fechaLimite,
  link,
  tipo = "original",
}: Datos): string {
  const tema = TEMAS[marca]
  const href = safeUrl(link)
  const limite = formatFechaLarga(fechaLimite)
  const donde = lugar ? ` en ${esc(lugar)}` : ""
  const esRecordatorio = tipo === "recordatorio"
  const etiqueta = esRecordatorio ? "Recordatorio · Feedback pendiente" : "Feedback de colaboradores"
  const intro = esRecordatorio
    ? `Todavía no recibimos tu feedback sobre <b style="color:#2c3940;">${esc(eventoNombre)}</b> (${esc(fechaEvento)}${donde}).<br><br>
                Tu opinión y el registro de los clientes con los que te encontraste nos ayudan a medir el resultado del evento. Te pedimos que lo completes antes de la nueva fecha límite.`
    : `Gracias por participar en <b style="color:#2c3940;">${esc(eventoNombre)}</b> el ${esc(fechaEvento)}${donde}.<br><br>
                Nos importa conocer tu opinión sobre el evento y saber con qué clientes te encontraste. Te lleva un par de minutos.`
  const disponible = esRecordatorio
    ? `Extendimos el plazo: disponible hasta el <b>${esc(limite)}</b>.`
    : `Disponible hasta el <b>${esc(limite)}</b>.`

  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(asuntoFeedback(eventoNombre, tipo))}</title>${
    tema.fuenteUrl
      ? `
<!--[if !mso]><!--><link href="${tema.fuenteUrl}" rel="stylesheet" type="text/css"><!--<![endif]-->`
      : ""
  }
<!--[if mso]>
<style type="text/css">
  table {border-collapse:collapse;}
  .fallback-font {font-family:Arial, sans-serif !important;}
</style>
<![endif]-->
<style type="text/css">
  body, table, td, a {-webkit-text-size-adjust:100%; -ms-text-size-adjust:100%;}
  img {-ms-interpolation-mode:bicubic; border:0; outline:none; text-decoration:none;}
  body {margin:0; padding:0; width:100% !important; background-color:#e9edf0;}
  @media only screen and (max-width:700px) {
    .container {width:100% !important;}
    .px {padding-left:24px !important; padding-right:24px !important;}
    .hero-pad {padding:36px 24px 32px 24px !important;}
    .headline {font-size:26px !important;}
  }
</style>
</head>
<body style="margin:0; padding:0; background-color:#e9edf0;">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e9edf0;">
    <tr>
      <td align="center" style="padding:30px 16px;">

        <table role="presentation" class="container" width="680" cellpadding="0" cellspacing="0" border="0" style="width:680px; max-width:680px; background-color:#ffffff; border-radius:24px; overflow:hidden; box-shadow:0 24px 60px rgba(10,40,60,0.18);">

          <!-- HERO -->
          <tr>
            <td class="hero-pad" bgcolor="${tema.heroBase}" style="background-color:${tema.heroBase}; background-image:${tema.heroGradiente}; padding:44px 40px 40px 40px; border-radius:24px 24px 0 0;">
              <img src="${tema.logo}" alt="${tema.nombre}" height="${tema.logoAlto}" style="display:block; height:${tema.logoAlto}px; width:auto; border:0;">
              <div class="fallback-font" style="font-family:${tema.fuente}; font-size:11px; font-weight:600; letter-spacing:3px; text-transform:uppercase; color:${tema.heroEtiqueta}; padding:34px 0 10px 0;">${etiqueta}</div>
              <div class="headline fallback-font" style="font-family:${tema.fuente}; font-size:30px; line-height:1.15; font-weight:700; color:#ffffff;">${esc(eventoNombre)}</div>
            </td>
          </tr>

          <!-- CUERPO -->
          <tr>
            <td class="px" style="padding:30px 24px 10px 24px;">

              <div class="fallback-font" style="font-family:${tema.fuente}; font-size:14px; line-height:1.6; color:#54626a;">
                <b style="color:#2c3940;">¡Hola!</b><br>
                ${intro}
              </div>

              <!-- CARD FORMULARIO -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; border:1px solid ${tema.bordeCard}; border-radius:18px; margin:24px 0 16px 0;">
                <tr>
                  <td style="padding:22px 24px 20px 24px;">
                    <div class="fallback-font" style="font-family:${tema.fuente}; font-size:16px; font-weight:700; color:${tema.principal}; text-transform:uppercase; padding-bottom:8px;">Formulario de feedback</div>
                    <div class="fallback-font" style="font-family:${tema.fuente}; font-size:14px; line-height:1.55; color:#1A2B35;">
                      ${disponible}
                    </div>
                    <div class="fallback-font" style="font-family:${tema.fuente}; font-size:13px; line-height:1.55; color:#97999B; padding-top:4px;">
                      El link es personal y se puede responder una sola vez.
                    </div>
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;"><tr>
                      <td valign="top"><a href="${esc(href)}" class="fallback-font" style="color:${tema.principal}; font-family:${tema.fuente}; font-size:14px; font-weight:700; line-height:20px; text-decoration:underline; white-space:nowrap;">Completar formulario &rarr;</a></td>
                    </tr></table>
                  </td>
                </tr>
              </table>

              <!-- CIERRE -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${tema.fondoCierre}; border-radius:14px; margin-top:8px;">
                <tr>
                  <td class="fallback-font" style="padding:18px 22px; font-family:${tema.fuente}; font-size:13.5px; line-height:1.55; color:#54626a;">
                    ¡Muchas gracias!<br>
                    <b style="color:#2c3940;">Equipo ${tema.nombre}</b> · Área Marketing y Comunicación
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <tr><td height="24" style="font-size:0; line-height:0;">&nbsp;</td></tr>
${footerHtml(marca)}

        </table>

      </td>
    </tr>
  </table>

</body>
</html>`
}
