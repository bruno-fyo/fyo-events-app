import {
  participacionDe,
  comunicacionDe,
  tiposParticipacionDe,
  costosDe,
  contactoDe,
  type Evento,
} from "@/lib/eventos-data"
import {
  catMeta,
  estadoMeta,
  costoLabel,
  esWebinarSinDetalle,
  PARTICIPACION_OPCIONES,
  type Empresa,
} from "@/lib/constants"
import { formatARS } from "@/lib/format"
import { TEMAS } from "@/lib/agenda-html"
import type { EncuentrosData } from "@/lib/powerbi/encuentros"
import type { EnvioFeedback, RespuestaFeedback } from "@/app/actions/feedback"

export type ReporteInput = {
  evento: Evento
  empresa: Empresa
  puedeVerCostos: boolean
  encuentros: { data: EncuentrosData; ejemplo: boolean } | null
  feedback: { envios: EnvioFeedback[]; respuestas: RespuestaFeedback[] } | null
}

const COLORES_TORTA = ["#006880", "#008EAA", "#5fb3c7", "#9fd3df", "#c9a227", "#0c2c3e"]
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

const tn = (n: number) => `${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(n)} tn`
const pct = (a: number, b: number) => (b > 0 ? `${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format((a / b) * 100)}%` : "—")

function seccion(titulo: string, cuerpo: string): string {
  return `<section class="sec"><h2>${esc(titulo)}</h2>${cuerpo}</section>`
}

function dato(label: string, valor: string): string {
  return `<div class="dato"><span>${esc(label)}</span><strong>${esc(valor)}</strong></div>`
}

function seccionDescripcion(e: Evento, empresa: Empresa): string {
  const est = estadoMeta(e.estado)
  const webinar = esWebinarSinDetalle(e)
  const contacto = contactoDe(e, empresa)
  const horario = e.dias.length > 1 ? "Ver cronograma" : e.horario || "A confirmar"
  let html = e.descripcion ? `<p class="texto">${esc(e.descripcion)}</p>` : `<p class="vacio">Pendiente de carga</p>`
  html += `<div class="grilla">${dato("Fecha", e.fecha)}${dato("Horario", horario)}${
    webinar ? "" : dato("Ubicación", e.ubicacion || "—")
  }${dato("Estado", est.label)}</div>`

  if (e.dias.length > 1) {
    html += `<h3>Cronograma</h3><table><tbody>${e.dias
      .map((d, i) => {
        const h = d.horaInicio && d.horaFin ? `${d.horaInicio} a ${d.horaFin} h` : d.horaInicio ? `Desde ${d.horaInicio} h` : "A confirmar"
        return `<tr><td><strong>Día ${i + 1}</strong> · ${esc(diaFecha(d.fecha))}</td><td class="num">${esc(h)}</td></tr>`
      })
      .join("")}</tbody></table>`
  }
  if (!webinar && e.auspiciantes) html += `<h3>Sponsors confirmados</h3><p class="texto">${esc(e.auspiciantes)}</p>`
  if (e.cats.length > 0) {
    html += `<h3>Categorías</h3><div class="chips">${e.cats
      .map((c) => {
        const cm = catMeta(c)
        return `<span class="chip" style="background:${cm.light};color:${cm.dark}">${esc(cm.label)}</span>`
      })
      .join("")}</div>`
  }
  if (contacto.nombre || contacto.email) {
    html += `<h3>Contacto responsable</h3><p class="texto"><strong>${esc(contacto.nombre || "—")}</strong>${
      contacto.cargo ? ` · ${esc(contacto.cargo)}` : ""
    }${contacto.email ? `<br><a href="mailto:${esc(contacto.email)}">${esc(contacto.email)}</a>` : ""}</p>`
  }
  if (e.web) html += `<h3>Sitio web</h3><p class="texto"><a href="${esc(e.web)}">${esc(e.web)}</a></p>`
  return seccion("Descripción", html)
}

