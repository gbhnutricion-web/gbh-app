// ─── ¿Se ha quedado viejo su objetivo? (24-dic-2026, por orden de Alejandro) ───
// Un objetivo se calcula para llegar a la meta en un plazo (el que eligió; 90 días si es antiguo). Después, o si algo cambia por el camino, las
// calorías ya no son las suyas y nadie se lo decía. Aquí solo se decide SI toca, POR QUÉ y qué kcal salen;
// sin React y sin red (tests/objetivoCaduco.test.mjs). La pantalla está en RenovarObjetivo.jsx.
//
//   meta_cambiada  cambió la meta en su perfil y las calorías siguen hechas para la antigua
//   meta_lograda   ha llegado: toca mantenerse o ponerse otra meta
//   plazo          ha pasado el tiempo para el que se calculó
//   peso_movido    (solo gratis) su peso se ha ido lejos de lo previsto; el Estándar ya tiene AvisoPeso
//
// Nunca al premium (sus calorías las pone Alejandro) ni a quien las tiene cambiadas a mano.
import { diasEntre } from "./motorCiclo.js";
import { ANTIGUEDAD_DIAS, IMC_MIN, MEDIA_DIAS, PASO, fechaLocal, lineaObjetivo, pesoEsperado } from "./ajustePeso.js";
import { ACT_LABELS, AGE_LABELS, calcularKcal } from "./calculoKcal.js";
import { PLAZO_ANTIGUO, pidePlazo, plazoValido } from "./plazoObjetivo.js";

export const PLAZO_DIAS = PLAZO_ANTIGUO; // el de los cálculos sin plazo elegido
export const RESTO_MIN_DIAS = 30;        // al rehacerlo a mitad, lo mínimo que se deja por delante
export const PLAZO_MANTENER_DIAS = 180;  // en mantenimiento, si el peso no se ha movido
export const MOVIDO_KG = 2;
export const MOVIDO_PCT = 2.5;
export const MOVIDO_DESDE_DIAS = 28;
export const MOVIDO_KCAL = 100;          // si rehacerlo apenas cambia las calorías, no se le molesta
export const REPETIR_DIAS = 28;          // tras un «ahora no», el mismo motivo calla 4 semanas…
export const ENTRE_MOTIVOS_DIAS = 7;     // …y otro motivo, una
export const MAX_VECES = 2;              // y como mucho dos veces por motivo y por cálculo

const num = (v) => { if (v == null || v === "") return null; const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const r1 = (x) => Math.round(x * 10) / 10;

/** Pesajes de cualquiera de las dos formas ({log_date,weight_kg} o {date,weight}), en orden y sin basura. */
export function pesajesLimpios(ps, hoy) {
  return (ps || []).map((p) => ({ f: String(p?.log_date || p?.date || "").slice(0, 10), kg: num(p?.weight_kg ?? p?.weight) }))
    .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.f) && p.kg > 20 && p.kg < 300 && p.f <= hoy)
    .sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : 0));
}

/** El peso más bajo que se acepta como meta: el de un IMC de 18,5, redondeado hacia arriba a medio kilo. */
export function pesoMinimoSano(altura) {
  const m = num(altura) / 100;
  return m >= 1 && m <= 2.5 ? Math.ceil(IMC_MIN * m * m * 2) / 2 : null;
}

/** ¿Ha llegado a `meta` saliendo de `desde`? */
export function haLlegado(peso, desde, meta) {
  if (peso == null || desde == null || meta == null || Math.abs(meta - desde) <= 0.1) return false;
  return meta < desde ? peso <= meta + 0.1 : peso >= meta - 0.1;
}

/** Lo que le falta por saber a la app para rehacer las calorías: "" | "calculadora". Entrenos y peso se preguntan. */
export const faltaDato = (perfil) =>
  (perfil?.sex === "M" || perfil?.sex === "F") && num(perfil?.height_cm) >= 100 && num(perfil?.height_cm) <= 250 && AGE_LABELS.includes(perfil?.age_range) ? "" : "calculadora";

/**
 *   perfil   {plan, target_kcal, goal_weight, sex, height_cm, age_range, activity, ciclo_retencion}
 *   calculo  la última fila de calorie_targets · ajustes: sus filas de ajustes_kcal_estandar
 * null si no toca nada, o {motivo, clave, dias, metaPerfil, metaCalculo, pesoCalculo, peso, mantiene, kcal, base, plazo, resto}
 *   peso = el de ahora, o null si el último pesaje es viejo (entonces hay que preguntarlo)
 */
