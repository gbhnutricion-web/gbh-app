// Más idiomas (27-dic-2026). La app solo sabe español e inglés; el alemán y el francés se ponen ENCIMA: gbh:lang
// sigue valiendo "en" y gbh:idioma="de", "fr", "pt", "sv", "fi" o "it" hace que cada texto inglés se cambie por el suyo justo al pintarlo.
//   · JSX: src/i18n/jsx-runtime.js pasa los hijos y los atributos visibles por aquí.
//   · Lienzo, avisos del sistema, compartir y título: se parchean abajo, y solo con un idioma encima.
//   · Diccionarios desde el inglés: src/i18n/de.js, fr.js, pt.js, sv.js, fi.js e it.js. Lo que no esté en él se queda en inglés.
// En español o inglés no se descarga nada ni se toca nada. Otro idioma = sus dos ficheros y una línea en IDIOMAS, AJUSTES y BANDERAS.
import { esAmericano, aAmericano, hijosAmericanos, decimalConComa } from "../unidades.js";
import { nombreSupl, hora12 } from "../nombreSupl.js";
const CLAVE = "gbh:idioma";
const IDIOMAS = {
  de: () => Promise.all([import("./de.js"), import("./recetasDe.js")]),
  fr: () => Promise.all([import("./fr.js"), import("./recetasFr.js")]),
  pt: () => Promise.all([import("./pt.js"), import("./recetasPt.js")]),
  sv: () => Promise.all([import("./sv.js"), import("./recetasSv.js")]),
  fi: () => Promise.all([import("./fi.js"), import("./recetasFi.js")]),
  it: () => Promise.all([import("./it.js"), import("./recetasIt.js")]),
};
// dias: iniciales de lunes a domingo · miles: separador de millares (el decimal es la coma en los dos)
const AJUSTES = {
  de: { regional: "de-DE", dias: ["M", "D", "M", "D", "F", "S", "S"], miles: ".", rotulo: "E R N Ä H R U N G" },
  fr: { regional: "fr-FR", dias: ["L", "M", "M", "J", "V", "S", "D"], miles: "\u00a0", rotulo: "N U T R I T I O N" },
  pt: { regional: "pt-PT", dias: ["S", "T", "Q", "Q", "S", "S", "D"], miles: ".", rotulo: "N U T R I Ç Ã O" },
  sv: { regional: "sv-SE", dias: ["M", "T", "O", "T", "F", "L", "S"], miles: "\u00a0", rotulo: "N U T R I T I O N" },
  fi: { regional: "fi-FI", dias: ["M", "T", "K", "T", "P", "L", "S"], miles: "\u00a0", rotulo: "N U T R I T I O N" },
  it: { regional: "it-IT", dias: ["L", "M", "M", "G", "V", "S", "D"], miles: ".", rotulo: "N U T R I T I O N" },
};
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const poner = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* privado */ } };

// ?lang= gana a lo guardado (App.jsx pone después gbh:lang con el mismo criterio)
try {
  const u = new URLSearchParams(window.location.search).get("lang");
  if (IDIOMAS[u]) { poner(CLAVE, u); poner("gbh:lang", "en"); }
  else if (u === "mx") { poner(CLAVE, "mx"); poner("gbh:lang", "es"); }
    else if (u === "es" || u === "en") { poner(CLAVE, null); poner("gbh:lang", u); }
  // La página de gimnasios sigue al navegador si nunca se eligió idioma
  else if (/^\/(gimnasios|g|p)(\/|$)/.test(window.location.pathname) && leer("gbh:lang") === null) {
    const n = (navigator.language || "").slice(0, 2).toLowerCase();
    if (IDIOMAS[n]) { poner(CLAVE, n); poner("gbh:lang", "en"); }
      else if (/^es-mx/i.test(navigator.language || "")) { poner(CLAVE, "mx"); poner("gbh:lang", "es"); }
  }
  // Primera vez en este aparato: la app se abre en el idioma del teléfono (31-dic-2026). Quien ya tenía cuenta o sesión
  // aquí se queda como estaba. Sueco, finés e italiano se eligen a mano mientras sus recetas estén a medias.
  else if (leer("gbh:lang") === null && !Object.keys(localStorage).some((k) => /^(gbh:(sesion|lastEmail|p:|em:)|sb-.*-auth-token)/.test(k))) {
    const l = String((navigator.languages && navigator.languages[0]) || navigator.language || "es").toLowerCase();
    const n = l.slice(0, 2);
    if (l === "es-mx") { poner(CLAVE, "mx"); poner("gbh:lang", "es"); }
    else if (["es", "ca", "eu", "gl"].includes(n)) poner("gbh:lang", "es");
    else { poner(CLAVE, ["de", "fr", "pt"].includes(n) ? n : null); poner("gbh:lang", "en"); }
  }
} catch { /* sin ventana */ }