function seccionParticipacion(e: Evento, empresa: Empresa): string {
  const texto = participacionDe(e, empresa)
  const tipos = esWebinarSinDetalle(e) ? [] : tiposParticipacionDe(e, empresa)
  const visibles = PARTICIPACION_OPCIONES.filter((op) => tipos.includes(op))
  if (!texto && visibles.length === 0) return ""
  let html = texto ? `<p class="texto pre">${esc(texto)}</p>` : ""
  if (visibles.length > 0) {
    html += `<h3>Tipo de participación</h3><div class="chips">${visibles
      .map((op) => `<span class="chip marca">${esc(op)}</span>`)
      .join("")}</div>`
  }
  return seccion("Participación", html)
}

function seccionDifusion(e: Evento, empresa: Empresa): string {
  const com = comunicacionDe(e, empresa)
  const carpeta = com.carpeta || e.spLink || ""
  if (!carpeta) return ""
  return seccion(
    "Material de difusión",
    `<p class="texto">Todo el material para difundir con clientes está en esta carpeta:</p><p><a class="boton" href="${esc(carpeta)}">Abrir carpeta</a></p>`,
  )
}

function seccionEncuentros(enc: ReporteInput["encuentros"]): string {
  if (!enc) return ""
  const { encuentros, porCategoria, cartera } = enc.data
  if (encuentros.length === 0) {
    return seccion("Encuentros con clientes", `<p class="vacio">Todavía no hay encuentros cargados en el tablero para este evento.</p>`)
  }
  const totalGrupos = porCategoria.reduce((s, c) => s + c.grupos, 0)
  let acumulado = 0
  const tramos = porCategoria.map((c, i) => {
    const desde = acumulado
    acumulado += totalGrupos > 0 ? (c.grupos / totalGrupos) * 360 : 0
    return `${COLORES_TORTA[i % COLORES_TORTA.length]} ${desde}deg ${acumulado}deg`
  })
  const leyenda = porCategoria
    .map(
      (c, i) =>
        `<li><span class="punto" style="background:${COLORES_TORTA[i % COLORES_TORTA.length]}"></span>${esc(c.categoria)}<strong>${c.grupos}</strong></li>`,
    )
    .join("")

  let html = enc.ejemplo
    ? `<p class="aviso">Datos de ejemplo: la conexión con Power BI todavía no está configurada.</p>`
    : ""
  html += `<div class="kpis">
    <div class="kpi"><span>Grupos económicos</span><strong>${cartera.grupos}</strong></div>
    <div class="kpi"><span>Cartera presupuestada</span><strong>${pct(cartera.presupuestoGrupos, cartera.presupuestoTotal)}</strong><small>${tn(cartera.presupuestoGrupos)} de ${tn(cartera.presupuestoTotal)}</small></div>
    <div class="kpi"><span>Cartera real</span><strong>${pct(cartera.realGrupos, cartera.realTotal)}</strong><small>${tn(cartera.realGrupos)} de ${tn(cartera.realTotal)}</small></div>
  </div>
  <p class="nota">Línea de servicio: ${esc(cartera.linea)} · presupuesto y real del ejercicio actual.</p>
  <h3>Grupos por categoría</h3>
  <div class="torta-wrap"><div class="torta" style="background:conic-gradient(${tramos.join(",")})"></div><ul class="leyenda">${leyenda}</ul></div>
  <h3>Listado de encuentros</h3>
  <table><thead><tr><th>Grupo económico</th><th>Categoría</th><th>Nombre y apellido</th><th>Puesto</th></tr></thead><tbody>${encuentros
    .map(
      (x) =>
        `<tr><td>${esc(x.grupo)}</td><td>${esc(x.categoria)}</td><td>${esc(x.nombre)}</td><td>${esc(x.puesto)}</td></tr>`,
    )
    .join("")}</tbody></table>`
  return seccion("Encuentros con clientes", html)
}