export function objetivoCaduco({ perfil, calculo, pesajes, ajustes }, ahora = new Date()) {
  if (!perfil || perfil.plan === "premium" || !calculo?.calculated_at) return null;
  const base = num(calculo.target_kcal), tdee = num(calculo.tdee), pesoCalc = num(calculo.current_weight), kcal = num(perfil.target_kcal);
  const t = Date.parse(calculo.calculated_at);
  if (!(kcal > 0) || base == null || tdee == null || !(pesoCalc > 0) || !Number.isFinite(t)) return null;

  // ¿Son las del cálculo, o las del último ajuste que aceptó? Si no, alguien las cambió a mano: no se tocan.
  const si = (ajustes || []).filter((a) => a?.respuesta === "si" && Date.parse(a.creado_at) > t)
    .sort((a, b) => Date.parse(a.creado_at) - Date.parse(b.creado_at)).pop();
  if (Math.abs(kcal - (si ? num(si.kcal_despues) : base)) > 1) return null;

  const hoy = fechaLocal(ahora), inicio = fechaLocal(t), dias = diasEntre(inicio, hoy);
  const metaC = num(calculo.goal_weight), metaP = num(perfil.goal_weight);
  const ps = pesajesLimpios(pesajes, hoy), ult = ps[ps.length - 1];
  const reciente = ult && diasEntre(ult.f, hoy) <= ANTIGUEDAD_DIAS;
  const rec = reciente ? ps.filter((p) => diasEntre(p.f, ult.f) <= MEDIA_DIAS && p.f >= inicio) : [];
  const real = rec.length ? rec.reduce((s, p) => s + p.kg, 0) / rec.length : null;
  const peso = reciente ? ult.kg : dias <= ANTIGUEDAD_DIAS ? pesoCalc : null;
  const mantiene = metaC == null || Math.abs(metaC - pesoCalc) <= 0.1;
  // El plazo que eligió (null en los cálculos antiguos) y lo que le queda de él.
  const plazo = mantiene ? null : plazoValido(calculo.plazo_dias), resto = plazo && dias < plazo ? Math.max(RESTO_MIN_DIAS, plazo - dias) : null;
  const dar = (motivo) => ({ motivo, clave: inicio, dias, metaPerfil: metaP, metaCalculo: metaC, pesoCalculo: pesoCalc, peso, mantiene, kcal, base, plazo, resto });

  if (metaP != null && (metaC == null ? Math.abs(metaP - pesoCalc) > 0.5 : Math.abs(metaP - metaC) > 0.5)) return dar("meta_cambiada");
  // Con el último pesaje Y la media de los últimos días: un día suelto no es haber llegado.
  if (!mantiene && Math.abs(base - tdee) > PASO && real != null && haLlegado(real, pesoCalc, metaC) && haLlegado(ult.kg, pesoCalc, metaC)) return dar("meta_lograda");
  if (plazo) {
    if (dias >= plazo) return dar("plazo");
    // Un plan de 9 meses también se repasa cada 3: con otro peso, las calorías ya son otras.
    if (dias >= PLAZO_DIAS && real == null) return dar("plazo");
    if (dias >= PLAZO_DIAS && Math.abs(real - pesoCalc) >= MOVIDO_KG) return dar("peso_movido");
  }
  else if (dias >= PLAZO_MANTENER_DIAS || (dias >= PLAZO_DIAS && (!mantiene || (real != null && Math.abs(real - pesoCalc) >= MOVIDO_KG)))) return dar("plazo");
  if (perfil.plan !== "standard" && dias >= MOVIDO_DESDE_DIAS && real != null) {
    const linea = lineaObjetivo(calculo, perfil);
    if (linea) {
      const esp = pesoEsperado(linea, ult.f);
      const nuevo = calcularKcal({ sexo: perfil.sex, altura: perfil.height_cm, peso: real, edadIdx: AGE_LABELS.indexOf(perfil.age_range), actIdx: ACT_LABELS.indexOf(perfil.activity), objetivo: metaP, plazoDias: resto });
      if (Math.abs(real - esp) >= Math.max(MOVIDO_KG, (esp * MOVIDO_PCT) / 100) && nuevo && Math.abs(nuevo.target - kcal) >= MOVIDO_KCAL) return dar("peso_movido");
    }
  }
  return null;
}

const prefijo = (d) => `obj:${d.clave}:`;

/** ¿Se le puede preguntar hoy? `vistos` es el mismo cajón que el de los consejos: {id: "AAAA-MM-DD"}. */
export function sePuedePreguntar(d, vistos, hoy) {
  if (!d) return false;
  const pre = prefijo(d), suyos = Object.entries(vistos || {}).filter(([k]) => k.startsWith(pre));
  const mismos = suyos.filter(([k]) => k.startsWith(`${pre}${d.motivo}:`));
  if (mismos.length >= MAX_VECES) return false;
  if (mismos.some(([, f]) => diasEntre(f, hoy) < REPETIR_DIAS)) return false;
  return !suyos.some(([, f]) => diasEntre(f, hoy) < ENTRE_MOTIVOS_DIAS);
}

/** La clave con la que se apunta que ya se le ha preguntado. */
export function claveVisto(d, vistos) {
  const pre = `${prefijo(d)}${d.motivo}:`;
  return pre + (Object.keys(vistos || {}).filter((k) => k.startsWith(pre)).length + 1);
}

/** Primer paso que falta: "calculadora" | "peso" | "meta" | "ent" | "plazo" | "resultado". Sin `plazo` (undefined) no se pregunta. */
export function pasoSiguiente({ perfil, peso, meta, ent, desde, plazo }) {
  if (faltaDato(perfil)) return "calculadora";
  if (!(peso > 0)) return "peso";
  const min = pesoMinimoSano(perfil.height_cm);
  if (!(meta > 0) || (min && meta < min && meta < peso) || (desde != null && haLlegado(peso, desde, meta))) return "meta";
  if (ent === "" || ent == null) return "ent";
  if (plazo !== undefined && !plazoValido(plazo) && pidePlazo(peso, meta)) return "plazo";
  return "resultado";
}

/** Por qué no vale una meta: "" si vale. */
export function metaNoVale(meta, perfil, peso) {
  const g = num(meta), min = pesoMinimoSano(perfil?.height_cm);
  if (!(g >= 30 && g <= 250)) return "rango";
  if (min && g < min && !(peso > 0 && g > peso)) return "bajo";
  return "";
}

export const redondear = r1;