let dic = null, extra = null, patrones = [], memo = new Map();
// Español de México (30-dic-2026): no es un idioma encima del inglés, es el español con otras palabras (i18n/mx.js)
let mex = null;
// Inglés de Estados Unidos (31-dic-2026): inglés + unidades americanas. Son las mismas frases con otras palabras (inglesUS.js)
let us = null;
/** Una frase inglesa, dicha como allí si la app va en unidades americanas. */
export const aqui = (t) => (us && typeof t === "string" ? us.inglesUS(t) : t);
/** Lo que escribe la persona en el buscador, también como está en las recetas: «shrimp» → ["shrimp", "prawn"]. */
export const buscarIngles = (w) => (us ? us.buscarUS(w) : [w]);
export const enMx = () => !!mex;
/** Lo que escribe la persona, como está en las recetas: «cacahuate» → [«cacahuete»]. Fuera de México, tal cual. */
export const aEspana = (t) => (mex ? mex.aEspana(t) : [t]);
export const buscarEspana = (t) => (mex ? mex.buscarEspana(t) : []);
/** Idioma pedido: "es", "en", "de", "fr", "pt", "sv", "fi" o "it". */
export const idiomaApp = () => {
  if (leer("gbh:lang") !== "en") return leer(CLAVE) === "mx" ? "mx" : "es";
  const x = leer(CLAVE);
  return IDIOMAS[x] ? x : "en";
};
/** Idioma puesto encima del inglés y ya cargado, o "" si no hay. */
export const encima = () => (dic ? idiomaApp0 : "");
let idiomaApp0 = "";
/** Textos de recetas y compra del idioma de encima (recetasDe.js, recetasFr.js), o null. */
export const recetasEncima = () => extra;
/** Iniciales de lunes a domingo: una letra suelta no se puede traducir por diccionario. */
export const inicialesDias = (l) => (dic ? AJUSTES[idiomaApp0].dias : l);
/** Configuración regional para fechas y números. */
export const regional = (en) => (en ? (dic ? AJUSTES[idiomaApp0].regional : us ? "en-US" : "en-GB") : mex ? "es-MX" : "es-ES");

/** «30 dic» en los idiomas de encima, desde un AAAA-MM-DD; null si no hay ninguno puesto. */
export const diaCorto = (iso) => (dic && iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(regional(true), { day: "numeric", month: "short" }) : null);
/** El apellido de la marca, espaciado, para las tarjetas dibujadas en lienzo. */
export const rotuloMarca = () => (dic ? AJUSTES[idiomaApp0].rotulo : "N U T R I C I Ó N");

/** Los botones de bandera. Al entrar o salir de un idioma de encima se recarga: hay textos ya calculados. */
export const BANDERAS = [{ code: "es", flag: "🇪🇸", nombre: "Español" }, { code: "mx", flag: "🇲🇽", nombre: "Español" }, { code: "en", flag: "🇬🇧", nombre: "English" }, { code: "de", flag: "🇩🇪", nombre: "Deutsch" }, { code: "fr", flag: "🇫🇷", nombre: "Français" }, { code: "pt", flag: "🇵🇹", nombre: "Português" }, { code: "sv", flag: "🇸🇪", nombre: "Svenska" }, { code: "fi", flag: "🇫🇮", nombre: "Suomi" }, { code: "it", flag: "🇮🇹", nombre: "Italiano" }];
export const elegirIdioma = (code, sinRecargar) => {
  const antes = idiomaApp();
  if (code === antes) return;
  poner(CLAVE, IDIOMAS[code] || code === "mx" ? code : null);
  poner("gbh:lang", code === "es" || code === "mx" ? "es" : "en");
  if (IDIOMAS[code] || IDIOMAS[antes] || code === "mx" || antes === "mx" || !sinRecargar) {
    const u = new URL(window.location.href); u.searchParams.delete("lang");   // si no, el parámetro volvería a mandar
    window.history.replaceState(null, "", u); window.location.reload();
  } else sinRecargar(code);
};