function seccionCostos(e: Evento, empresa: Empresa, puedeVerCostos: boolean): string {
  if (!puedeVerCostos) return ""
  const c = costosDe(e, empresa)
  if (c.total <= 0) return ""
  const filas = (valores: Record<string, number>) =>
    Object.entries(valores)
      .filter(([, v]) => (v ?? 0) > 0)
      .map(([k, v]) => `<tr><td>${esc(costoLabel(k))}</td><td class="num">${esc(formatARS(v))}</td></tr>`)
      .join("")
  const dir = filas(c.detalle.directos)
  const ind = filas(c.detalle.indirectos)
  let html = ""
  if (dir) html += `<h3>Costos directos</h3><table><tbody>${dir}</tbody></table>`
  if (ind) html += `<h3>Costos indirectos</h3><table><tbody>${ind}</tbody></table>`
  html += `<table class="totales"><tbody>
    <tr><td>Total directo</td><td class="num">${c.directo > 0 ? esc(formatARS(c.directo)) : "-"}</td></tr>
    <tr><td>Total indirecto</td><td class="num">${c.indirecto > 0 ? esc(formatARS(c.indirecto)) : "-"}</td></tr>
    <tr class="total"><td>Total</td><td class="num">${esc(formatARS(c.total))}</td></tr>
  </tbody></table>`
  return seccion("Costos", html)
}

function seccionFeedback(fb: ReporteInput["feedback"]): string {
  if (!fb) return ""
  const { envios, respuestas } = fb
  if (envios.length === 0 && respuestas.length === 0) {
    return seccion("Feedback", `<p class="vacio">Todavía no se envió la encuesta de feedback.</p>`)
  }
  const csat = respuestas.length
    ? new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(
        respuestas.reduce((s, r) => s + r.calificacion, 0) / respuestas.length,
      )
    : "—"
  const enviados = envios.length || respuestas.length
  let html = `<div class="kpis">
    <div class="kpi"><span>Encuestas enviadas</span><strong>${enviados}</strong></div>
    <div class="kpi"><span>Respuestas</span><strong>${respuestas.length}</strong><small>${pct(respuestas.length, enviados)} de respuesta</small></div>
    <div class="kpi"><span>CSAT promedio</span><strong>${csat}</strong><small>sobre 5</small></div>
  </div>`
  const conTexto = respuestas.filter((r) => r.comentario || r.negocio)
  if (conTexto.length > 0) {
    html += `<h3>Comentarios de los comerciales</h3>${conTexto
      .map(
        (r) => `<blockquote><div class="cal">CSAT ${r.calificacion}</div>${
          r.comentario ? `<p>${esc(r.comentario)}</p>` : ""
        }${r.negocio ? `<p class="negocio"><strong>Oportunidad de negocio:</strong> ${esc(r.negocio)}</p>` : ""}<cite>${esc(r.email)}</cite></blockquote>`,
      )
      .join("")}`
  }
  return seccion("Feedback", html)
}

