// Informe de la semana · cálculo puro (sin React). Semana de domingo a sábado.
// Da EXACTAMENTE lo mismo que resumen() de gbh_informe_semanal.py (gbh-server), para que el correo
// del domingo y la ventana de la app digan las mismas cifras. Si se toca uno, se toca el otro y se
// regeneran los casos comunes: py test_informe_casos_gen.py → tests/motorInforme.cases.mjs.
export const MIN_DIAS = 3, META_PASOS = 10000, META_SUENO = 420;
export const TOMAS = ["Desayuno", "Almuerzo", "Comida", "Merienda", "Cena"];

const red = (x) => Math.floor(x + 0.5);
export const red1 = (x) => Math.floor(x * 10 + 0.5) / 10;
const num = (v) => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : v === true ? 1 : 0; return Number.isFinite(n) ? n : 0; };
const suma = (xs) => xs.reduce((a, b) => a + b, 0);
const pct = (a, b) => (!b ? 0 : a >= b ? 100 : Math.min(99, red((a / b) * 100)));
const dia = (s) => String(s).slice(0, 10);
export const masDias = (f, n) => { const d = new Date(`${f}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dow = (f) => new Date(`${f}T12:00:00Z`).getUTCDay() || 7;

// Día de Madrid en que se generó el plan: el mismo que usa el servidor, esté donde esté el móvil.
let fmtMadrid = null;
function diaMadrid(ms) {
  try {
    fmtMadrid = fmtMadrid || new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    return fmtMadrid.format(ms);
  } catch { return new Date(ms).toISOString().slice(0, 10); }
}
const instante = (s) => { const t = String(s); return Date.parse(/([zZ]|[+-]\d\d:?\d\d)$/.test(t) ? t : /T|\d \d/.test(t) ? `${t.replace(" ", "T")}Z` : t); };

function previsto(plan, toma, d) {
  const c = plan?.[toma]?.[String(d)];
  return c && typeof c === "object" && c.Nombre_Receta ? num(c.Calorias_Totales) : null;
}
function kcalItem(i) {
  const q = i?.q == null ? 1 : num(i.q);
  if (i?.t === "rec") return num(i.kcal) * q;
  if (i?.t === "ing") return (num(i.k) * num(i.ug) * q) / 100;
  return num(i?.kcal);
}
// kcal de una toma apuntada → [kcal, se sabe], o null si no hay nada apuntado.
function real(estado, det, prev) {
  if (!estado) return null;
  const de = (k) => suma((Array.isArray(det?.[k]) ? det[k] : []).map(kcalItem)), extras = de("extras");
  if (estado === "seguida") return [prev + extras, true];
  if (estado === "saltada") return [extras, true];
  if (estado === "menos") return [prev * (num(det?.frac) || 0.5) + extras, true];
  if (estado === "anadida") return [prev + de("items") + extras, true];
  return det?.conocido === true ? [de("items") + extras, true] : [extras, false];
}
// El plan vigente ese día: el último generado hasta entonces.
function planDe(planes, fecha) {
  let mejor = null;
  for (const p of planes) if (p.dia <= fecha && (!mejor || p.ms > mejor.ms)) mejor = p;
  return mejor?.json || null;
}

function bloque(porDia, planes, ini, sueno) {
  const fechas = [0, 1, 2, 3, 4, 5, 6].map((i) => masDias(ini, i));
  const plan = {}, estado = {};
  for (const f of fechas) {
    const ml = porDia[f]?.meals_log || {};
    plan[f] = planDe(planes, f);
    estado[f] = Object.fromEntries(TOMAS.filter((t) => ml[t]).map((t) => [t, ml[t] === "cambiada" ? "fuera" : ml[t]]));
  }
  const conPlan = fechas.some((f) => TOMAS.some((t) => previsto(plan[f], t, dow(f)) !== null));
  const habituales = TOMAS.filter((t) => fechas.some((f) => estado[f][t]));
  return fechas.map((f) => {
    const r = porDia[f] || {}, d = dow(f), ml = r.meals_log || {}, mr = r.meals_real || {};
    const previstas = TOMAS.filter((t) => previsto(plan[f], t, d) !== null), prev = (t) => previsto(plan[f], t, d);
    const toca = TOMAS.filter((t) => (conPlan ? previstas : habituales).includes(t) || estado[f][t]);
    // kcal solo si el día está entero y todo se sabe: una media con huecos engaña.
    const reales = previstas.map((t) => real(estado[f][t], mr[t], prev(t)));
    const entero = previstas.length > 0 && reales.every((x) => x && x[1]);
    const supl = Object.keys(ml).filter((k) => k.startsWith("supl|") && ml[k] === "hecho").length;
    const pasos = Math.trunc(num(r.sc)), mins = Math.trunc(num(sueno?.[f]));
    const x = {
      fecha: f, dow: d, tomas: Object.fromEntries(toca.map((t) => [t, estado[f][t] || ""])),
      agua: r.hydration_done === true,
      pasosOk: r.steps_done === true || pasos >= META_PASOS, pasos,
      suenoOk: r.sleep_done === true || mins >= META_SUENO, suenoMin: mins,
      supl, kcal: entero ? suma(reales.map((y) => y[0])) : null, kcalPlan: entero ? suma(previstas.map(prev)) : null,
    };
    x.registrado = !!(Object.keys(estado[f]).length || x.agua || x.pasosOk || x.suenoOk || supl || r.diet_followed === true);
    return x;
  });
}

function comidas(dias) {
  const e = dias.flatMap((d) => Object.values(d.tomas)), apuntadas = e.filter(Boolean).length, seguidas = e.filter((x) => x === "seguida").length;
  return apuntadas ? { previstas: e.length, seguidas, apuntadas, pct: pct(seguidas, e.length) } : null;
}

// Las cifras de la semana que acaba en `fin` (sábado) y las de la anterior.
export function resumenInforme({ logs, pesos, planes, fin, sueno = null, inicio = null, objetivo = null }) {
  fin = dia(fin);
  const ini = masDias(fin, -6);
  const porDia = Object.fromEntries((logs || []).filter((r) => r?.log_date).map((r) => [dia(r.log_date), r]));
  const pl = (planes || []).filter((p) => p?.fecha_gen).map((p) => { const ms = instante(p.fecha_gen); return { ms, dia: isNaN(ms) ? "9" : diaMadrid(ms), json: p.plan_json || {} }; });
  const dias = bloque(porDia, pl, ini, sueno), antes = bloque(porDia, pl, masDias(ini, -7), sueno);

  const tomas = TOMAS.map((t) => { const de = dias.filter((d) => t in d.tomas).map((d) => d.tomas[t]); return [t, de.filter((e) => e === "seguida").length, de.length]; }).filter((x) => x[2]);
  const validas = tomas.filter((x) => x[2] >= 3);
  let mejor = null, margen = null;
  if (validas.length) {
    const cmp = (a, b) => a[1] / a[2] - b[1] / b[2] || a[1] - b[1];
    const m = validas.reduce((a, b) => (cmp(b, a) > 0 ? b : a)), p = validas.reduce((a, b) => (cmp(b, a) < 0 ? b : a));
    if (m[1] > 0) mejor = m;
    if (mejor && p[0] !== m[0] && p[1] / p[2] < 0.6) margen = p;
  }
  const media = (xs) => (xs.length ? red(suma(xs) / xs.length) : null);
  const conK = dias.filter((d) => d.kcal !== null), conP = dias.map((d) => d.pasos).filter((x) => x > 0), conS = dias.map((d) => d.suenoMin).filter((x) => x > 0);

  const ps = (pesos || []).filter((p) => p?.log_date && num(p.weight_kg) > 0).map((p) => [dia(p.log_date), num(p.weight_kg)])
    .filter((p) => p[0] <= fin).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  let peso = null;
  if (ps.length) {
    const u = ps[ps.length - 1], en = u[0] >= ini, pre = en ? ps.filter((p) => p[0] < ini).pop() : null;
    peso = { ultimo: red1(u[1]), fecha: u[0], enSemana: en, cambio: pre ? red1(u[1] - pre[1]) : null, desde: pre ? pre[0] : null, inicio: red1(num(inicio)) || null, objetivo: red1(num(objetivo)) || null };
  }
  const cuenta = (f) => dias.filter(f).length;
  return {
    ini, fin, dias, registrados: cuenta((d) => d.registrado), comidas: comidas(dias),
    previo: antes.filter((d) => d.registrado).length >= MIN_DIAS ? comidas(antes) : null,
    tomas, mejor, margen,
    kcal: conK.length ? { media: media(conK.map((d) => d.kcal)), plan: media(conK.map((d) => d.kcalPlan)), dias: conK.length } : null,
    agua: cuenta((d) => d.agua),
    pasos: { dias: cuenta((d) => d.pasosOk), con: conP.length, media: media(conP) },
    sueno: { dias: cuenta((d) => d.suenoOk), con: conS.length, media: media(conS) },
    supl: cuenta((d) => d.supl), peso,
  };
}

// Último sábado ya cerrado para un día dado: el domingo, el de ayer. `hoy` en AAAA-MM-DD local.
export const ultimoSabado = (hoy) => masDias(hoy, -(dow(hoy) % 7 + 1));

// ── Para la app ──────────────────────────────────────────────────────────────
/** El sábado que cerrará el próximo informe; en domingo, el de ayer (es el que sale hoy). */
export const sabadoDelProximo = (hoy) => { const s = ultimoSabado(hoy); return dow(hoy) === 7 ? s : masDias(s, 7); };
/** Días con algo apuntado en esa semana, con los registros tal como los guarda el móvil. */
export function diasConRegistro(logs, fin) {
  const ini = masDias(fin, -6), dias = new Set();
  for (const l of Array.isArray(logs) ? logs : []) {
    const f = String(l?.date || "").slice(0, 10), m = l?.meals || {};
    if (f < ini || f > fin) continue;
    if (l.hydration === true || l.steps === true || l.sleep === true || l.diet === true || num(l.sc) >= META_PASOS
      || TOMAS.some((t) => m[t]) || Object.keys(m).some((k) => k.startsWith("supl|") && m[k] === "hecho")) dias.add(f);
  }
  return dias.size;
}
/**
 * Lee del servidor lo mismo que el correo y devuelve el resumen de la última semana cerrada.
 * `pedir(ruta)` es el GET de la app. Sin red, o a medias, null: un informe con huecos engaña.
 */
export async function leerInforme(pedir, perfil, hoy) {
  const fin = ultimoSabado(hoy), id = `profile_id=eq.${perfil.id}`;
  const [logs, pesos, planes, mio] = await Promise.all([
    pedir(`daily_logs?${id}&log_date=gte.${masDias(fin, -13)}&log_date=lte.${fin}&select=log_date,meals_log,meals_real,diet_followed,steps_done,hydration_done,sleep_done,sc`),
    pedir(`weight_logs?${id}&log_date=lte.${fin}&select=log_date,weight_kg&order=log_date.desc&limit=60`),
    pedir(`weekly_plans?${id}&fecha_gen=lt.${masDias(fin, 1)}&select=plan_json,fecha_gen&order=fecha_gen.desc.nullslast&limit=6`),
    pedir(`profiles?id=eq.${perfil.id}&select=pasos_movil,initial_weight,goal_weight&limit=1`),
  ]);
  if (![logs, pesos, planes, mio].every(Array.isArray)) return null;
  const p = mio[0] || {};
  return resumenInforme({ logs, pesos, planes, fin, sueno: { ...(perfil.pasos_movil?.sueno || {}), ...(p.pasos_movil?.sueno || {}) },
    inicio: p.initial_weight ?? perfil.initial_weight, objetivo: p.goal_weight ?? perfil.goal_weight });
}
