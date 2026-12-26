// ─── En cuánto tiempo quiere llegar a su peso (26-dic-2026, por orden de Alejandro) ───
// Antes todo objetivo se calculaba a 90 días y al paciente no se le decía: quien ponía una meta lejana
// salía con un déficit enorme. Ahora elige el plazo, ve los kilos por semana y, si es demasiado rápido,
// se le propone un arreglo. Sin React y sin red (tests/plazoObjetivo.test.mjs).
//
//   Bajar: guías AHA/ACC/TOS, déficit de 500-750 kcal/día, 0,5-1 kg por semana. Tope aquí: el 1 % del
//          peso, sin pasar de 1.000 kcal/día ni del suelo de calorías.
//   Subir: Iraki et al. 2019, 0,25-0,5 % del peso por semana. Tope aquí: el 0,5 %.

export const DIAS_MES = 30;
export const MESES = [1, 2, 3, 4, 6, 9, 12, 18, 24];
export const PLAZO_ANTIGUO = 90;          // el de los cálculos sin plazo guardado
export const PLAZO_MIN = 14, PLAZO_MAX = 1100; // los mismos límites que la columna plazo_dias
export const KCAL_KG = 7700;
export const TOPE_KCAL = 1000;
export const BAJAR_PCT = 1;
export const SUBIR_PCT = 0.5;
const MARGEN = 0.005;                     // para que un redondeo no dé un aviso

const num = (v) => { if (v == null || v === "") return null; const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; };

export const sueloKcal = (sexo) => (sexo === "M" ? 1500 : 1200);

/** Días válidos, o null. */
export function plazoValido(dias) {
  const d = num(dias);
  return d != null && d >= PLAZO_MIN && d <= PLAZO_MAX ? Math.round(d) : null;
}

/** ¿Hay camino que recorrer? Sin meta, o con la meta en el peso de hoy, no se pregunta el plazo. */
export function pidePlazo(peso, meta) {
  const p = num(peso), m = num(meta);
  return p > 20 && m > 20 && m < 300 && Math.abs(m - p) > 0.1;
}

/** Kilos por semana, como mucho. Con `tdee` y `sexo` cuenta además el suelo de calorías. */
export function ritmoMaximo({ peso, meta, tdee, sexo }) {
  const p = num(peso), m = num(meta);
  if (m > p) return { kg: (p * SUBIR_PCT) / 100, suelo: false };
  const sano = Math.min((p * BAJAR_PCT) / 100, (TOPE_KCAL * 7) / KCAL_KG);
  if (!(num(tdee) > 0) || (sexo !== "M" && sexo !== "F")) return { kg: sano, suelo: false };
  const porSuelo = Math.max(0, ((num(tdee) - sueloKcal(sexo)) * 7) / KCAL_KG);
  return porSuelo < sano ? { kg: porSuelo, suelo: true } : { kg: sano, suelo: false };
}

/**
 * null si falta algo o no hay camino. Si no:
 *   {sube, semana, max, rapido, suelo, dias, mesesPropuestos, metaPropuesta}
 *   semana = kg por semana que pide el plazo · max = los que se le van a poner como mucho
 *   mesesPropuestos = el primer plazo de la lista que sí cuadra (null si ninguno)
 *   metaPropuesta = hasta dónde se llega en el plazo elegido, a medio kilo (null si no se mueve)
 */
export function evaluarPlazo({ peso, meta, dias, tdee, sexo }) {
  const d = plazoValido(dias);
  if (!d || !pidePlazo(peso, meta)) return null;
  const p = num(peso), m = num(meta), sube = m > p, kg = Math.abs(m - p);
  const semana = (kg * 7) / d, { kg: max, suelo } = ritmoMaximo({ peso, meta, tdee, sexo });
  const rapido = semana > max + MARGEN;
  let mesesPropuestos = null, metaPropuesta = null;
  if (rapido) {
    mesesPropuestos = MESES.find((x) => x * DIAS_MES > d && (kg * 7) / (x * DIAS_MES) <= max + MARGEN) ?? null;
    const llega = (dd) => {
      const r = (max * dd) / 7;
      const g = sube ? Math.floor((p + r) * 2) / 2 : Math.ceil((p - r) * 2) / 2;
      return Math.abs(g - p) >= 0.5 && Math.abs(g - p) < kg ? g : null;
    };
    metaPropuesta = llega(d);
  }
  return { sube, semana, max, rapido, suelo: rapido && suelo, dias: d, mesesPropuestos, metaPropuesta };
}

/** Ajuste diario (positivo = déficit) para un plazo elegido, sin pasar nunca del ritmo máximo. */
export function ajusteConPlazo(peso, meta, dias) {
  const p = num(peso), m = num(meta), max = (ritmoMaximo({ peso: p, meta: m }).kg * KCAL_KG) / 7;
  return Math.max(-max, Math.min(max, ((p - m) * KCAL_KG) / dias));
}

/** ¿Con esas calorías se llega a la meta en ese tiempo? (medio kilo de margen por los redondeos) */
export function llegaEnPlazo({ peso, meta, tdee, target, dias }) {
  const v = [peso, meta, tdee, target].map(num);
  if (v.some((x) => x == null)) return false;
  const dif = v[1] - v[0], mueve = ((v[3] - v[2]) * (plazoValido(dias) || PLAZO_ANTIGUO)) / KCAL_KG;
  return dif < 0 ? mueve <= dif + 0.5 : mueve >= dif - 0.5;
}

/** «3 meses», «1 mes», «6 semanas» (si no son meses redondos y es corto). */
export function textoPlazo(dias, lang) {
  const EN = lang === "en", d = plazoValido(dias) || PLAZO_ANTIGUO, meses = d / DIAS_MES;
  if (meses < 2.5 && Math.abs(meses - Math.round(meses)) > 0.1) {
    const s = Math.round(d / 7);
    return EN ? `${s} weeks` : `${s} semanas`;
  }
  const n = Math.max(1, Math.round(meses));
  return EN ? `${n} ${n === 1 ? "month" : "months"}` : `${n} ${n === 1 ? "mes" : "meses"}`;
}

/** Kilos por semana con dos decimales como mucho: «0,35», «0.7». */
export function textoKg(x, lang) {
  const t = String(Math.round(x * 100) / 100);
  return lang === "en" ? t : t.replace(".", ",");
}