export function generarReporteEventoHtml(input: ReporteInput): string {
  const { evento: e, empresa } = input
  const t = TEMAS[empresa]
  const est = estadoMeta(e.estado)
  const generado = new Intl.DateTimeFormat("es-AR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date())

  const cuerpo = [
    seccionDescripcion(e, empresa),
    seccionParticipacion(e, empresa),
    seccionDifusion(e, empresa),
    seccionEncuentros(input.encuentros),
    seccionCostos(e, empresa, input.puedeVerCostos),
    seccionFeedback(input.feedback),
  ]
    .filter(Boolean)
    .join("")

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reporte · ${esc(e.nombre)}</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
${t.fuenteUrl ? `<link href="${t.fuenteUrl}" rel="stylesheet">` : ""}
<style>
  *{box-sizing:border-box}
  body{margin:0;background:${t.fondoCierre};font-family:${t.fuente};color:#1f2a30;line-height:1.5;font-size:14px}
  .hoja{max-width:860px;margin:0 auto;background:#fff;min-height:100vh}
  header{background:${t.heroGradiente};color:#fff;padding:32px 40px}
  header img{height:${t.logoAlto}px;display:block;margin-bottom:24px}
  .etiqueta{color:${t.heroEtiqueta};font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin:0}
  header h1{margin:6px 0 10px;font-size:28px;line-height:1.2}
  .meta{display:flex;flex-wrap:wrap;gap:8px;font-size:13px}
  .meta span{background:rgba(255,255,255,.16);border-radius:999px;padding:3px 10px}
  main{padding:8px 40px 32px}
  .sec{padding:24px 0;border-bottom:1px solid ${t.bordeCard}}
  .sec:last-child{border-bottom:0}
  h2{font-size:18px;margin:0 0 14px;color:${t.principal}}
  h3{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#6b7a82;margin:20px 0 8px}
  .texto{margin:0 0 4px}.pre{white-space:pre-line}
  .vacio{color:#6b7a82;font-style:italic;margin:0}
  .grilla{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:14px}
  .dato{border:1px solid ${t.bordeCard};border-radius:10px;padding:10px 12px}
  .dato span{display:block;font-size:11px;text-transform:uppercase;color:#6b7a82}
  .chips{display:flex;flex-wrap:wrap;gap:6px}
  .chip{border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600}
  .chip.marca{background:${t.principal};color:#fff;border-radius:8px}
  a{color:${t.principal}}
  .boton{display:inline-block;background:${t.principal};color:#fff;text-decoration:none;border-radius:8px;padding:8px 14px;font-weight:600}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{text-align:left;font-size:11px;text-transform:uppercase;color:#6b7a82;border-bottom:2px solid ${t.bordeCard};padding:8px}
  td{padding:8px;border-bottom:1px solid ${t.bordeCard};vertical-align:top}
  .num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
  .totales{margin-top:16px}
  .totales .total td{background:${t.principal};color:#fff;font-weight:700;font-size:15px}
  .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
  .kpi{border:1px solid ${t.bordeCard};border-radius:10px;padding:12px}
  .kpi span{display:block;font-size:11px;text-transform:uppercase;color:#6b7a82}
  .kpi strong{display:block;font-size:24px;color:${t.principal}}
  .kpi small{color:#6b7a82;font-size:12px}
  .nota{font-size:12px;color:#6b7a82;margin:8px 0 0}
  .aviso{border:1px dashed ${t.principal};background:${t.fondoCierre};border-radius:8px;padding:8px 12px;font-size:12px;margin:0 0 14px}
  .torta-wrap{display:flex;align-items:center;gap:24px}
  .torta{width:140px;height:140px;border-radius:50%;flex-shrink:0;-webkit-mask:radial-gradient(circle,transparent 42%,#000 43%);mask:radial-gradient(circle,transparent 42%,#000 43%)}
  .leyenda{list-style:none;margin:0;padding:0;flex:1}
  .leyenda li{display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid ${t.bordeCard}}
  .leyenda strong{margin-left:auto}
  .punto{width:10px;height:10px;border-radius:50%;flex-shrink:0}
  blockquote{margin:0 0 10px;border:1px solid ${t.bordeCard};border-radius:10px;padding:12px 14px}
  blockquote p{margin:4px 0}
  blockquote cite{font-size:12px;color:#6b7a82;font-style:normal}
  .cal{font-size:11px;font-weight:700;color:${t.principal}}
  footer{padding:16px 40px;font-size:12px;color:#6b7a82;border-top:1px solid ${t.bordeCard}}
  @media (max-width:640px){header,main,footer{padding-left:20px;padding-right:20px}.kpis,.grilla{grid-template-columns:1fr}.torta-wrap{flex-direction:column;align-items:flex-start}}
  @media print{body{background:#fff}header,.totales .total td,.chip,.torta{-webkit-print-color-adjust:exact;print-color-adjust:exact}.sec{break-inside:avoid}}
</style>
</head>
<body>
<div class="hoja">
  <header>
    <img src="${t.logo}" alt="${esc(t.nombre)}">
    <p class="etiqueta">Reporte del evento</p>
    <h1>${esc(e.nombre)}</h1>
    <div class="meta"><span>${esc(est.label)}</span><span>${esc(e.fecha)}</span>${
      e.ubicacion && !esWebinarSinDetalle(e) ? `<span>${esc(e.ubicacion)}</span>` : ""
    }${e.ejercicio ? `<span>Ejercicio ${esc(e.ejercicio)}</span>` : ""}</div>
  </header>
  <main>${cuerpo}</main>
  <footer>Generado el ${esc(generado)} · Equipo ${esc(t.nombre)} · Área Marketing y Comunicación</footer>
</div>
</body>
</html>`
}
