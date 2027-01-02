// Lo que la persona no puede o no quiere comer, preguntado en el alta (PEND-2026-508, 2-ene-2027).
// El primer menú se hace solo al terminar el registro: por eso las alergias se preguntan ANTES.
// Aquí va la lógica sin pantalla (tests/evita-alta.test.mjs); el paso se dibuja en AltaEvitar.jsx.
import { aEspana } from "./i18n/capa.js";
import { alergiaEspana } from "./alergiasIdioma.js";

// En español de España, que es como los busca el filtro del servidor; se enseñan con alergiaIdioma().
export const EVITA_FICHAS = [
  ["gluten", "🌾"], ["lactosa", "🥛"], ["frutos secos", "🥜"], ["marisco", "🦐"],
  ["pescado", "🐟"], ["huevo", "🥚"], ["soja", "🫘"], ["cerdo", "🥓"],
];

const limpio = (t) => String(t == null ? "" : t).replace(/[.,;\n]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
const igual = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

// Lo escrito a mano, en español de España. [] = no se reconoce (fuera del español no se guarda a ciegas).
export function alimentoEscrito(texto, idioma) {
  const n = limpio(texto);
  if (!n) return [];
  return [...new Set(aEspana(n).flatMap((v) => alergiaEspana(v, idioma, "gusto")))].map(limpio).filter(Boolean);
}

export const alternaEvita = (lista, nombre) =>
  lista.some((x) => igual(x, nombre)) ? lista.filter((x) => !igual(x, nombre)) : [...lista, nombre];

export const sumaEvita = (lista, nombres) =>
  nombres.reduce((l, n) => (l.some((x) => igual(x, n)) ? l : [...l, n]), lista);

// Al confirmar: «alergia» añade los derivados que esconden el alimento; «gusto» se queda con lo dicho.
export function paraGuardar(lista, tipo) {
  const t = tipo === "alergia" ? "alergia" : "gusto";
  const nombres = lista.flatMap((n) => { const r = alergiaEspana(n, "es", t); return r.length ? r : [n]; }).map(limpio).filter(Boolean);
  return sumaEvita([], nombres).map((nombre) => ({ nombre, tipo: t }));
}

// Une lo nuevo con lo que ya hubiera. Si algo estaba como gusto y ahora es alergia, manda la alergia.
export function uneDescartes(lista, nuevos) {
  const out = lista.map((x) => ({ ...x }));
  for (const n of nuevos || []) {
    const nombre = limpio(n && n.nombre);
    if (!nombre) continue;
    const tipo = n.tipo === "alergia" ? "alergia" : "gusto";
    const ya = out.find((x) => igual(x.nombre, nombre));
    if (!ya) out.push({ nombre, tipo });
    else if (tipo === "alergia") ya.tipo = "alergia";
  }
  return out;
}
