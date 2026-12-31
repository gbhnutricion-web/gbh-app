// Unidades de la app: kg y cm, o libras y pies (30-dic-2026).
// Lo guardado y lo calculado sigue SIEMPRE en kg y cm: aquí solo se cambia lo que se lee y lo que se escribe.
// La halterofilia de competición se queda en kg (es la unidad oficial): esos ficheros llevan otro runtime de JSX.
const CLAVE = "gbh:unidades";
const HUSOS_US = /^(US\/.+|Pacific\/Honolulu|America\/(New_York|Detroit|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Adak|Boise|Juneau|Sitka|Metlakatla|Yakutat|Nome|Menominee|Indianapolis|Louisville|(Indiana|Kentucky|North_Dakota)\/.+))$/;
export const husoAmericano = (h) => HUSOS_US.test(h || "");
const inicial = () => {
  try { const g = localStorage.getItem(CLAVE); if (g === "americano" || g === "metrico") return g; } catch { /* sin almacén */ }
  try { return husoAmericano(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "americano" : "metrico"; } catch { return "metrico"; }
};
let ame = null, coma = false;
export const esAmericano = () => (ame === null ? (ame = inicial() === "americano") : ame);
/** Los idiomas de Europa escriben 72,5; con español en Estados Unidos se escribe 72.5. */
export const decimalConComa = (v) => { coma = !!v; };
/** Se recarga, como con el idioma: hay textos ya calculados. */
export const elegirUnidades = (x) => {
  if ((x === "americano") === esAmericano()) return;
  try { localStorage.setItem(CLAVE, x); } catch { return; }
  window.location.reload();
};

const LB = 0.45359237, IN = 2.54;
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const num = (s) => { const n = parseFloat(String(s).replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
const pinta = (n) => { const s = String(n); return coma ? s.replace(".", ",") : s; };
export const kgALb = (kg) => r1(kg / LB), lbAKg = (lb) => r2(lb * LB);
export const cmAIn = (cm) => r1(cm / IN), inACm = (i) => r2(i * IN);

// ── Para los campos: el rótulo, el valor que se enseña y el que se guarda ────
export const uPeso = () => (esAmericano() ? "lb" : "kg");
export const uLargo = () => (esAmericano() ? "in" : "cm");
const vacio = (v) => v === null || v === undefined || v === "" || Number.isNaN(num(v));
/** De kg al número que se pinta o se edita. En métrico devuelve lo mismo que entra. */
export const verPeso = (kg) => (!esAmericano() || vacio(kg) ? kg : kgALb(num(kg)));
export const verLargo = (cm) => (!esAmericano() || vacio(cm) ? cm : cmAIn(num(cm)));
/** De lo escrito a kg. Con `antes` (kg), si no se ha cambiado el número se devuelve el kg original, sin redondeos. */
export const leerPeso = (v, antes) => {
  if (!esAmericano() || vacio(v)) return v;
  if (!vacio(antes) && kgALb(num(antes)) === num(v)) return antes;
  return String(lbAKg(num(v)));
};
export const leerLargo = (v, antes) => {
  if (!esAmericano() || vacio(v)) return v;
  if (!vacio(antes) && cmAIn(num(antes)) === num(v)) return antes;
  return String(inACm(num(v)));
};
const pies = (cm) => { const t = Math.round(num(cm) / IN); return Math.floor(t / 12) + "'" + (t % 12) + '"'; };
/** La estatura con su unidad: «170 cm» o 5'7". */
export const estatura = (cm) => (esAmericano() && !vacio(cm) ? pies(cm) : cm + " cm");
/** La estatura para un campo de texto: 5'7" o 170. */
export const verEstatura = (cm) => (esAmericano() && !vacio(cm) ? pies(cm) : cm);
/** 5'7", 5 7, 5.7 o 67 (pulgadas) → cm enteros. En métrico, lo que entra. */
export const leerEstatura = (v) => {
  if (!esAmericano()) return v;
  const m = /^\s*(\d+)(?:\s*(?:'|’|′|ft|\.|,|\s)\s*(\d{1,2})?)?\s*(?:"|”|″|''|in)?\s*$/.exec(String(v ?? ""));
  if (!m) return "";
  const a = +m[1], b = +(m[2] || 0);
  if (a < 9) return b < 12 ? String(Math.round((a * 12 + b) * IN)) : "";
  return String(Math.round(a * IN));
};

// ── Textos ya escritos ───────────────────────────────────────────────────────
const N = "([-−+~≈]?)(\\d+(?:[.,]\\d+)?)", FIN = "(?![\\p{L}\\d²]|\\/m)";
const regla = (uni, de, a, dec) => {
  const re = new RegExp("(^|[^\\d.,\\p{L}])" + N + "(?:(\\s?[-–—→]\\s?| a | to | y | and )(\\d+(?:[.,]\\d+)?))?([\\s\\u00a0]?)(?:" + uni + ")" + FIN, "gu");
  return (s) => s.replace(re, (_, x, sg, n, sep, m, esp) => x + sg + pinta(dec(de(num(n)))) + (sep ? sep + pinta(dec(de(num(m)))) : "") + esp + a);
};
const kilos = regla("kg|kilos?", (n) => n / LB, "lb", r1);
const centimetros = regla("cm", (n) => n / IN, "in", r1);
const horno = regla("°\\s?C|º\\s?C|℃", (n) => n * 1.8 + 32, "°F", (n) => Math.round(n / 5) * 5);
const RAPIDO = /\d[\s\u00a0]?(kg|kilo|cm|°|º|℃)/;
export const aAmericano = (s) => (typeof s === "string" && RAPIDO.test(s) ? horno(centimetros(kilos(s))) : s);

const cocina = (n) => (n < 1 ? r1(n) : n < 10 ? Math.round(n * 2) / 2 : Math.round(n));
const gramos = regla("g|gr|gramos|grams?", (n) => n / 28.3495, "oz", (n) => (n < 0.1 ? 0.1 : cocina(n)));
const mililitros = regla("ml|mL", (n) => n / 29.5735, "fl oz", (n) => (n < 0.1 ? 0.1 : cocina(n)));
const litros = regla("l|L|litros?|litres?", (n) => n * 33.814, "fl oz", cocina);
const milimetros = regla("mm", (n) => n / 25.4, "in", (n) => (n < 0.1 ? 0.1 : r1(n)));
// «200 grados», «180º», «180°»: solo entre 80 y 260, que es el horno; un ángulo de 45º no se toca.
const GRADOS = /(^|[^\d.,])(\d{2,3})(?:(\s?[-–—]\s?| a | to )(\d{2,3}))?\s?(?:grados(?: cent[ií]grados| celsius)?|degrees(?: celsius)?|°|º)(?![\p{L}\d]|\s?[CF]\b)/giu;
const grados = (s) => s.replace(GRADOS, (t, x, n, sep, m) => { const u = +(m || n); if (u < 80 || u > 260) return t;
  const f = (c) => Math.round((c * 1.8 + 32) / 5) * 5; return x + f(+n) + (sep ? sep + f(+m) : "") + " °F"; });
/** Solo para ingredientes, compra y preparación: los gramos de los macros NO se convierten. */
export const enCocina = (s) => (esAmericano() && typeof s === "string" ? litros(mililitros(gramos(milimetros(aAmericano(grados(s)))))) : s);

/** Un lienzo no pasa por la capa: sus textos se convierten al pintarlos. */
export const lienzoAmericano = (x) => {
  if (!x || !esAmericano()) return x;
  const f = x.fillText.bind(x), m = x.measureText.bind(x);
  x.fillText = (t, ...r) => f(aAmericano(String(t)), ...r);
  x.measureText = (t) => m(aAmericano(String(t)));
  return x;
};

const esTexto = (h) => typeof h === "string" || typeof h === "number";
const nada = (h) => h === null || h === undefined || h === true || h === false;
/** Los hijos de un elemento: «{72.5} kg» llega en dos trozos y se lee como uno. */
export const hijosAmericanos = (l) => {
  if (!Array.isArray(l)) return aAmericano(l);
  let out = l;
  for (let i = 0; i < l.length; i++) {
    if (!esTexto(l[i])) continue;
    let j = i, t = "";
    while (j < l.length && (esTexto(l[j]) || nada(l[j]))) { if (!nada(l[j])) t += l[j]; j++; }
    const r = aAmericano(t);
    if (r !== t) { if (out === l) out = l.slice(); for (let k = i; k < j; k++) out[k] = null; out[i] = r; }
    i = j - 1;
  }
  return out;
};
