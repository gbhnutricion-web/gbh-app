// Cribado del recetario completo por categoría (3-dic-2026, anexo 5 de MAESTRO-2026-1685, por orden de
// Alejandro): con 8.517 recetas, una categoría tiene hasta ~2.300. Se criba por TRAMO de kcal por ración y
// se ORDENA por kcal o por el peso de un macro en la receta. Lógica pura: sin React, sin red.

// Tramos por ración. Desayunos y postres son tomas ligeras: sus cortes son más bajos.
const T_LIGERA = [
  { id: "t1", min: 0,   max: 200,      icon: "🪶", es: "Ligeras",      en: "Light" },
  { id: "t2", min: 200, max: 350,      icon: "🌿", es: "Medias",       en: "Medium" },
  { id: "t3", min: 350, max: 500,      icon: "🍽️", es: "Completas",    en: "Hearty" },
  { id: "t4", min: 500, max: Infinity, icon: "🔥", es: "Contundentes", en: "Big" },
];
const T_PRINCIPAL = [
  { id: "t1", min: 0,   max: 350,      icon: "🪶", es: "Ligeras",      en: "Light" },
  { id: "t2", min: 350, max: 500,      icon: "🌿", es: "Medias",       en: "Medium" },
  { id: "t3", min: 500, max: 700,      icon: "🍽️", es: "Completas",    en: "Hearty" },
  { id: "t4", min: 700, max: Infinity, icon: "🔥", es: "Contundentes", en: "Big" },
];
// Búsqueda por ingrediente (anexo 6): los resultados mezclan tomas, así que hay un paso previo por COMIDA.
// Las guarniciones van con comida y cena; el resto de categorías propias (post-entreno…) solo en «Todas».
export const TOMAS = [
  { id: "desayuno", icon: "☀️", es: "Desayuno y merienda", en: "Breakfast & snacks",
    match: (r) => r.categoria === "Desayuno/Almuerzo/Merienda" },
  { id: "comida",   icon: "🍽️", es: "Comida y cena",       en: "Lunch & dinner",
    match: (r) => r.categoria === "Comida/Cena" || r.categoria === "Guarnición" },
];
export const filtrarToma = (recetas, tomaId) => {
  const t = TOMAS.find((x) => x.id === tomaId);
  return t ? (recetas || []).filter(t.match) : (recetas || []);
};
export const contarTomas = (recetas) => Object.fromEntries(TOMAS.map((t) => [t.id, (recetas || []).filter(t.match).length]));

export const tramosDe = (catId) => (catId === "desayuno" || catId === "postre") ? T_LIGERA : T_PRINCIPAL;
export const rangoTramo = (t) => t.max === Infinity ? `+${t.min}` : t.min === 0 ? `≤ ${t.max}` : `${t.min}–${t.max}`;

// Órdenes. `macro` dice qué porcentaje se destaca en la tarjeta mientras ese orden está puesto.
export const ORDENES = [
  { id: "kcal_asc",  icon: "🪶", es: "Menos kcal",     en: "Fewest kcal",  macro: null,
    pistaEs: "De la más ligera a la más contundente", pistaEn: "From lightest to heartiest" },
  { id: "kcal_desc", icon: "🍽️", es: "Más kcal",       en: "Most kcal",    macro: null,
    pistaEs: "Las que más energía dan, primero", pistaEn: "Most energy first" },
  { id: "prot",      icon: "💪", es: "Más proteína",   en: "Most protein", macro: "p",
    pistaEs: "Las que más proteína aportan por cada caloría", pistaEn: "Most protein per calorie" },
  { id: "hc_bajo",   icon: "🥖", es: "Menos hidratos", en: "Fewest carbs", macro: "h",
    pistaEs: "Las de menos hidratos por cada caloría", pistaEn: "Fewest carbs per calorie" },
  { id: "hc_alto",   icon: "⚡", es: "Más hidratos",   en: "Most carbs",   macro: "h",
    pistaEs: "Energía rápida: antes de entrenar o en días de mucho gasto", pistaEn: "Quick energy: before training or busy days" },
  { id: "grasa_baja",icon: "🥑", es: "Menos grasa",    en: "Least fat",    macro: "g",
    pistaEs: "Las de menos grasa por cada caloría", pistaEn: "Least fat per calorie" },
];
export const ORDEN_DEFECTO = "kcal_asc";

const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
export const kcalDe = (r) => num(r && r.calorias);

// % de las kcal que viene de cada macro (sobre la suma de los tres: la barra suma siempre 100).
export function repartoMacros(r) {
  const p = num(r && r.proteinas_g) * 4, h = num(r && r.hidratos_g) * 4, g = num(r && r.grasas_g) * 9;
  const s = p + h + g;
  if (!s) return { p: 0, h: 0, g: 0 };
  return { p: (100 * p) / s, h: (100 * h) / s, g: (100 * g) / s };
}

export const enTramo = (r, t) => { const k = kcalDe(r); return k >= t.min && k < t.max; };

export function contarTramos(recetas, tramos) {
  const c = {};
  for (const t of tramos) c[t.id] = 0;
  for (const r of recetas || []) for (const t of tramos) if (enTramo(r, t)) { c[t.id]++; break; }
  return c;
}

const porId = (a, b) => (String(a.id_receta) < String(b.id_receta) ? -1 : String(a.id_receta) > String(b.id_receta) ? 1 : 0);
const CLAVE = {
  kcal_asc:   (r) => kcalDe(r),
  kcal_desc:  (r) => -kcalDe(r),
  prot:       (r) => -repartoMacros(r).p,
  hc_bajo:    (r) => repartoMacros(r).h,
  hc_alto:    (r) => -repartoMacros(r).h,
  grasa_baja: (r) => repartoMacros(r).g,
};

// Devuelve una lista NUEVA: las del tramo (todas si tramoId es null), en el orden pedido. Desempate estable:
// kcal ascendentes y luego id_receta, para que la misma elección dé siempre la misma lista.
export function cribar(recetas, tramos, tramoId, ordenId) {
  const t = tramoId ? tramos.find((x) => x.id === tramoId) : null;
  const clave = CLAVE[ordenId] || CLAVE[ORDEN_DEFECTO];
  const base = (recetas || []).filter((r) => !t || enTramo(r, t));
  return base
    .map((r) => [clave(r), kcalDe(r), r])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || porId(a[2], b[2]))
    .map((x) => x[2]);
}