/** Antes de pintar: carga el diccionario. Con más de 6 s o sin red, la app arranca en inglés. */
export const prepararIdioma = () => {
  if (esAmericano()) parchear();
  const x = idiomaApp();
  if (x === "mx") return Promise.race([import("./mx.js").catch(() => null), new Promise((r) => setTimeout(r, 6000, null))]).then((m) => { if (m) { mex = m; parchear(); } });
  if (x === "en" && esAmericano()) return Promise.race([import("../inglesUS.js").catch(() => null), new Promise((r) => setTimeout(r, 4000, null))]).then((m) => { us = m; });
  if (!IDIOMAS[x]) return null;
  return Promise.race([IDIOMAS[x]().catch(() => null), new Promise((r) => setTimeout(r, 6000, null))])
    .then((m) => { if (m) activar(x, m[0].default, m[1].default); });
};

const MARCA = 0xE000, esMarca = (c) => c >= MARCA && c < 0xF8FF;
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HUECO = /\{\w+\}|<\d+>|#/g;
export const activar = (cod, d, e) => {
  dic = d; extra = e; idiomaApp0 = cod; memo = new Map(); decimalConComa(true);
  patrones = Object.keys(d).filter((k) => k.search(HUECO) >= 0).map((k) => {
    const huecos = k.match(HUECO), trozos = k.split(HUECO);
    const re = new RegExp("^" + trozos.map((t, i) => reEsc(t) + (i < huecos.length
      ? (huecos[i][0] === "<" ? "([\\uE000-\\uF8FF]+)" : huecos[i] === "#" ? "(#|[\\d.,]+)" : "([\\s\\S]*?)") : "")).join("") + "$");
    return { re, huecos, lit: trozos.reduce((a, b) => (b.length > a.length ? b : a), ""), peso: trozos.join("").length, de: d[k] };
  }).sort((a, b) => b.peso - a.peso);
  parchear();
};

// ── Cadenas ──────────────────────────────────────────────────────────────────
const numeros = (s) => (/\d[.,]\d|€\d/.test(s) ? s
  .replace(/(^|[^\w.,:/])([1-9]\d{0,2}(?:,\d{3})+)(\.\d+)?(?![\w/]|[.,]\d)/g, (_, x, a, b) => x + a.replace(/,/g, AJUSTES[idiomaApp0].miles) + (b ? "," + b.slice(1) : ""))
  .replace(/(^|[^\w.,:/])(\d+)\.(\d{1,2})(?![\d/]|\.\d)(\.?)/g, (t, x, a, b, p) => (p && +a > 0 && +a < 32 && +b > 0 && +b < 13 ? t : x + a + "," + b + p))   // \xc2\xab30.12.\xc2\xbb es una fecha
  .replace(/€\s?(\d[\d.,]*\d|\d)/g, "$1\u00a0€") : s);
