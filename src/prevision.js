// Previsión de llegada al peso objetivo (3-dic-2026, anexo 8 de MAESTRO-2026-1685, por orden de Alejandro:
// «la previsión de llegada me parece bien», copiada de Nutrium). Lógica pura: sin React, sin red.
//
// Ritmo = pendiente de la recta de mínimos cuadrados de los pesajes de las últimas VENTANA_DIAS (el ciclo
// menstrual y la oscilación diaria se promedian), con su techo: las primeras semanas bajan agua y una
// previsión a ese ritmo promete fechas imposibles. Nunca un mensaje negativo: si el peso no va hacia el
// objetivo, o la llegada queda a más de MAX_DIAS, no hay previsión.

import { regional } from "./i18n/capa.js";
export const VENTANA_DIAS = 56;     // 8 semanas
export const MIN_PESAJES = 3;
export const MIN_SPAN_DIAS = 14;
export const TECHO_KG_SEMANA = 1;   // ritmo máximo con el que se proyecta
export const MIN_KG_SEMANA = 0.05;  // por debajo, no hay ritmo que proyectar
export const MAX_DIAS = 730;        // más allá de 2 años no es una previsión
export const MARGEN_KG = 0.5;       // mismo criterio que «objetivo alcanzado» en la tarjeta
export const MAX_ANTIGUEDAD = 21;   // con el último pesaje más viejo, la fecha saldría caducada: se pide pesarse
                                    // (medido el 3-dic: 5 de 14 previsiones reales salían de pesajes de > 8 semanas)

const DIA = 86400000;
const aDia = (iso) => Math.floor(Date.parse(String(iso).slice(0, 10) + "T00:00:00Z") / DIA);   // día UTC entero (con T12 y round salía +1)

// pesajes: [{date:"AAAA-MM-DD", weight:Number, isInitial?}] · objetivo: kg · devuelve
//   {estado:"ok", fecha:"AAAA-MM-DD", dias, ritmoSemana (kg/sem, con signo), actual, limitado}
//   {estado:"pocos_datos", faltan} · {estado:"desfasado"}   (para animar a pesarse)
//   {estado:"alcanzado"} · {estado:"sin_objetivo"} · {estado:"sin_ritmo"} (no se enseña)
export function prevision(pesajes, objetivo, hoy = new Date()) {
  const obj = parseFloat(objetivo);
  if (!Number.isFinite(obj) || obj <= 0) return { estado: "sin_objetivo" };
  const ps = (pesajes || [])
    .filter((p) => p && p.date && Number.isFinite(parseFloat(p.weight)))
    .map((p) => ({ d: aDia(p.date), w: parseFloat(p.weight) }))
    .filter((p) => Number.isFinite(p.d))
    .sort((a, b) => a.d - b.d);
  if (!ps.length) return { estado: "pocos_datos", faltan: MIN_PESAJES };
  const ultimo = ps[ps.length - 1];
  if (Math.abs(ultimo.w - obj) <= MARGEN_KG) return { estado: "alcanzado" };
  const diaHoy = aDia(new Date(hoy).toISOString());
  if (diaHoy - ultimo.d > MAX_ANTIGUEDAD) return { estado: "desfasado" };

  const ven = ps.filter((p) => p.d >= ultimo.d - VENTANA_DIAS);
  const span = ven[ven.length - 1].d - ven[0].d;
  if (ven.length < MIN_PESAJES || span < MIN_SPAN_DIAS)
    return { estado: "pocos_datos", faltan: Math.max(0, MIN_PESAJES - ven.length) };

  const n = ven.length;
  const mx = ven.reduce((s, p) => s + p.d, 0) / n, my = ven.reduce((s, p) => s + p.w, 0) / n;
  let sxy = 0, sxx = 0;
  for (const p of ven) { sxy += (p.d - mx) * (p.w - my); sxx += (p.d - mx) ** 2; }
  const pend = sxy / sxx;                                   // kg/día
  const actual = my + pend * (ultimo.d - mx);               // el peso de hoy según la recta, no el último pesaje suelto
  if (Math.abs(actual - obj) <= MARGEN_KG) return { estado: "alcanzado" };

  const falta = obj - actual;                               // < 0 si hay que bajar
  const semana = pend * 7;
  if (Math.sign(semana) !== Math.sign(falta) || Math.abs(semana) < MIN_KG_SEMANA) return { estado: "sin_ritmo" };
  const limitado = Math.abs(semana) > TECHO_KG_SEMANA;
  const ritmo = limitado ? Math.sign(semana) * TECHO_KG_SEMANA : semana;
  const dias = Math.ceil((falta / ritmo) * 7);
  if (dias > MAX_DIAS) return { estado: "sin_ritmo" };
  const fecha = new Date((ultimo.d + dias) * DIA).toISOString().slice(0, 10);
  return { estado: "ok", fecha, dias, ritmoSemana: ritmo, actual, limitado };
}

// «15 de marzo» / «15 March»; con el año si no es el de hoy.
export function fechaLarga(iso, lang = "es", hoy = new Date()) {
  const d = new Date(iso + "T12:00:00Z");
  const conAnio = d.getUTCFullYear() !== hoy.getFullYear();
  const opts = { day: "numeric", month: "long", timeZone: "UTC", ...(conAnio ? { year: "numeric" } : {}) };
  return d.toLocaleDateString(regional(lang === "en"), opts);
}
