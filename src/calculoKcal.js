// Cálculo de calorías de la app: un solo sitio para la calculadora y para el alta.
//
// Al paciente se le pregunta «¿cuántas veces entrenas a la semana?» y por dentro
// se traduce a las cinco categorías de siempre (24-dic-2026, orden de Alejandro):
// «soy moderado» o «soy ligero» se contestaba mal y las calorías salían mal.
// `activity` se sigue guardando con las MISMAS cinco etiquetas, porque el servidor
// (alta premium, estancamiento) las lee tal cual.

import { ajusteConPlazo, plazoValido } from "./plazoObjetivo.js";

export const AGE_LABELS = ["18-25", "26-35", "36-45", "46-55", "56-65", "65+"];
export const ACT_LABELS = ["sedentary", "light", "moderate", "active", "very_active"];
export const AGE_MIDS = [22, 30, 40, 50, 60, 70];
export const ACT_MULTS = [1.2, 1.375, 1.55, 1.725, 1.9];

// 8 = «8 o más» (hay quien entrena dos veces al día).
export const ENTRENOS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

const entero = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : null;
};

/** Entrenos a la semana → índice de categoría (0 sedentario … 4 muy activo). null si no hay dato. */
export function entrenosACategoria(n) {
  const e = entero(n);
  if (e === null) return null;
  if (e === 0) return 0;
  if (e <= 2) return 1;
  if (e <= 5) return 2;
  if (e <= 7) return 3;
  return 4;
}

/** Texto corto para el resumen. Con número exacto lo dice; con solo la categoría, el rango. */
export function textoEntrenos({ ent, act }, lang) {
  const EN = lang === "en";
  const e = entero(ent);
  if (e !== null) {
    if (e === 0) return EN ? "No training" : "Sin entrenar";
    if (e >= 8) return EN ? "8+ workouts/wk" : "8+ entrenos/sem";
    if (e === 1) return EN ? "1 workout/wk" : "1 entreno/sem";
    return EN ? `${e} workouts/wk` : `${e} entrenos/sem`;
  }
  const c = entero(act);
  if (c === null || c > 4) return "—";
  if (c === 0) return EN ? "No training" : "Sin entrenar";
  const r = ["", "1-2", "3-5", "6-7", "8+"][c];
  return EN ? `${r} workouts/wk` : `${r} entrenos/sem`;
}

/**
 * Mifflin-St Jeor + factor de actividad + déficit o superávit, con suelo de 1.500 (hombre) /
 * 1.200 (mujer). Con `plazoDias`, al plazo que eligió y sin pasar del ritmo máximo sano
 * (plazoObjetivo.js). Sin él, la fórmula de siempre: 90 días y tope de ±1.000 kcal.
 * Devuelve null si falta un dato.
 */
export function calcularKcal({ sexo, altura, peso, edadIdx, actIdx, objetivo, plazoDias }) {
  const w = parseFloat(String(peso ?? "").replace(",", "."));
  const h = parseFloat(String(altura ?? "").replace(",", "."));
  const age = AGE_MIDS[edadIdx];
  const mul = ACT_MULTS[actIdx];
  if (!(w > 0) || !(h >= 100 && h <= 250) || !age || !mul || (sexo !== "M" && sexo !== "F")) return null;
  const bmr = sexo === "M" ? 10 * w + 6.25 * h - 5 * age + 5 : 10 * w + 6.25 * h - 5 * age - 161;
  const tdee = Math.round(bmr * mul);
  const g = parseFloat(String(objetivo ?? "").replace(",", "."));
  const goalW = g > 20 && g < 300 ? g : null;
  const plazo = plazoValido(plazoDias);
  const adj = !goalW ? 0
    : plazo ? ajusteConPlazo(w, goalW, plazo)
    : Math.max(-1000, Math.min(1000, (w - goalW) * 7700 / 90));
  const target = Math.max(sexo === "M" ? 1500 : 1200, Math.round(tdee - adj));
  return { bmr: Math.round(bmr), tdee, adj: Math.round(adj), target, goalW };
}