const exacta = (s) => (Object.prototype.hasOwnProperty.call(dic, s) ? dic[s] : undefined);
const patron = (s) => {
  for (const p of patrones) {
    if (!s.includes(p.lit)) continue;
    const m = p.re.exec(s);
    if (!m) continue;
    const cola = {};
    p.huecos.forEach((h, i) => { (cola[h] = cola[h] || []).push(m[i + 1]); });
    return p.de.replace(HUECO, (h) => {
      const l = cola[h]; if (!l) return "";
      const v = l.length > 1 ? l.shift() : l[0];
      return h[0] === "<" || h === "#" ? v : cadena(v);
    });
  }
};
const faltas = new Set();
const buscar = (s) => {
  let r = exacta(s) ?? patron(s);
  if (r !== undefined) return r;
  const m = /^([^\p{L}\d{(]*)([\s\S]*?)([^\p{L}\d})%!?.…]*)$/u.exec(s);   // sin el emoji de delante o de detrás
  if (m && (m[1] || m[3]) && m[2] && (r = exacta(m[2]) ?? patron(m[2])) !== undefined) return m[1] + r + m[3];
  for (const corte of [/(\n+)/, /( · )/, /\u0001/]) {   // línea a línea y frase a frase (sin lookbehind: iOS < 16.4 no lo entiende)
    const t = (corte.source === "\\u0001" ? s.replace(/([.!?…]["”’)]?)( +)(?=[^a-z])/g, "$1\u0001$2\u0001") : s).split(corte);
    if (t.length > 1) { const u = t.map((x, i) => (i % 2 ? x : cadena(x))); if (u.some((x, i) => x !== t[i])) return u.join(""); }
  }
};
// «P:15g · C:10g · F:2g»: tres letras sueltas que el diccionario no ve; cada idioma tiene las suyas.
const LETRAS = { de: ["E", "KH", "F"], fr: ["P", "G", "L"], pt: ["P", "H", "G"], sv: ["P", "K", "F"], fi: ["P", "H", "R"], it: ["P", "C", "G"] };
const RE_MACROS = /\bP([: ]+[\d.,]+ ?g?) · C([: ]+[\d.,]+ ?g?) · F([: ]+[\d.,]+)/g;
const macros = (s) => {
  const l = LETRAS[idiomaApp0];
  return l && s.includes(" · C") ? s.replace(RE_MACROS, (_, p, c, f) => l[0] + p + " · " + l[1] + c + " · " + l[2] + f) : s;
};
/** Una hora «15:00» como se escribe donde está el usuario: en Estados Unidos, «3:00 PM». */
export const verHora = (h) => (us ? hora12(h) : h);
/** El nombre de un suplemento en el idioma de la app. Solo para pintarlo: por dentro sigue siendo la clave. */
export const verSupl = (n) => nombreSupl(n, idiomaApp0 || (idiomaApp() === "en" ? "en" : ""));
/** Un texto suelto: traducido si lo hay; si no, tal cual (con los números a la manera del idioma). */
export const cadena = (s) => {
  if (typeof s !== "string" || !/[A-Za-z\d]/.test(s)) return s;
  if (!dic) return mex ? mex.aMexico(s) : s;
  let r = memo.get(s);
  if (r !== undefined) return r;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(macros(s));
  const x = /[A-Za-z]{2}/.test(m[2]) ? buscar(m[2]) : undefined;
  if (x === undefined && /[A-Za-z]{3}/.test(m[2])) faltas.add(m[2]);
  r = m[1] + numeros(x ?? m[2]) + m[3];
  if (memo.size > 6000) memo.clear();
  memo.set(s, r);
  return r;
};
export const sinTraducir = () => [...faltas];

// ── Hijos de un elemento ─────────────────────────────────────────────────────
const vacio = (h) => h === null || h === undefined || h === true || h === false;
const esTexto = (h) => typeof h === "string" || typeof h === "number";
const suelto = (h) => (typeof h === "number" ? (Number.isInteger(h) ? h : cadena(String(h))) : typeof h === "string" ? cadena(h) : h);
/** Texto y elementos seguidos se buscan como UNA frase; cada elemento conserva su sitio en la lista. */
export const hijos = (l) => {
  if (!dic) {   // México: palabra a palabra, cada trozo por su lado y sin tocar los elementos
    if (!Array.isArray(l)) return typeof l === "string" ? cadena(l) : l;
    const o = l.map((h) => (typeof h === "string" ? cadena(h) : h));
    return o.some((h, i) => h !== l[i]) ? o : l;
  }
  if (!Array.isArray(l)) return suelto(l);
  const nText = l.reduce((a, h) => a + (typeof h === "string" && /[A-Za-z]/.test(h) ? 1 : 0), 0);
  if (!nText) return l.some((h) => (typeof h === "number" ? !Number.isInteger(h) : typeof h === "string" && /\d[.,]\d/.test(h))) ? l.map(suelto) : l;
  if (l.length === 1) return [suelto(l[0])];
  let s = "", nEl = 0;
  l.forEach((h, i) => { if (vacio(h)) return; if (esTexto(h)) s += h; else { s += String.fromCharCode(MARCA + i); nEl++; } });
  const mm = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), r = exacta(mm[2]) ?? patron(mm[2]) ?? (nEl ? undefined : buscar(mm[2]));
  if (r !== undefined) { const c = colocar(l, mm[1] + r + mm[3]); if (c) return c; }
  // sin frase entera: cada tramo de texto entre elementos, por su cuenta
  const out = l.slice();
  for (let i = 0; i < l.length; i++) {
    if (!esTexto(l[i])) continue;
    let j = i, t = "";
    while (j < l.length && (esTexto(l[j]) || vacio(l[j]))) { if (!vacio(l[j])) t += l[j]; out[j] = null; j++; }
    out[i] = cadena(t); i = j - 1;
  }
  return out;
};
const colocar = (l, s) => {
  const out = new Array(l.length).fill(null); let t = "", ini = 0, previo = -1, ok = true;
  const soltar = (hasta) => {
    if (!t) return;
    for (let i = ini; i < hasta; i++) if (vacio(l[i]) || esTexto(l[i])) { out[i] = numeros(t); t = ""; return; }
    ok = false;
  };
  for (let k = 0; k < s.length; k++) {
    const c = s.charCodeAt(k);
    if (!esMarca(c)) { t += s[k]; continue; }
    const i = c - MARCA;
    if (i <= previo) { ok = false; break; }
    soltar(i); out[i] = l[i]; previo = i; ini = i + 1;
  }
  if (ok) soltar(l.length);
  if (ok) return out;
  // el idioma cambia el orden o necesita un hueco que no había: lista nueva
  const li = []; t = "";
  for (let k = 0; k < s.length; k++) {
    const c = s.charCodeAt(k);
    if (esMarca(c)) { if (t) li.push(numeros(t)); t = ""; li.push(l[c - MARCA]); } else t += s[k];
  }
  if (t) li.push(numeros(t));
  return li;
};
const ATR = ["placeholder", "title", "aria-label", "alt", "label", "aria-valuetext", "aria-description"];
export const propiedades = (tipo, p, enKg) => {
  const ame = !enKg && esAmericano();
  if ((!dic && !mex && !us && !ame) || !p || tipo === "style" || tipo === "script" || p.translate === "no") return p;
  const f = ame ? (us ? (s) => aqui(aAmericano(s)) : aAmericano) : us ? aqui : null;
  let q = p;
  if (p.children !== undefined && p.children !== null) {
    let h = hijos(p.children);
    if (f) h = hijosAmericanos(h, f);
    if (h !== p.children) q = { ...p, children: h };
  }
  if (typeof tipo === "string") for (const a of ATR) if (typeof p[a] === "string") {
    let v = cadena(p[a]);
    if (f) v = f(v);
    if (v !== p[a]) { if (q === p) q = { ...p }; q[a] = v; }
  }
  return q;
};

// ── Lo que no pasa por JSX ───────────────────────────────────────────────────
let parcheado = false;
const suelta = (t) => (esAmericano() ? aqui(aAmericano(cadena(t))) : cadena(t));
const parchear = () => {
  if (parcheado || typeof window === "undefined") return;
  parcheado = true;
  try {
    const P = window.CanvasRenderingContext2D?.prototype;
    for (const f of ["fillText", "strokeText", "measureText"]) { const o = P?.[f]; if (o) P[f] = function (t, ...r) { return o.call(this, typeof t === "string" ? suelta(t) : t, ...r); }; }
    for (const f of ["alert", "confirm"]) { const o = window[f]; window[f] = (t) => o.call(window, suelta(String(t))); }
    if (navigator.share) { const o = navigator.share; navigator.share = (d) => o.call(navigator, d && d.text ? { ...d, text: suelta(d.text) } : d); }
  } catch { /* navegador que no deja: queda en inglés */ }
};
