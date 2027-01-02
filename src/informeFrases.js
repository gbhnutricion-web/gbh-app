// Qué dice el informe de la semana en cada idioma. Las mismas reglas que el correo del domingo
// (`gbh_informe_semanal_correo.py`): los casos de `tests/informeFrases.cases.mjs` los escribe Python.
import { TEXTOS } from "./informeTextos.js";
import { META_PASOS, TOMAS, red1 } from "./motorInforme.js";

const NB = "\u00a0", MENOS = "\u2212", LB = 0.45359237;
export const textosDe = (l) => TEXTOS[l] || TEXTOS.es;
const pon = (t, d) => t.replace(/\{(\w+)\}/g, (_, k) => d[k]);

/** «uno|varios». */
export const plural = (t, n, l) => {
  const [uno, varios] = t.split("|");
  return varios === undefined || n === 1 || (l === "fr" && n === 0) ? uno : varios;
};
export const miles = (n, l) => (n < 0 ? MENOS : "") + String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+$)/g,
  l === "en" || l === "mx" ? "," : l === "fr" || l === "sv" || l === "fi" ? NB : ".");
const decimal = (x, l, signo) => {
  const s = red1(Math.abs(x)).toFixed(1);
  return (x < 0 ? MENOS : signo && x > 0 ? "+" : "") + (l === "en" || l === "mx" ? s : s.replace(".", ","));
};
export const porCiento = (n, l) => (["en", "mx", "pt", "it"].includes(l) ? `${n}%` : `${n}${NB}%`);
export const fechaCorta = (iso, l, us) => {
  const [, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (l === "fi") return `${d}.${m}.`;
  const mes = textosDe(l).meses[m - 1];
  if (l === "en" && us) return `${mes}${NB}${d}`;
  return `${d}${l === "de" ? "." : ""}${NB}${mes}`;
};
export const horas = (m) => `${Math.floor(m / 60)}${NB}h${NB}${m % 60}${NB}min`;
const pesa = (l, us) => (kg, signo) => {
  const v = us ? red1(Math.abs(kg) / LB) : Math.abs(kg);
  return `${decimal(kg < 0 ? -v : v, l, signo)}${NB}${us ? "lb" : "kg"}`;
};

/** Las frases del principio: con sus cifras, y neutras cuando bajan. */
export function mensajes(r, l) {
  const T = textosDe(l), c = r.comidas, a = r.previo;
  if (!c) return [];
  const pc = (x) => porCiento(x.pct, l), datos = { s: c.seguidas, t: c.previstas };
  const sal = [!a ? pon(T.sola, datos)
    : c.pct - a.pct >= 3 ? pon(T.sube, { a: pc(a), b: pc(c) })
      : c.pct === a.pct ? pon(T.igual, { b: pc(c) })
        : pon(T.baja, { ...datos, u: a.seguidas, v: a.previstas })];
  for (const k of ["mejor", "margen"]) if (r[k]) sal.push(pon(T[k], { toma: T.tomas[TOMAS.indexOf(r[k][0])], s: r[k][1], t: r[k][2] }));
  // «7 de 7» no se parte entre dos líneas.
  return sal.map((x) => x.replace(/(\d+) ([\p{L}\d_]+) (\d+)/gu, `$1${NB}$2${NB}$3`));
}

/** [emoji, cifra, qué es, detalle] de cada cosa que tiene datos. */
export function fichas(r, l, kcalVisible) {
  const T = textosDe(l), sal = [], meta = miles(META_PASOS, l), k = r.kcal;
  if (k && kcalVisible !== false) sal.push(["🔥", miles(k.media, l), T.kcal, pon(plural(T.kcal2, k.dias, l), { p: miles(k.plan, l), d: k.dias })]);
  if (r.agua) sal.push(["💧", pon(T.agua1, { d: r.agua }), plural(T.agua2, r.agua, l), ""]);
  if (r.pasos.media) sal.push(["👟", miles(r.pasos.media, l), T.pasos1, pon(plural(T.pasos2, r.pasos.dias, l), { d: r.pasos.dias, m: meta })]);
  if (r.sueno.media) sal.push(["😴", horas(r.sueno.media), T.sueno1, pon(plural(T.sueno2, r.sueno.dias, l), { d: r.sueno.dias })]);
  return sal;
}

/** [cifra, fecha, frases] del peso, o null. */
export function pesoDicho(r, l, us) {
  const T = textosDe(l), w = r.peso, W = pesa(l, us);
  if (!w) return null;
  const { ultimo: u, inicio: ini, objetivo: obj } = w, frases = [];
  if (w.cambio !== null) frases.push(w.cambio === 0 ? T.peso_igual : `${W(w.cambio, true)} ${T.peso_cambio}`);
  if (ini && red1(u - ini)) frases.push(`${W(red1(u - ini), true)} ${T.peso_inicio}`);
  if (obj && ini && obj !== ini) frases.push((obj < ini ? u <= obj : u >= obj) ? T.peso_hecho : `${W(Math.abs(red1(u - obj)))} ${T.peso_meta}`);
  return [W(u), pon(T.el, { f: fechaCorta(w.fecha, l, us) }), frases];
}

/** La racha, solo si sigue viva: registro el viernes o el sábado. */
export function rachaDicha(r, l, racha, nivel) {
  const T = textosDe(l), sal = [], n = Math.trunc(Number(racha) || 0);
  if (n >= 2 && r.dias.slice(-2).some((d) => d.registrado)) sal.push(["🔥", pon(T.racha, { n: miles(n, l) })]);
  if (nivel) sal.push(["⭐", pon(T.nivel, { n: nivel })]);
  return sal;
}
export const conDatos = pon;
