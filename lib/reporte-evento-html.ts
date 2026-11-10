import {
   tiposParticipacionDe,
  costosDe,
  type Evento,
} from "@/lib/eventos-data"
import {
  costoLabel,
  esWebinarSinDetalle,
  PARTICIPACION_OPCIONES,
  type Empresa,
} from "@/lib/constants"
import { formatARS } from "@/lib/format"
import { TEMAS, footerHtml, materialAudiovisualDe, type MarcaAgenda } from "@/lib/agenda-html"
import type { EncuentrosData } from "@/lib/powerbi/encuentros"
import type { EnvioFeedback, RespuestaFeedback } from "@/app/actions/feedback"

export type ReporteInput = {
  evento: Evento
  empresa: Empresa
  puedeVerCostos: boolean
  encuentros: { data: EncuentrosData; ejemplo: boolean } | null
  feedback: { envios: EnvioFeedback[]; respuestas: RespuestaFeedback[] } | null
}

type Paleta = {
  acento: string
  acentoGradiente: string
  acentoSuave: string
  cabeceraTabla: string
  bordeAcento: string
}

const PALETAS: Record<MarcaAgenda, Paleta> = {
  fyo: {
    acento: "#117D99",
    acentoGradiente: "linear-gradient(150deg,#2FB0CC 0%,#117D99 100%)",
    acentoSuave: "#E2F4F9",
    cabeceraTabla: "#0E4E68",
    bordeAcento: "rgba(17,125,153,0.14)",
  },
  amauta: {
    acento: "#623b2a",
    acentoGradiente: "linear-gradient(150deg,#8a5a43 0%,#623b2a 100%)",
    acentoSuave: "#F3E8E2",
    cabeceraTabla: "#4a2c1f",
    bordeAcento: "rgba(98,59,42,0.16)",
  },
}

const VERDE = "#2E9E4A"
const MES_CORTO = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

function esc(s: string | number | null | undefined): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function diaFecha(iso: string): string {
  const [y, m, d] = (iso || "").split("-").map(Number)
  if (!y || !m || !d) return iso || "—"
  return `${d} ${MES_CORTO[m - 1]} ${y}`
}

const num = (n: number, dec = 0) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: dec }).format(n)
const tn = (n: number) => `${num(n)} tn`
const ratio = (a: number, b: number) => (b > 0 ? (a / b) * 100 : 0)

type Ctx = { f: string; p: Paleta }

function bloque(ctx: Ctx, titulo: string, cuerpo: string, padTop = 26): string {
  return `
<tr>
<td style="padding:${padTop}px 36px 0;">
<div style="font-family:${ctx.f};font-weight:600;font-size:16px;color:#1A1A1A;margin-bottom:12px;">${esc(titulo)}</div>
${cuerpo}
</td>
</tr>`
}

