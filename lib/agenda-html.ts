import { comunicacionDe, participacionDe, tiposParticipacionDe, type Evento } from "@/lib/eventos-data"
import { MES_LARGO, esWebinar as esWebinarCualquiera } from "@/lib/constants"

const LOGO_BLANCO =
  "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/LOGO%20fyo%20Blanco%20sin%20fondo-DlOvvyDNtr2UoyxF45m7FBFHaKrkxd.png"

// Los mails necesitan URLs absolutas para las imágenes.
const ISO_AMAUTA_BLANCO =
  "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/iso_a_amauta_blanco-UYZ2xK3TOMWuvco7EZsnK6z6xJaqzw.png"

const LOGO_AMAUTA_BLANCO =
  "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/LogoAmauta-blanco-4eGr8quoXC99QIhby1IENAjenv5YPM.png"

export type MarcaAgenda = "fyo" | "amauta"

export type Tema = {
  nombre: string
  fuente: string
  fuenteUrl?: string
  principal: string
  heroBase: string
  heroGradiente: string
  heroEtiqueta: string
  bordeCard: string
  fondoCierre: string
  logo: string
  logoAlto: number
}

export const TEMAS: Record<MarcaAgenda, Tema> = {
  fyo: {
    nombre: "fyo",
    fuente: "'Poppins',Arial,sans-serif",
    principal: "#006880",
    heroBase: "#0c2c3e",
    heroGradiente: "linear-gradient(135deg,#0c2c3e 0%,#006880 70%,#008EAA 100%)",
    heroEtiqueta: "#8fd3e3",
    bordeCard: "#e2effa",
    fondoCierre: "#f2f6f8",
    logo: LOGO_BLANCO,
    logoAlto: 32,
  },
  amauta: {
    nombre: "Amauta",
    fuente: "'Titillium Web',Arial,sans-serif",
    fuenteUrl:
      "https://fonts.googleapis.com/css2?family=Titillium+Web:wght@300;400;600;700&display=swap",
    principal: "#623b2a",
    heroBase: "#1d1b16",
    heroGradiente: "linear-gradient(135deg,#1d1b16 0%,#4a2c1f 70%,#623b2a 100%)",
    heroEtiqueta: "#d9c3b6",
    bordeCard: "#efe6e0",
    fondoCierre: "#f6f1ee",
    logo: LOGO_AMAUTA_BLANCO,
    logoAlto: 22,
  },
}

const REDES = [
  {
    href: "https://www.facebook.com/talentos.fyo",
    alt: "Facebook",
    img: "https://mcusercontent.com/c0116394aa27809518922fd69/images/b14fc591-f5a2-4e75-ce17-98c9b895bb99.png",
  },
  {
    href: "https://www.instagram.com/fyoonline/",
    alt: "Instagram",
    img: "https://mcusercontent.com/c0116394aa27809518922fd69/images/252d483d-6808-5e84-bb1f-4dd739ad170f.png",
  },
  {
    href: "https://x.com/fyoOnline",
    alt: "X",
    img: "https://mcusercontent.com/c0116394aa27809518922fd69/images/15fe0a25-0970-b8b9-4172-014610774dc6.png",
  },
  {
    href: "https://www.linkedin.com/company/fyo-com",
    alt: "LinkedIn",
    img: "https://mcusercontent.com/c0116394aa27809518922fd69/images/c3a9107c-5d36-1054-51f8-824e545ab1fd.png",
  },
]

export function esc(s: string): string {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

// Solo se permiten links http(s) en los botones, para no inyectar javascript: u otros esquemas.
export function safeUrl(url: string | undefined): string {
  if (!url) return ""
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : ""
}

// "10 al 12 de Marzo de 2026".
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

function fila(label: string, value: string): string {
  if (!value) return ""
  return `
                      <tr>
                        <td class="lbl" valign="top" width="140" style="width:140px; padding:5px 12px 5px 0; color:#97999B; white-space:nowrap;">${esc(label)}</td>
                        <td class="val" valign="top" style="padding:5px 0; color:#1A2B35;">${esc(value)}</td>
                      </tr>`
}

const DIA_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]

function rangoHorario(inicio: string, fin: string): string {
  if (inicio && fin) return `${inicio} a ${fin} h`
  if (inicio) return `${inicio} h`
  return ""
}

