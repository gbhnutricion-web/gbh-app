// ─── Aviso de desvío de peso del paciente Estándar (24-dic-2026, por orden de Alejandro) ───
// Al preparar la programación de la semana se compara el peso real con el esperado de SU objetivo.
// Si se separa demasiado, la app le propone un cambio de kcal y decide él. Lógica pura: sin React, sin red.
//
// La cuenta es la de los premium (decidir_ajuste de gbh_automatizacion.py): mismo umbral, mismo reparto
// en 3 semanas, mismo tope del 10 % y mismos suelos. Diferencias, las dos a propósito:
//   · quien pierde MÁS rápido de lo previsto: en premium lo mira Alejandro a mano; aquí se le propone subir.
//   · el ajuste no dura una semana, sino hasta recuperar la línea; entonces se le propone volver a su base.
// Siempre se parte de la BASE (las kcal que calculó su objetivo): los ajustes no se acumulan.
import { esAmericano, kgALb } from "./unidades.js";
import { diasEntre, semanaCiclo, sobre } from "./motorCiclo.js";

export const UMBRAL_KG = 0.6;          // desvío mínimo para avisar…
export const UMBRAL_PCT = 1;           // …o el 1 % del peso esperado, lo que sea mayor
export const CORR_SEMANAS = 3;         // el desvío se corrige repartido en 3 semanas
export const MIN_KCAL = 100;
export const MAX_PCT = 10;             // cambio máximo: 10 % de la base
export const PASO = 50;
export const SUELO = { m: 1600, f: 1400 };
export const KCAL_KG = 7700;
export const MEDIA_DIAS = 10;          // peso real = media de los pesajes a ≤ 10 días del último
export const ANTIGUEDAD_DIAS = 14;     // último pesaje más viejo: no se avisa
export const RECIENTES_DIAS = 21;      // hacen falta 2 pesajes en 21 días
export const MARGEN_DIAS = 19;         // 3 semanas sin preguntar tras un cálculo o una respuesta (2 días de holgura si se adelanta)
export const IMC_MIN = 18.5;           // por debajo no se propone comer menos

const num = (v) => { if (v == null || v === "") return null; const n = Number(v); return Number.isFinite(n) ? n : null; };

