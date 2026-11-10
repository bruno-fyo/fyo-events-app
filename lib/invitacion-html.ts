import type { Evento } from "@/lib/eventos-data"
import { comunicacionDe } from "@/lib/eventos-data"
import { TEMAS, esc, safeUrl, footerHtml, lineasFechas, type MarcaAgenda, type Tema } from "@/lib/agenda-html"

export type TipoInvitacion = "primer" | "actualizacion" | "confirmados"

const ETIQUETA_TIPO: Record<TipoInvitacion, string> = {
  primer: "Clientes a invitar",
  actualizacion: "Actualización de confirmados",
  confirmados: "Clientes confirmados",
}

export type Confirmado = {
  grupo: string
  desarrollo: string
  categoria: string
  actividad: string
  asesor: string
  nombre: string
  posicion: string
}

export type ConfirmadoMail = Confirmado & { nuevo?: boolean }

export const COLUMNAS_CONFIRMADOS: { key: keyof Confirmado; label: string }[] = [
  { key: "grupo", label: "Grupo económico" },
  { key: "desarrollo", label: "Desarrollo comercial" },
  { key: "categoria", label: "Categoría" },
  { key: "actividad", label: "Actividad" },
  { key: "asesor", label: "Asesor comercial" },
  { key: "nombre", label: "Nombre y apellido" },
  { key: "posicion", label: "Posición" },
]

export const CONFIRMADO_VACIO: Confirmado = {
  grupo: "",
  desarrollo: "",
  categoria: "",
  actividad: "",
  asesor: "",
  nombre: "",
  posicion: "",
}

export type Colaborador = {
  area: string
  nombre: string
  disertante: boolean
}

export const COLABORADOR_VACIO: Colaborador = { area: "", nombre: "", disertante: false }