// "2026-11-02" → "Lunes 2/11/2026".
function fechaCorta(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  if (!y || !m || !d) return ""
  const nombreDia = DIA_SEMANA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${nombreDia} ${d}/${m}/${y}`
}

// Una línea por día: "Lunes 2/11/2026 - 09:00 a 10:00 h".
export function lineasFechas(e: Evento): string[] {
  const dias = (e.dias ?? []).filter((d) => d.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha))
  if (!dias.length) {
    const ini = e.fechaInicio ? fechaCorta(e.fechaInicio) : ""
    const fin = e.fechaFin && e.fechaFin !== e.fechaInicio ? fechaCorta(e.fechaFin) : ""
    const fecha = ini ? (fin ? `${ini} al ${fin}` : ini) : fechaLarga(e)
    return fecha ? [[fecha, e.horario].filter(Boolean).join(" - ")] : []
  }
  return dias.map((d) =>
    [fechaCorta(d.fecha), rangoHorario(d.horaInicio, d.horaFin)].filter(Boolean).join(" - "),
  )
}

// Carpeta con el material audiovisual cargado del evento (la misma que muestra la ficha).
export function materialAudiovisualDe(e: Evento, marca: MarcaAgenda): string {
  return safeUrl(comunicacionDe(e, marca).carpeta) || safeUrl(e.spLink)
}

function filaLineas(label: string, lineas: string[]): string {
  if (!lineas.length) return ""
  return `
                      <tr>
                        <td class="lbl" valign="top" width="140" style="width:140px; padding:5px 12px 5px 0; color:#97999B; white-space:nowrap;">${esc(label)}</td>
                        <td class="val" valign="top" style="padding:5px 0; color:#1A2B35;">${lineas.map(esc).join("<br>")}</td>
                      </tr>`
}

// Link de texto plano (sin caja): Outlook deforma los rectángulos al reenviar.
function boton(href: string, texto: string, tema: Tema): string {
  return `<td valign="top" style="padding:0 20px 0 0;"><a href="${esc(href)}" class="fallback-font" style="color:${tema.principal}; font-family:${tema.fuente}; font-size:14px; font-weight:700; line-height:20px; text-decoration:underline; white-space:nowrap;">${esc(texto)} &rarr;</a></td>`
}

function eventoCard(e: Evento, tema: Tema, marca: MarcaAgenda, conMaterial: boolean): string {
  const contacto = e.contacto?.nombre
    ? `${e.contacto.nombre}${e.contacto.email ? ` (${e.contacto.email})` : ""}`
    : ""

  const webinar = esWebinarCualquiera(e)
  const fechas = lineasFechas(e)
  // El texto completo de participación tiene prioridad; los tipos quedan como respaldo.
  const participacion = webinar
    ? ""
    : participacionDe(e, marca).trim() || tiposParticipacionDe(e, marca).filter(Boolean).join(", ")
  const filas = [
    filaLineas(fechas.length > 1 ? "Fechas y horarios" : "Fecha y horario", fechas),
    fila("Descripción", e.descripcion),
    fila("Participación", participacion),
    webinar ? fila("Disertantes", e.propuesta) : "",
    fila("Contacto", contacto),
  ].join("")

  const outlook = safeUrl(e.outlookLink)
  // Webinars: link de inscripción (forms o web). Jornadas: link a la información del evento.
  const link = webinar ? safeUrl(e.formsLink) || safeUrl(e.web) : safeUrl(e.web)
  const material = conMaterial ? materialAudiovisualDe(e, marca) : ""
  const botones = [
    link ? boton(link, webinar ? "Inscribirse al webinar" : "Más información", tema) : "",
    material ? boton(material, "Material audiovisual", tema) : "",
    outlook ? boton(outlook, "Agendar en Outlook", tema) : "",
  ].join("")
  const acciones = botones
    ? `
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;"><tr>${botones}</tr></table>`
    : ""

  return `
              <!-- CARD EVENTO -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; border:1px solid ${tema.bordeCard}; border-radius:18px; margin-bottom:16px;">
                <tr>
                  <td style="padding:22px 24px 20px 24px;">
                    <div class="fallback-font" style="font-family:${tema.fuente}; font-size:18px; font-weight:700; color:${tema.principal}; text-transform:uppercase; padding-bottom:12px;">${esc(e.nombre)}</div>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="fallback-font" style="font-family:${tema.fuente}; font-size:14px; line-height:1.45;">${filas}
                    </table>${acciones}
                  </td>
                </tr>
              </table>
              <!-- /CARD EVENTO -->`
}