/** Fecha local AAAA-MM-DD de un instante (los pesajes se guardan con la fecha del móvil). */
export function fechaLocal(x) {
  const d = new Date(x);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// round() de Python: el medio va al par. Sin esto, algún caso límite saldría 50 kcal distinto que en premium.
export function redondeoPar(x) {
  const f = Math.floor(x), r = x - f;
  if (r < 0.5) return f;
  if (r > 0.5) return f + 1;
  return f % 2 === 0 ? f : f + 1;
}

export const umbralKg = (esperado) => Math.max(UMBRAL_KG, (esperado * UMBRAL_PCT) / 100);
export const topeKcal = (base) => Math.max(MIN_KCAL, Math.floor((base * MAX_PCT) / 100 / PASO) * PASO);

/** Las kcal que tocan partiendo de `base`, o null si no hay cambio que hacer. */
export function kcalCorregidas(real, esperado, base, sexo) {
  const desv = real - esperado;
  if (Math.abs(desv) < umbralKg(esperado)) return null;
  const tope = topeKcal(base);
  let aj = Math.max(-tope, Math.min(tope, (-desv * KCAL_KG) / (7 * CORR_SEMANAS)));
  aj = redondeoPar(aj / PASO) * PASO;
  if (Math.abs(aj) < MIN_KCAL) aj = aj > 0 ? MIN_KCAL : -MIN_KCAL;
  const k0 = redondeoPar(base);
  let k1 = redondeoPar((k0 + aj) / PASO) * PASO;
  const suelo = SUELO[String(sexo || "M").trim().toLowerCase()[0]] || 1500;
  if (k1 < suelo) {
    if (aj < 0 && k0 <= suelo) return null;   // ya está en el suelo: ni se baja ni se sube
    k1 = suelo;
  }
  return k1 === k0 ? null : k1;
}

/** Peso esperado un día: la recta de su objetivo, plana al llegar; con la retención del ciclo si la tiene. */
export function pesoEsperado(linea, fecha) {
  const w = linea.peso + linea.ritmo * Math.max(0, diasEntre(linea.inicio, fecha));
  const v = linea.meta == null ? linea.peso : linea.ritmo < 0 ? Math.max(linea.meta, w) : Math.min(linea.meta, w);
  const c = linea.ciclo;
  if (!c) return v;
  const ret = (f) => sobre(semanaCiclo(c.semana, Math.floor(diasEntre(c.fecha, f) / 7)), c.kg);
  return v + ret(fecha) - ret(linea.inicio);
}

/** La línea del último cálculo de su objetivo, o null si los datos no cuadran entre sí. */
export function lineaObjetivo(calculo, perfil) {
  const peso = num(calculo?.current_weight), tdee = num(calculo?.tdee), base = num(calculo?.target_kcal);
  if (!calculo?.calculated_at || peso == null || tdee == null || base == null) return null;
  const metaCalc = num(calculo.goal_weight), metaPerfil = num(perfil?.goal_weight);
  // Objetivo cambiado sin recalcular: no se sabe contra qué comparar.
  if ((metaCalc == null) !== (metaPerfil == null)) return null;
  if (metaCalc != null && Math.abs(metaCalc - metaPerfil) > 0.5) return null;
  const ritmo = (base - tdee) / KCAL_KG;            // kg al día
  const falta = metaCalc == null ? 0 : metaCalc - peso;
  let meta = metaCalc;
  if (Math.abs(falta) <= 0.1) { if (Math.abs(base - tdee) > PASO) return null; meta = null; }
  else if (ritmo === 0 || Math.sign(falta) !== Math.sign(ritmo)) return null;
  const cr = perfil?.ciclo_retencion, sem = num(cr?.semana_ref), kg = num(cr?.retencion_kg);
  const mujer = String(perfil?.sex || calculo.sex || "").trim().toLowerCase()[0] === "f";
  const ciclo = mujer && cr?.fecha_ref && Number.isInteger(sem) && sem >= 1 && sem <= 4 && kg > 0
    ? { semana: sem, fecha: String(cr.fecha_ref).slice(0, 10), kg: Math.min(3, kg) } : null;
  return { inicio: fechaLocal(calculo.calculated_at), peso, meta, ritmo: meta == null ? 0 : ritmo, base, ciclo };
}

/**
 * ¿Hay que preguntarle algo antes de preparar la semana?
 *   perfil   {target_kcal, goal_weight, sex, height_cm, ciclo_retencion}
 *   calculo  la última fila de calorie_targets
 *   pesajes  [{log_date, weight_kg}] · ajustes: sus filas de ajustes_kcal_estandar
 * Devuelve {preguntar:false, motivo} o
 *   {preguntar:true, tipo:"ajuste"|"vuelta", real, esperado, desviacion, base, antes, despues}
 */
export function avisoPeso({ perfil, calculo, pesajes, ajustes }, ahora = new Date()) {
  const no = (motivo) => ({ preguntar: false, motivo });
  const linea = lineaObjetivo(calculo, perfil);
  if (!linea) return no("objetivo");
  const hoy = fechaLocal(ahora), tCalc = Date.parse(calculo.calculated_at);

  // Lo que ha contestado desde el último cálculo (un cálculo nuevo lo deja todo atrás).
  const hist = (ajustes || []).filter((a) => a && Date.parse(a.creado_at) > tCalc)
    .slice().sort((a, b) => Date.parse(a.creado_at) - Date.parse(b.creado_at));
  const ultimoSi = hist.filter((a) => a.respuesta === "si").pop();
  const antes = ultimoSi ? num(ultimoSi.kcal_despues) : linea.base;
  if (num(perfil?.target_kcal) !== antes) return no("kcal_a_mano");   // alguien las ha cambiado: no se tocan

  const ref = hist.length ? fechaLocal(hist[hist.length - 1].creado_at) : linea.inicio;
  if (diasEntre(ref, hoy) < MARGEN_DIAS) return no("margen");

  const ps = (pesajes || []).map((p) => ({ f: String(p?.log_date || "").slice(0, 10), kg: num(p?.weight_kg) }))
    .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.f) && p.kg > 0 && p.f >= linea.inicio && p.f <= hoy)
    .sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : 0));
  const ult = ps[ps.length - 1];
  if (!ult || diasEntre(ult.f, hoy) > ANTIGUEDAD_DIAS) return no("sin_pesajes");
  if (ps.filter((p) => diasEntre(p.f, hoy) <= RECIENTES_DIAS).length < 2) return no("sin_pesajes");

  // Media real contra la media esperada de ESOS MISMOS días.
  const rec = ps.filter((p) => diasEntre(p.f, ult.f) <= MEDIA_DIAS);
  const media = (xs) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100;
  const real = media(rec.map((p) => p.kg)), esperado = media(rec.map((p) => pesoEsperado(linea, p.f)));
  const desviacion = Math.round((real - esperado) * 100) / 100, u = umbralKg(esperado);
  const datos = { real, esperado, desviacion, base: linea.base, antes };
  const activo = antes !== linea.base ? Math.sign(antes - linea.base) : 0;   // −1 come menos · +1 come más

  if (Math.abs(desviacion) >= u) {
    const k = kcalCorregidas(real, esperado, linea.base, perfil.sex || calculo.sex);
    if (k != null) {
      const sentido = Math.sign(k - linea.base);
      // El mismo ajuste (o uno más suave) ya está en marcha: se mantiene hasta recuperar la línea.
      if (sentido === activo && Math.abs(k - linea.base) <= Math.abs(antes - linea.base)) return no("en_marcha");
      const m = num(perfil.height_cm) / 100;
      if (k < antes && m > 0 && real / (m * m) < IMC_MIN) return no("imc");
      return { preguntar: true, tipo: "ajuste", ...datos, despues: k };
    }
    if (!activo) return no("suelo");
  }
  // Con un ajuste en marcha: recuperado = a menos de medio umbral, o ya al otro lado de la línea.
  // (activo −1 se puso por ir por encima; +1, por ir por debajo)
  const recuperado = activo && (Math.abs(desviacion) < u / 2 || Math.sign(desviacion) === activo);
  if (recuperado) return { preguntar: true, tipo: "vuelta", ...datos, despues: linea.base };
  return no(activo ? "en_marcha" : "bien");
}

/** 800 → «800 g» · 1240 → «1,2 kg». Siempre en positivo. */
export function textoDesvio(kg, lang = "es") {
  if (esAmericano()) { const l = String(kgALb(Math.abs(kg))); return `${lang === "en" ? l : l.replace(".", ",")} lb`; }
  const g = Math.round(Math.abs(kg) * 10) * 100;
  if (g < 1000) return `${g} g`;
  const s = (g / 1000).toFixed(1).replace(/\.0$/, "");
  return `${lang === "en" ? s : s.replace(".", ",")} kg`;
}