export function normalizarTexto(s: string): string {
  return (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9@.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

// Identifica a una persona entre envíos para marcar quiénes son nuevos.
export function claveConfirmado(c: Confirmado): string {
  return `${normalizarTexto(c.nombre)}|${normalizarTexto(c.grupo)}`
}

export function introPorDefecto(tipo: TipoInvitacion, evento: Pick<Evento, "nombre">): string {
  if (tipo === "primer") return `Ayer comenzamos a invitar por email a nuestros clientes al ${evento.nombre}.`
  if (tipo === "confirmados") return `Les compartimos el listado final de clientes confirmados al ${evento.nombre}.`
  return "Actualizo el listado de clientes confirmados hasta el momento."
}

export function asuntoInvitacion(evento: Pick<Evento, "nombre">): string {
  return `${evento.nombre} | CLIENTES A INVITAR`
}

export function responsableDe(evento: Evento, marca: MarcaAgenda) {
  const c = marca === "amauta" && evento.contactoAmauta?.nombre ? evento.contactoAmauta : evento.contacto
  return c?.nombre ? c : null
}

export function linksInvitacion(evento: Evento, marca: MarcaAgenda) {
  const com = comunicacionDe(evento, marca)
  return {
    invitados: safeUrl(com.invitados),
    flyer: safeUrl(com.carpeta) || safeUrl(evento.spLink),
    inscripcion: safeUrl(evento.formsLink) || safeUrl(evento.web),
  }
}

function parrafo(texto: string, tema: Tema): string {
  return esc(texto)
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p class="fallback-font" style="margin:0 0 12px 0; font-family:${tema.fuente}; font-size:14px; line-height:1.6; color:#54626a;">${p.replace(/\n/g, "<br>")}</p>`,
    )
    .join("")
}

function filaDato(label: string, valor: string, tema: Tema): string {
  if (!valor) return ""
  return `
                      <tr>
                        <td valign="top" width="130" style="width:130px; padding:5px 12px 5px 0; color:#97999B; white-space:nowrap;">${esc(label)}</td>
                        <td valign="top" style="padding:5px 0; color:#1A2B35; font-family:${tema.fuente};">${valor}</td>
                      </tr>`
}

function link(href: string, texto: string, tema: Tema): string {
  return `<a href="${esc(href)}" class="fallback-font" style="color:${tema.principal}; font-family:${tema.fuente}; font-size:14px; font-weight:700; line-height:22px; text-decoration:underline;">${esc(texto)} &rarr;</a>`
}

function tablaConfirmados(filas: ConfirmadoMail[], tema: Tema): string {
  if (!filas.length) {
    return `<p class="fallback-font" style="margin:0; font-family:${tema.fuente}; font-size:13.5px; color:#97999B;">Todavía no hay clientes confirmados.</p>`
  }
  const celda = "padding:7px 8px; border-bottom:1px solid #e3e8eb; vertical-align:top;"
  const head = COLUMNAS_CONFIRMADOS.map(
    (c) =>
      `<th align="left" style="padding:8px; background-color:${tema.fondoCierre}; color:#2c3940; font-weight:700; font-size:11.5px; border-bottom:1px solid #d7dee2; white-space:nowrap;">${esc(c.label)}</th>`,
  ).join("")
  const body = filas
    .map((f) => {
      const fondo = f.nuevo ? ` background-color:${tema.bordeCard};` : ""
      const pill = f.nuevo
        ? ` <span style="display:inline-block; padding:1px 6px; border-radius:8px; background-color:${tema.principal}; color:#ffffff; font-size:9.5px; font-weight:700; letter-spacing:0.5px; vertical-align:1px;">NUEVO</span>`
        : ""
      return `<tr>${COLUMNAS_CONFIRMADOS.map((c) => {
        const valor = esc(f[c.key])
        const estilo = c.key === "grupo" || c.key === "nombre" ? " font-weight:700; color:#1A2B35;" : " color:#3d4a52;"
        return `<td style="${celda}${fondo}${estilo}">${valor}${c.key === "grupo" ? pill : ""}</td>`
      }).join("")}</tr>`
    })
    .join("")
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="fallback-font" style="font-family:${tema.fuente}; font-size:12px; line-height:1.4; border:1px solid #d7dee2; border-collapse:collapse;"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
}

function tablaColaboradores(filas: Colaborador[], tema: Tema): string {
  const celda = "padding:7px 8px; border-bottom:1px solid #e3e8eb; vertical-align:top;"
  const th = (label: string, align = "left") =>
    `<th align="${align}" style="padding:8px; background-color:${tema.fondoCierre}; color:#2c3940; font-weight:700; font-size:11.5px; border-bottom:1px solid #d7dee2; white-space:nowrap;">${esc(label)}</th>`
  const body = filas
    .map(
      (f) =>
        `<tr><td style="${celda} color:#3d4a52;">${esc(f.area)}</td><td style="${celda} font-weight:700; color:#1A2B35;">${esc(f.nombre)}</td><td align="center" style="${celda} color:#1A2B35; font-weight:700;">${f.disertante ? "X" : ""}</td></tr>`,
    )
    .join("")
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="fallback-font" style="font-family:${tema.fuente}; font-size:12px; line-height:1.4; border:1px solid #d7dee2; border-collapse:collapse;"><thead><tr>${th("Área")}${th("Nombre y apellido")}${th("Disertante", "center")}</tr></thead><tbody>${body}</tbody></table>`
}

export type DatosInvitacion = {
  evento: Evento
  marca: MarcaAgenda
  tipo: TipoInvitacion
  intro: string
  nota: string
  responsableComercial: string
  confirmados: ConfirmadoMail[]
  colaboradores?: Colaborador[]
  // En la vista previa se marca el hueco del responsable si falta completarlo.
  vistaPrevia?: boolean
}

// cuerpo: solo el bloque del mail (se usa al responder dentro del hilo, debajo
// del cual Outlook deja el historial). html: documento completo.
export function buildInvitacionHtml(d: DatosInvitacion): { html: string; cuerpo: string } {
  const tema = TEMAS[d.marca]
  const { evento } = d
  const links = linksInvitacion(evento, d.marca)
  const respComercial = d.responsableComercial.trim()
  const nuevos = d.confirmados.filter((c) => c.nuevo).length
  const total = d.confirmados.length

  const fechas = lineasFechas(evento)
  const datos = [
    filaDato(fechas.length > 1 ? "Fechas y horarios" : "Fecha y horario", fechas.map(esc).join("<br>"), tema),
    filaDato("Lugar", esc(evento.ubicacion), tema),
    filaDato("Resp. comercial", esc(respComercial), tema),
  ].join("")

  const resumen =
    total === 0
      ? ""
      : `${total === 1 ? "Ya tenemos 1 confirmado" : `Ya tenemos ${total} confirmados`}${
          d.tipo !== "primer" && nuevos ? ` · ${nuevos} ${nuevos === 1 ? "nuevo" : "nuevos"} desde el último envío` : ""
        }.`

  // El envío final ya no invita a nadie más: sin listado de invitados ni flyer.
  const esFinal = d.tipo === "confirmados"
  const linkInvitados = esFinal ? "" : links.invitados
  const refuerzo = !esFinal && links.flyer ? [link(links.flyer, "Flyer y forms para compartir", tema)] : []
  const nombreResp = respComercial
    ? esc(respComercial)
    : d.vistaPrevia
      ? `<span style="background-color:#fff3c4; color:#8a6d00; padding:0 4px; border-radius:4px;">[responsable comercial]</span>`
      : ""
  const sumarAlguien =
    !esFinal && nombreResp
      ? `Si desean sumar a alguien más, escríbannos a mí o a ${nombreResp}, responsable comercial del evento.<br><br>`
      : ""

  const cuerpo = `
<table role="presentation" class="container" width="680" cellpadding="0" cellspacing="0" border="0" style="width:680px; max-width:680px; background-color:#ffffff; border-radius:24px; overflow:hidden; border:1px solid #e3e8eb;">
  <tr>
    <td class="hero-pad" bgcolor="${tema.heroBase}" style="background-color:${tema.heroBase}; background-image:${tema.heroGradiente}; padding:40px 40px 36px 40px; border-radius:24px 24px 0 0;">
      <img src="${tema.logo}" alt="${tema.nombre}" height="${tema.logoAlto}" style="display:block; height:${tema.logoAlto}px; width:auto; border:0;">
      <div class="fallback-font" style="font-family:${tema.fuente}; font-size:11px; font-weight:600; letter-spacing:3px; text-transform:uppercase; color:${tema.heroEtiqueta}; padding:30px 0 10px 0;">${ETIQUETA_TIPO[d.tipo]}</div>
      <div class="headline fallback-font" style="font-family:${tema.fuente}; font-size:28px; line-height:1.2; font-weight:700; color:#ffffff;">${esc(evento.nombre)}</div>
    </td>
  </tr>
  <tr>
    <td class="px" style="padding:28px 28px 8px 28px;">
      <p class="fallback-font" style="margin:0 0 8px 0; font-family:${tema.fuente}; font-size:14px; font-weight:700; color:#2c3940;">¡Hola a todos!</p>
      ${parrafo(d.intro, tema)}

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; border:1px solid ${tema.bordeCard}; border-radius:16px; margin:6px 0 16px 0;">
        <tr>
          <td style="padding:18px 22px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="fallback-font" style="font-family:${tema.fuente}; font-size:14px; line-height:1.45;">${datos}
            </table>${
              linkInvitados
                ? `
            <div style="padding-top:12px;">${link(linkInvitados, "Listado de clientes a invitar", tema)}</div>`
                : ""
            }
          </td>
        </tr>
      </table>
${
  d.nota.trim()
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${tema.fondoCierre}; border-radius:14px; margin:0 0 16px 0;">
        <tr><td style="padding:14px 20px 4px 20px;">${parrafo(d.nota, tema)}</td></tr>
      </table>`
    : ""
}
      <div class="fallback-font" style="font-family:${tema.fuente}; font-size:11px; font-weight:600; letter-spacing:3px; text-transform:uppercase; color:#9aa7af; padding:10px 0 8px 2px;">Clientes confirmados</div>
      ${resumen ? `<p class="fallback-font" style="margin:0 0 10px 2px; font-family:${tema.fuente}; font-size:13.5px; color:#54626a;">${esc(resumen)}</p>` : ""}
      ${tablaConfirmados(d.confirmados, tema)}
${
  d.colaboradores?.length
    ? `
      <div class="fallback-font" style="font-family:${tema.fuente}; font-size:11px; font-weight:600; letter-spacing:3px; text-transform:uppercase; color:#9aa7af; padding:24px 0 8px 2px;">Colaboradores confirmados</div>
      <p class="fallback-font" style="margin:0 0 10px 2px; font-family:${tema.fuente}; font-size:13.5px; color:#54626a;">${d.colaboradores.length === 1 ? "1 colaborador" : `${d.colaboradores.length} colaboradores`} de ${esc(tema.nombre)}.</p>
      ${tablaColaboradores(d.colaboradores, tema)}`
    : ""
}
${
  refuerzo.length
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${tema.bordeCard}; border-radius:16px; margin:20px 0 0 0;">
        <tr>
          <td style="padding:16px 22px;">
            <div class="fallback-font" style="font-family:${tema.fuente}; font-size:13.5px; color:#54626a; padding-bottom:6px;">Para reforzar la invitación por WhatsApp:</div>
            ${refuerzo.join("<br>")}
          </td>
        </tr>
      </table>`
    : ""
}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${tema.fondoCierre}; border-radius:14px; margin-top:20px;">
        <tr>
          <td class="fallback-font" style="padding:18px 22px; font-family:${tema.fuente}; font-size:13.5px; line-height:1.55; color:#54626a;">
            ${sumarAlguien}¡Gracias!<br>
            <b style="color:#2c3940;">Equipo ${tema.nombre}</b> · Área Marketing y Comunicación
          </td>
        </tr>
      </table>
    </td>
  </tr>
  <tr><td height="24" style="font-size:0; line-height:0;">&nbsp;</td></tr>
${footerHtml(d.marca)}
</table>`

  const html = `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(evento.nombre)} · ${tema.nombre}</title>${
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
  body {margin:0; padding:0; width:100% !important; background-color:#e9edf0;}
  @media only screen and (max-width:700px) {
    .container {width:100% !important;}
    .px {padding-left:18px !important; padding-right:18px !important;}
    .hero-pad {padding:32px 22px 28px 22px !important;}
    .headline {font-size:24px !important;}
  }
</style>
</head>
<body style="margin:0; padding:0; background-color:#e9edf0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e9edf0;">
    <tr>
      <td align="center" style="padding:30px 16px;">${cuerpo}
      </td>
    </tr>
  </table>
</body>
</html>`

  return { html, cuerpo: `<div style="padding:12px 0;">${cuerpo}</div>` }
}
