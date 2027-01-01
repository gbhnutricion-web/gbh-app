// Pinta los emojis de la app con los dibujos propios de `iconos3d.js`.
// Se engancha en los cuatro `i18n/jsx-*runtime*.js`, DESPUES de traducir, asi que
// los textos, los diccionarios y los datos guardados siguen llevando el emoji.
import * as R from "react/jsx-runtime";
import { urlIcono } from "./iconos3d.js";

// Donde solo cabe texto (o lo que se ve no es HTML) el emoji se queda como esta.
const FUERA = { option: 1, title: 1, textarea: 1, text: 1, tspan: 1, style: 1, script: 1, select: 1, input: 1, canvas: 1, pre: 1, code: 1 };
const HAY = /[\u2190-\u21ff\u2300-\u27bf\u2b00-\u2bff\u3030\u303d\ud83c-\ud83e]/;
const TONO = "(?:\\ud83c[\\udffb-\\udfff])";
const UNO = `(?:[\\u2190-\\u21ff\\u2300-\\u27bf\\u2b00-\\u2bff\\u3030\\u303d]|[\\ud83c-\\ud83e][\\udc00-\\udfff])(?:[\\ufe0e\\ufe0f]|${TONO})*`;
const TROZO = new RegExp(`${UNO}(?:\\u200d${UNO})*`, "g");
const TONOS = new RegExp(TONO, "g");

const ESTILO = { display: "inline-block", width: "1.18em", height: "1.18em", verticalAlign: "-0.24em", pointerEvents: "none", WebkitTouchCallout: "none", userSelect: "none", flex: "none", maxWidth: "none" };

const dibujo = (emoji, k) => {
  const src = urlIcono(emoji) || urlIcono(emoji.replace(TONOS, ""));
  return src ? R.jsx("img", { src, alt: emoji, "data-e": "", draggable: false, style: ESTILO }, k) : null;
};

// Un texto que se repite (casi todos) se parte una sola vez.
const partidos = new Map();
const partir = (t) => {
  if (partidos.has(t)) return partidos.get(t);
  const trozos = []; let desde = 0, n = 0;
  for (const m of t.matchAll(TROZO)) {
    const i = dibujo(m[0], "i" + n);
    if (!i) continue;
    if (m.index > desde) trozos.push(t.slice(desde, m.index));
    trozos.push(i); n++; desde = m.index + m[0].length;
  }
  let sale = null;
  if (n) {
    if (desde < t.length) trozos.push(t.slice(desde));
    sale = trozos.length === 1 ? trozos[0] : trozos;
  }
  if (partidos.size > 4000) partidos.clear();
  partidos.set(t, sale);
  return sale;
};

const cambia = (h, k) => {
  if (typeof h !== "string" || !HAY.test(h)) return h;
  const s = partir(h);
  if (!s) return h;
  // Texto con dibujos: un solo <span>, para que en una fila flex siga contando como uno.
  if (Array.isArray(s)) return R.jsx("span", { children: s }, k);
  return k === undefined ? s : R.jsx("span", { children: s, style: { display: "contents" } }, k);
};

/** Las mismas propiedades, con los emojis de los hijos de texto convertidos en dibujos. */
export const conIconos = (tipo, p) => {
  if (!p || (typeof tipo === "string" && FUERA[tipo])) return p;
  const h = p.children;
  if (typeof h === "string") {
    const s = cambia(h);
    return s === h ? p : { ...p, children: s };
  }
  if (!Array.isArray(h)) return p;
  let otra = null;
  for (let i = 0; i < h.length; i++) {
    if (typeof h[i] !== "string") continue;
    const s = cambia(h[i], "e" + i);
    if (s !== h[i]) { otra = otra || h.slice(); otra[i] = s; }
  }
  return otra ? { ...p, children: otra } : p;
};