export function footerHtml(marca: MarcaAgenda): string {
  const tema = TEMAS[marca]
  const redes = REDES.map(
    (r) =>
      `<td style="padding:0 6px;"><a href="${r.href}"><img src="${r.img}" alt="${r.alt}" width="38" height="38" style="display:block;width:38px;height:38px;"></a></td>`,
  ).join("\n                  ")

  return     marca === "amauta"
      ? `
          <!-- FOOTER AMAUTA -->
          <tr>
            <td style="padding:0 24px 28px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#623b2a" style="background-color:#623b2a; border-radius:18px;">
                <tr>
                  <td valign="middle" class="fallback-font" style="padding:30px 32px; font-family:${tema.fuente}; color:#ffffff;">
                    <div style="font-size:28px; line-height:1.15; font-weight:300;">Evolucionando</div>
                    <div style="font-size:28px; line-height:1.15; font-weight:700;">la agricultura</div>
                  </td>
                  <td valign="middle" align="right" width="96" style="padding:30px 32px 30px 0; width:96px;">
                    <img src="${ISO_AMAUTA_BLANCO}" alt="Amauta" width="64" style="display:block; width:64px; height:auto; border:0;">
                  </td>
                </tr>
              </table>
              <table border="0" cellpadding="0" cellspacing="0" align="center" style="margin-top:20px;">
                <tr>
                  <td>
                    <a href="https://www.amauta.ag" style="color:#623b2a; font-family:${tema.fuente}; font-size:13px; font-weight:500; letter-spacing:-0.03em; text-decoration:none; border-bottom:1px solid #e3d5cc; padding-bottom:2px;">www.amauta.ag</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>`
      : `
          <!-- FOOTER -->
          <tr>
            <td align="center" style="background-color:#f0f6f8; padding:28px 40px 32px; border-top:1px solid #c8dde3;">

              <p style="color:#5a7e87; font-family:${tema.fuente}; font-size:10px; font-weight:600; letter-spacing:0.2em; text-transform:uppercase; margin:0 0 16px 0;">Potenciamos tu valor</p>

              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:18px auto 0 auto;">
                <tr>
                  ${redes}
                </tr>
              </table>

              <table border="0" cellpadding="0" cellspacing="0" align="center" style="margin-top:18px;">
                <tr>
                  <td>
                    <a href="https://www.fyo.com" style="color:#008EAA; font-family:${tema.fuente}; font-size:13px; font-weight:500; letter-spacing:-0.03em; text-decoration:none; border-bottom:1px solid #c5dfe6; padding-bottom:2px;">www.fyo.com</a>
                  </td>
                </tr>
              </table>

            </td>
          </tr>`
}

// mesNombre: "Septiembre". anio: "2026".
export function buildAgendaHtml(
  mesNombre: string,
  anio: string,
  eventos: Evento[],
  marca: MarcaAgenda = "fyo",
  sinMaterial: ReadonlySet<string> = new Set(),
): string {
  const tema = TEMAS[marca]
  const titulo = `${mesNombre} ${anio}`.trim()
  const mesMinuscula = mesNombre.toLowerCase()
  const cards = eventos.length
    ? eventos.map((e) => eventoCard(e, tema, marca, !sinMaterial.has(String(e.id)))).join("")
    : `
              <div class="fallback-font" style="font-family:${tema.fuente}; font-size:14px; color:#97999B; padding:8px 2px 16px;">No hay eventos cargados para este mes.</div>`

  const footer = footerHtml(marca)

  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<title>Agenda ${esc(mesNombre)} · ${tema.nombre}</title>${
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
    .headline {font-size:27px !important;}
    .lbl {display:block !important; width:auto !important; padding-bottom:0 !important;}
    .val {display:block !important; padding-top:2px !important; white-space:normal !important;}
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
              <div class="fallback-font" style="font-family:${tema.fuente}; font-size:11px; font-weight:600; letter-spacing:3px; text-transform:uppercase; color:${tema.heroEtiqueta}; padding:34px 0 10px 0;">Agenda de eventos</div>
              <div class="headline fallback-font" style="font-family:${tema.fuente}; font-size:32px; line-height:1.15; font-weight:700; color:#ffffff;">${esc(titulo)}</div>
            </td>
          </tr>

          <!-- CUERPO -->
          <tr>
            <td class="px" style="padding:30px 24px 10px 24px;">

              <!-- INTRO -->
              <div class="fallback-font" style="font-family:${tema.fuente}; font-size:14px; line-height:1.6; color:#54626a;">
                <b style="color:#2c3940;">¡Hola!</b><br>
                Te acercamos el cronograma de eventos de ${esc(mesMinuscula)} para que puedas agendarlos y/o hacerlos extensivos a tus clientes en los casos en que sean abiertos.
              </div>

              <div style="font-family:${tema.fuente}; font-size:11px; font-weight:600; letter-spacing:3px; text-transform:uppercase; color:#9aa7af; padding:26px 0 14px 2px;">EVENTOS DEL MES</div>
${cards}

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
${footer}

        </table>

      </td>
    </tr>
  </table>

</body>
</html>`
}