function cajaGris(ctx: Ctx, contenido: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F9FB;border-radius:16px;border:1px solid #E3E7EB;">
<tr><td style="padding:18px 24px;font-family:${ctx.f};font-size:14px;line-height:1.6;color:#3A3A3A;">${contenido}</td></tr>
</table>`
}

function tabla(ctx: Ctx, columnas: { label: string; align?: "left" | "center" | "right" }[], filas: string[][]): string {
  const th = columnas
    .map(
      (c) =>
        `<th align="${c.align ?? "left"}" style="padding:10px 10px;font-family:${ctx.f};font-weight:600;font-size:11px;color:#FFFFFF;">${esc(c.label)}</th>`,
    )
    .join("")
  const tr = filas
    .map(
      (fila, i) =>
        `<tr style="background-color:${i % 2 ? "#F7F9FB" : "#FFFFFF"};">${fila
          .map(
            (celda, j) =>
              `<td align="${columnas[j]?.align ?? "left"}" style="padding:9px 10px;font-family:${ctx.f};font-size:12px;color:#3A3A3A;border-top:1px solid #E3E7EB;">${celda}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("")
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;border:1px solid #E3E7EB;border-radius:10px;overflow:hidden;">
<tr style="background-color:${ctx.p.cabeceraTabla};">${th}</tr>
${tr}
</table>`
}

function kpi(ctx: Ctx, valor: string, label: string, opts: { destacado?: boolean; color?: string } = {}): string {
  const fondo = opts.destacado
    ? `background-color:${ctx.p.acento};background-image:${ctx.p.acentoGradiente};`
    : `background:#FFFFFF;border:1px solid ${ctx.p.bordeAcento};`
  const colorValor = opts.destacado ? "#FFFFFF" : opts.color ?? ctx.p.acento
  const colorLabel = opts.destacado ? ctx.p.acentoSuave : "#5A5A5A"
  return `<td width="25%" align="center" style="padding:0 5px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${fondo}border-radius:14px;">
<tr><td align="center" valign="top" style="padding:16px 6px;">
<div style="font-family:${ctx.f};font-weight:800;font-size:22px;line-height:28px;color:${colorValor};">${esc(valor)}</div>
<div style="font-family:${ctx.f};font-weight:500;font-size:9px;line-height:12px;height:24px;color:${colorLabel};margin-top:6px;text-transform:uppercase;letter-spacing:0.3px;">${esc(label)}</div>
</td></tr>
</table>
</td>`
}

function barra(ctx: Ctx, porcentaje: number, color = ctx.p.acento): string {
  const w = Math.max(0, Math.min(100, Math.round(porcentaje)))
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#E6ECEF;border-radius:6px;">
<tr>${
    w > 0
      ? `<td width="${w}%" height="10" style="background-color:${color};border-radius:6px;font-size:0;line-height:0;">&nbsp;</td>`
      : ""
  }${w < 100 ? `<td height="10" style="font-size:0;line-height:0;">&nbsp;</td>` : ""}</tr>
</table>`
}

const DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]
const MESES_LARGOS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]

function fechaLarga(iso: string | null | undefined, conAnio = true): string {
  const [y, m, d] = (iso || "").split("-").map(Number)
  if (!y || !m || !d) return ""
  const dia = DIAS_SEMANA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${dia} ${d} de ${MESES_LARGOS[m - 1]}${conAnio ? ` de ${y}` : ""}`
}

function rangoHoras(inicio?: string, fin?: string): string {
  if (inicio && fin) return `${inicio} a ${fin} hs.`
  if (inicio) return `desde ${inicio} hs.`
  return ""
}

function fechaTexto(e: Evento): string {
  const inicio = e.dias[0]?.fecha || e.fechaInicio
  const fin = e.dias.length > 1 ? e.dias[e.dias.length - 1].fecha : e.fechaFin
  const desde = fechaLarga(inicio)
  if (!desde) return e.fecha
  if (fin && fin !== inicio) return `${fechaLarga(inicio, false)} al ${fechaLarga(fin)}`
  return desde
}

function horarioTexto(e: Evento): string {
  if (e.dias.length > 1) {
    return e.dias
      .map((d) => `${fechaLarga(d.fecha, false)}: ${rangoHoras(d.horaInicio, d.horaFin) || "a confirmar"}`)
      .join("<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;")
  }
  const h = rangoHoras(e.horaInicio, e.horaFin)
  if (h) return h
  return e.horario ? e.horario.replace(/\s*h\.?$/, " hs.") : ""
}

function infoEvento(ctx: Ctx, e: Evento): string {
  const webinar = esWebinarSinDetalle(e)
  const horario = horarioTexto(e)
  const lineas = [`&#128197;&nbsp; ${esc(fechaTexto(e))}`]
  if (!webinar && e.ubicacion) lineas.push(`&#128205;&nbsp; ${esc(e.ubicacion)}`)
  if (horario) lineas.push(`&#128337;&nbsp; ${horario.split("<br>").map((p, i) => (i ? "<br>" + p : esc(p))).join("")}`)
  return `
<tr>
<td style="padding:24px 36px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F9FB;border-radius:16px;border:1px solid #E3E7EB;">
<tr><td style="padding:20px 24px;font-family:${ctx.f};font-weight:400;font-size:14px;line-height:1.8;color:#3A3A3A;">
${lineas.join("<br>\n")}
</td></tr>
</table>
</td>
</tr>`
}

function sobreElEvento(ctx: Ctx, e: Evento, empresa: Empresa): string {
  const webinar = esWebinarSinDetalle(e)
  const tipos = webinar ? [] : PARTICIPACION_OPCIONES.filter((op) => tiposParticipacionDe(e, empresa).includes(op))
  const descripcion = e.descripcion?.trim()
    ? bloque(ctx, "Sobre el evento", cajaGris(ctx, `<div style="white-space:pre-line;">${esc(e.descripcion.trim())}</div>`))
    : ""
  const participacion = tipos.length
    ? bloque(ctx, "Tipo de participación", cajaGris(ctx, esc(tipos.join(" · "))))
    : ""
  return descripcion + participacion
}

function salidaPrensa(ctx: Ctx, e: Evento, marca: MarcaAgenda): string {
  const url = materialAudiovisualDe(e, marca)
  if (!url) return ""
  const boton = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="background-color:${ctx.p.acento};background-image:${ctx.p.acentoGradiente};border-radius:10px;">
<tr><td style="padding:12px 22px;"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="font-family:${ctx.f};font-weight:600;font-size:14px;color:#FFFFFF;text-decoration:none;">Ver &rarr;</a></td></tr>
</table>`
  return bloque(ctx, "Link a salida en prensa y rrss", boton)
}

function feedbackKpis(ctx: Ctx, fb: ReporteInput["feedback"]): string {
  if (!fb) return ""
  const { envios, respuestas } = fb
  const enviados = envios.length || respuestas.length
  if (enviados === 0) return ""
  const calificadas = respuestas.map((r) => Number(r.calificacion)).filter((n) => Number.isFinite(n) && n > 0)
  const promedio = calificadas.length ? calificadas.reduce((a, b) => a + b, 0) / calificadas.length : 0
  const csat = calificadas.length ? `${num(ratio(promedio, 5))}%` : "-"
  const tasa = `${num(ratio(respuestas.length, enviados))}%`
  const fila = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
${kpi(ctx, String(enviados), "Destinatarios")}
${kpi(ctx, String(respuestas.length), "Respuestas")}
${kpi(ctx, tasa, "Tasa resp.", { destacado: true })}
${kpi(ctx, csat, "Satisfacción con el evento", { color: VERDE })}
</tr></table>`
  return bloque(ctx, "Feedback de los colaboradores", fila, 24)
}

function encuentrosBloques(ctx: Ctx, enc: ReporteInput["encuentros"]): string {
  if (!enc) return ""
  const { encuentros, porCategoria, cartera } = enc.data
  const aviso = enc.ejemplo
    ? `<div style="font-family:${ctx.f};font-size:11px;color:#8A8A8A;margin:-4px 0 10px;">Datos de ejemplo: la conexión con Power BI todavía no está configurada.</div>`
    : ""
  if (encuentros.length === 0) {
    return bloque(
      ctx,
      "Listado de clientes con los que se encontraron",
      cajaGris(ctx, "Todavía no hay encuentros cargados en el tablero para este evento."),
    )
  }

  const listado = bloque(
    ctx,
    "Listado de clientes con los que se encontraron",
    aviso +
      tabla(
        ctx,
        [{ label: "Grupo económico" }, { label: "Nombre" }, { label: "Posición" }],
        encuentros.map((x) => [`<strong style="color:#1A1A1A;">${esc(x.grupo)}</strong>`, esc(x.nombre), esc(x.puesto || "—")]),
      ),
  )

  const totalGrupos = porCategoria.reduce((s, c) => s + c.grupos, 0)
  const barrasCategorias = porCategoria
    .map(
      (c) => `<tr>
<td width="34%" style="padding:6px 0;font-family:${ctx.f};font-size:12px;color:#3A3A3A;">${esc(c.categoria)}</td>
<td style="padding:6px 10px;">${barra(ctx, ratio(c.grupos, totalGrupos))}</td>
<td width="40" align="right" style="padding:6px 0;font-family:${ctx.f};font-weight:600;font-size:12px;color:#1A1A1A;">${c.grupos}</td>
</tr>`,
    )
    .join("")
  const analisis = bloque(
    ctx,
    "Análisis por grupos económicos",
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F9FB;border-radius:16px;border:1px solid #E3E7EB;">
<tr><td style="padding:18px 24px${porCategoria.length ? " 8px" : ""};font-family:${ctx.f};font-size:14px;color:#3A3A3A;line-height:1.6;">
<strong style="color:${ctx.p.acento};">${cartera.grupos} GE</strong>
</td></tr>
${
  porCategoria.length
    ? `<tr><td style="padding:0 24px 18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${barrasCategorias}</table></td></tr>`
    : ""
}
</table>`,
  )

  const filaRep = (label: string, parte: number, total: number) => {
    const p = ratio(parte, total)
    return `<tr>
<td width="34%" style="padding:8px 0;font-family:${ctx.f};font-size:12px;color:#3A3A3A;">${esc(label)}<br><span style="font-size:10px;color:#8A8A8A;">${esc(tn(parte))} de ${esc(tn(total))}</span></td>
<td style="padding:8px 10px;">${barra(ctx, p)}</td>
<td width="56" align="right" style="padding:8px 0;font-family:${ctx.f};font-weight:700;font-size:13px;color:${ctx.p.acento};">${total > 0 ? `${num(p, 1)}%` : "—"}</td>
</tr>`
  }
  const representatividad = `
<tr>
<td style="padding:20px 36px 0;">
<div style="font-family:${ctx.f};font-weight:500;font-size:13px;color:#3A3A3A;margin-bottom:10px;">Representatividad de los GE frente al total de la cartera:</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${filaRep("Toneladas presupuestadas", cartera.presupuestoGrupos, cartera.presupuestoTotal)}
${filaRep("Toneladas reales", cartera.realGrupos, cartera.realTotal)}
</table>
</td>
</tr>`

  const porGrupo = new Map<string, { categoria: string; contactos: number }>()
  for (const x of encuentros) {
    const actual = porGrupo.get(x.grupo)
    if (actual) actual.contactos += 1
    else porGrupo.set(x.grupo, { categoria: x.categoria, contactos: 1 })
  }
  const listadoGe = bloque(
    ctx,
    `Listado de grupos económicos — ${cartera.linea}`,
    tabla(
      ctx,
      [{ label: "Grupo económico" }, { label: "Cat", align: "center" }, { label: "Contactos", align: "center" }],
      [...porGrupo.entries()]
        .sort((a, b) => a[0].localeCompare(b[0], "es"))
        .map(([grupo, g]) => [esc(grupo), esc(g.categoria || "—"), String(g.contactos)]),
    ),
    22,
  )

  return listado + analisis + representatividad + listadoGe
}

function comentariosBloque(ctx: Ctx, fb: ReporteInput["feedback"]): string {
  if (!fb) return ""
  const conTexto = fb.respuestas.filter((r) => r.comentario || r.negocio)
  if (conTexto.length === 0) return ""
  const items = conTexto
    .map(
      (r) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid ${ctx.p.bordeAcento};border-radius:12px;margin-bottom:10px;">
<tr><td style="padding:14px 18px;font-family:${ctx.f};font-size:13px;line-height:1.55;color:#3A3A3A;">
<div style="font-size:10px;font-weight:700;color:${ctx.p.acento};letter-spacing:1px;text-transform:uppercase;margin-bottom:4px;">Satisfacción ${r.calificacion}/5</div>
${r.comentario ? `<div style="font-style:italic;">&ldquo;${esc(r.comentario)}&rdquo;</div>` : ""}
${r.negocio ? `<div style="margin-top:6px;"><strong>Oportunidad de negocio:</strong> ${esc(r.negocio)}</div>` : ""}
<div style="font-size:11px;color:#8A8A8A;margin-top:6px;">${esc(r.email)}</div>
</td></tr>
</table>`,
    )
    .join("")
  return bloque(ctx, "Comentarios de los colaboradores", items, 22)
}

function inversionBloque(ctx: Ctx, e: Evento, empresa: Empresa, puedeVerCostos: boolean): string {
  if (!puedeVerCostos) return ""
  const c = costosDe(e, empresa)
  if (c.total <= 0) return ""
  const conceptos = (valores: Record<string, number>) =>
    Object.entries(valores)
      .filter(([, v]) => (v ?? 0) > 0)
      .map(([k]) => costoLabel(k))
      .join(" + ")
  const linea = (label: string, valor: number, detalle: string, ultima: boolean) => `<tr>
<td style="padding:8px 0 2px;font-family:${ctx.f};font-size:13px;color:#3A3A3A;">${esc(label)}</td>
<td align="right" style="padding:8px 0 2px;font-family:${ctx.f};font-weight:600;font-size:13px;color:#1A1A1A;">${valor > 0 ? esc(formatARS(valor)) : "-"}</td>
</tr>
<tr>
<td colspan="2" style="padding:0 0 8px;font-family:${ctx.f};font-size:11px;color:#8A8A8A;${ultima ? "" : "border-bottom:1px solid #E6E6E6;"}">${esc(detalle || "Sin conceptos cargados")}</td>
</tr>`
  return bloque(
    ctx,
    "Inversión total del evento",
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;background-image:linear-gradient(150deg,#FFFFFF 0%,#F2F7FA 100%);border:1px solid ${ctx.p.bordeAcento};border-radius:16px;">
<tr><td style="padding:20px 24px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${linea("Costos directos", c.directo, conceptos(c.detalle.directos), false)}
${linea("Costos indirectos", c.indirecto, conceptos(c.detalle.indirectos), true)}
</table>
</td></tr>
<tr><td style="padding:0 24px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${ctx.p.acento};background-image:${ctx.p.acentoGradiente};border-radius:10px;margin-top:8px;">
<tr>
<td style="padding:12px 16px;font-family:${ctx.f};font-weight:600;font-size:13px;color:#FFFFFF;">TOTAL</td>
<td align="right" style="padding:12px 16px;font-family:${ctx.f};font-weight:800;font-size:15px;color:#FFFFFF;">${esc(formatARS(c.total))}</td>
</tr>
</table>
</td></tr>
</table>`,
    28,
  )
}

export function generarReporteEventoHtml(input: ReporteInput): string {
  const { evento: e, empresa } = input
  const marca = (empresa === "amauta" ? "amauta" : "fyo") as MarcaAgenda
  const t = TEMAS[marca]
  const ctx: Ctx = { f: t.fuente, p: PALETAS[marca] }

  const cuerpo = [
    infoEvento(ctx, e),
    sobreElEvento(ctx, e, empresa),
    salidaPrensa(ctx, e, marca),
    feedbackKpis(ctx, input.feedback),
    encuentrosBloques(ctx, input.encuentros),
    comentariosBloque(ctx, input.feedback),
    inversionBloque(ctx, e, empresa, input.puedeVerCostos),
  ].join("")

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html lang="es" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>Reporte final · ${esc(e.nombre)} · ${esc(t.nombre)}</title>
<!--[if !mso]><!--><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" type="text/css">${
    t.fuenteUrl ? `<link href="${t.fuenteUrl}" rel="stylesheet" type="text/css">` : ""
  }<!--<![endif]-->
<!--[if mso]>
<style type="text/css">
  table {border-collapse:collapse;}
  .fallback-font {font-family:Arial, sans-serif !important;}
</style>
<![endif]-->
<style type="text/css">
    body, table, td, p, a, h1, h2, h3 { -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
    table, td { mso-table-lspace:0; mso-table-rspace:0; }
    img { -ms-interpolation-mode:bicubic; border:0; outline:none; text-decoration:none; display:block; }
    body { margin:0 !important; padding:0 !important; width:100% !important; }
    a { color:${ctx.p.acento}; text-decoration:none; }
    @media only screen and (max-width:700px) {
      .hero-pad {padding:36px 24px 32px 24px !important;}
      .headline {font-size:27px !important;}
    }
    @media print { * { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
</style>
</head>
<body style="margin:0;padding:0;background:#EDEFF2;font-family:${t.fuente};color:#1A1A1A;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EDEFF2;">
<tr>
<td align="center" style="padding:28px 16px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0" style="width:640px;max-width:640px;background:#FFFFFF;border:1px solid #B8BDC4;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(8,74,110,0.10);">
<!-- HERO -->
<tr>
<td class="hero-pad" bgcolor="${t.heroBase}" style="background-color:${t.heroBase}; background-image:${t.heroGradiente}; padding:44px 40px 40px 40px; border-radius:16px 16px 0 0;">
<img src="${t.logo}" alt="${esc(t.nombre)}" height="${t.logoAlto}" style="display:block; height:${t.logoAlto}px; width:auto; border:0;">
<div class="fallback-font" style="font-family:${t.fuente}; font-size:11px; font-weight:600; letter-spacing:3px; text-transform:uppercase; color:${t.heroEtiqueta}; padding:34px 0 10px 0;">Reporte de resultados</div>
<div class="headline fallback-font" style="font-family:${t.fuente}; font-size:32px; line-height:1.15; font-weight:700; color:#ffffff;">${esc(e.nombre)}</div>
</td>
</tr>
<!-- /HERO -->
${cuerpo}
<!-- CIERRE -->
<tr>
<td style="padding:28px 36px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${t.fondoCierre}; border-radius:14px;">
<tr>
<td class="fallback-font" style="padding:18px 22px; font-family:${t.fuente}; font-size:13.5px; line-height:1.55; color:#54626a;">
¡Muchas gracias!<br>
<b style="color:#2c3940;">Equipo ${esc(t.nombre)}</b> · Área Marketing y Comunicación
</td>
</tr>
</table>
</td>
</tr>
<!-- /CIERRE -->
<tr><td height="24" style="font-size:0; line-height:0;">&nbsp;</td></tr>
${footerHtml(marca)}
</table>
</td>
</tr>
</table>
</body>
</html>`
}
