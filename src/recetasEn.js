// Recetario en inglés (MAESTRO-2026-1974 y siguientes). Los DATOS y toda la lógica de la app siguen en
// español; aquí se traduce SOLO al pintar. Las funciones son síncronas: si falta una traducción devuelven
// el español, la apuntan, una única petición agrupada la trae y avisa para volver a pintar.
//   Tablas: recipes_i18n e ingredientes_i18n (RPC recetario_i18n). Las genera y las sube
//   «04. Recetario/ingles/sube.py» en el Drive de GBH. La clave de un ingrediente es su texto con cada
//   número cambiado por «#», así que vale para cualquier ración.
import { concuerda } from "./concordancia.js";
import { buscarEspana, cadena, idiomaApp, recetasEncima } from "./i18n/capa.js";   // alemán y francés: las mismas tablas en i18n/recetasDe.js y recetasFr.js
let LS = "gbh:i18n:en:v2", X = null;
const DIAS = 14, TOPE = 600000;
let activo = false, rpc = null, medidas = null, tabla = null, temporizador = null, enCurso = false, pausaHasta = 0;
let mem = { t: 0, n: {}, p: {}, i: {} };
const cola = { n: new Set(), p: new Set(), i: new Set() };
const oyentes = new Set();

const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
const sinTildes = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const claveNombre = (s) => sinTildes(norm(s)).toLowerCase().replace(/œ/g, "oe");   // «boeuf» encuentra «bœuf»
const NUM = "(?:\\d+(?:[.,]\\d+)?(?:\\s*/\\s*\\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])";
const NUMS = new RegExp(`${NUM}(?:\\s*${NUM})*`, "g");
export const claveIng = (s) => norm(s).replace(NUMS, "#").toLowerCase();
export const raizIng = (s) => sinTildes(claveIng(s))
  .replace(/\b(de|del|la|el|los|las)\b/g, " ")
  .replace(/\b(\w{2,}[nrlzd])es\b/g, "$1").replace(/\b(\w{3,})s\b/g, "$1")
  .replace(/\s+/g, " ").trim();

const FRAC = { "¼": .25, "½": .5, "¾": .75, "⅓": .333, "⅔": .667, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875 };
const valor = (s) => (s.match(new RegExp(NUM, "g")) || []).reduce((a, x) => {
  if (FRAC[x]) return a + FRAC[x];
  const [p, q] = x.replace(/,/g, ".").split("/").map(parseFloat);
  return a + (q ? p / q : p);
}, 0);

// ── Carga ────────────────────────────────────────────────────────────────────
const guardar = () => {
  try {
    // se recorta una copia: lo que está en pantalla no se pierde ni se vuelve a pedir en bucle
    const m = { t: mem.t };
    for (const k of ["n", "p", "i"]) m[k] = Object.fromEntries(Object.entries(mem[k]).filter(([, v]) => v));   // lo no encontrado no se guarda
    let txt = JSON.stringify(m);
    while (txt.length > TOPE) {   // fuera la mitad más antigua de cada mapa
      for (const k of ["n", "p", "i"]) { const e = Object.entries(m[k]); m[k] = Object.fromEntries(e.slice(Math.ceil(e.length / 2))); }
      txt = JSON.stringify(m);
    }
    localStorage.removeItem(LS.replace(":v2", ":v1")); // la copia anterior ocupa sitio y ya no se lee
    localStorage.setItem(LS, txt);
  } catch { /* sin sitio: se vuelve a pedir */ }
};
const avisar = () => oyentes.forEach((f) => { try { f(); } catch { /* */ } });
const coger = (set, n) => { const a = [...set].slice(0, n); a.forEach((x) => set.delete(x)); return a; };

const vaciarCola = async () => {
  temporizador = null;
  if (enCurso || !rpc) return;
  enCurso = true;
  try {
    while (cola.n.size || cola.p.size || cola.i.size) {
      const n = coger(cola.n, 500), p = coger(cola.p, 40), i = coger(cola.i, 380);
      const d = await rpc("recetario_i18n", { p_lang: X ? X.p_lang : "en", p_nombres: n, p_ins: p,
        p_ing: [...new Set(i.flatMap((x) => [x, claveIng(x), "~" + raizIng(x)]))] });
      if (!d || !d.n) { pausaHasta = Date.now() + 20000; cola.n.clear(); cola.p.clear(); cola.i.clear(); return; }
      n.forEach((x) => { mem.n[x] = d.n[x] ?? null; });
      p.forEach((x) => { mem.p[x] = d.p[x] ?? null; });
      i.forEach((x) => { mem.i[x] = d.i[x] ?? d.i[claveIng(x)] ?? d.i["~" + raizIng(x)] ?? null; });
      if (!mem.t) mem.t = Date.now();
      guardar(); avisar();
    }
  } finally { enCurso = false; }
};
const pedir = (k, x) => {
  if (!rpc || Date.now() < pausaHasta) return;
  cola[k].add(x);
  if (!temporizador && !enCurso) temporizador = setTimeout(vaciarCola, 25);
};
const buscar = (k, x) => { const v = mem[k][x]; if (v === undefined) pedir(k, x); return v; };

/** La raíz de la app: idioma vigente y cómo llamar a la base. Devuelve si está activo. */
export const idiomaRecetas = (lang, llamarRpc) => {
  if (llamarRpc) rpc = llamarRpc;
  const antes = activo;
  activo = lang === "en";
  if (activo && !antes) {
    X = recetasEncima(); if (X) LS = X.LS;
    try {
      const g = JSON.parse(localStorage.getItem(LS) || "null");
      if (g && g.n && g.p && g.i && Date.now() - g.t < DIAS * 864e5) mem = g;
    } catch { /* caché ilegible: se vuelve a pedir */ }
    if (!tabla) Promise.all([import("./compraEn.js"), import("./alimentosEn.js")])
      .then(([c, a]) => {
        const l = (o) => (X ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, X.ALIMENTOS[v] || cadena(v)])) : o);
        tabla = l({ ...a.ALIMENTOS_EN, ...c.COMPRA_EN }); medidas = l(a.MEDIDAS_EN); avisar();
      }).catch(() => {});
  }
  return activo;
};
export const alLlegarIngles = (f) => { oyentes.add(f); return () => oyentes.delete(f); };
/** Espera a que no quede ninguna traducción por llegar (o a que pase el límite). Para el PDF. */
export const esperarIngles = async (ms = 6000) => {
  const fin = Date.now() + ms;
  while (activo && Date.now() < fin && (temporizador || enCurso || !tabla)) await new Promise((ok) => setTimeout(ok, 60));
};

// ── Lo que se pinta ──────────────────────────────────────────────────────────
const nomSimple = (n) => buscar("n", claveNombre(n));
/** Nombre de un plato o de una combinación («A + B», «Cena A · En el turno B»). */
export const nomEn = (nombre) => {
  if (!activo || !nombre) return nombre;
  const turno = /^Cena (.+?) · En el turno (.+)$/.exec(nombre);
  if (turno && X) return X.cena(nomEn(turno[1]), nomEn(turno[2]));
  if (turno) return `Dinner: ${nomEn(turno[1])} · On shift: ${nomEn(turno[2])}`;
  if (/ \+ /.test(nombre)) {
    const entero = mem.n[claveNombre(nombre)];
    return entero || nombre.split(" + ").map((x) => nomSimple(x) || x).join(" + ");
  }
  return nomSimple(nombre) || nombre;
};
/** UN ingrediente suelto. Nunca el texto entero: en inglés hay comas que en español no están. */
export const ingEn = (ing) => {
  if (!activo || !ing) return ing;
  const txt = norm(ing), v = buscar("i", txt.toLowerCase());
  if (!v) return ing;
  const nums = txt.match(NUMS) || [];
  const plant = v[1] && nums.length && valor(nums[0]) > 1 ? v[1] : v[0];
  if (!plant.includes("#")) return plant;
  let k = 0, falta = false;
  const res = plant.replace(/#/g, () => { const x = nums[k++]; if (x === undefined) falta = true; return X ? String(x) : String(x).replace(/,/g, "."); });
  return falta ? ing : concuerda(X ? idiomaApp() : "en", res, valor);
};
const insSimple = (nombre, ins) => {
  const v = buscar("p", claveNombre(nombre));
  if (!v) return ins;
  const largo = norm(ins).length;   // si la preparación española ha cambiado desde que se tradujo, manda la española
  return Math.abs(largo - v[1]) <= Math.max(6, v[1] * 0.03) ? v[0] : ins;
};
const PARTE = { Plato: "Main", "Guarnición": "Side", Cena: "Dinner", "En el turno": "On shift" };
export const insEn = (nombre, ins) => {
  if (!activo || !ins) return ins;
  if (/^— (Plato|Guarnición|Cena|En el turno): /.test(ins)) return ins.split(/\n\n(?=— (?:Plato|Guarnición|Cena|En el turno): )/).map((b) => {
    const m = /^— (Plato|Guarnición|Cena|En el turno): (.+?) —\n([\s\S]*)$/.exec(b);
    return m ? `— ${(X || { PARTE }).PARTE[m[1]]}: ${nomEn(m[2])} —\n${insSimple(m[2], m[3])}` : b;
  }).join("\n\n");
  return insSimple(nombre, ins);
};
const TIPOS = { Carne: "Meat", Pescado: "Fish", Vegetariana: "Vegetarian", Vegana: "Vegan", Postre: "Dessert", Ensalada: "Salad", "Sopa/Crema": "Soup", Directo: "No recipe" };
const TOMAS = { Desayuno: "Breakfast", Almuerzo: "Morning snack", Comida: "Lunch", Merienda: "Afternoon snack", Cena: "Dinner" };
export const tomaEn = (t) => (activo && (X ? X.TOMAS : TOMAS)[t]) || t;
export const tipoEn = (t) => (activo && (X ? X.TIPOS : TIPOS)[t]) || t;
const RACION = { "media ración": "half portion", "2/3 de la receta": "2/3 of the recipe", "3/4 de la receta": "3/4 of the recipe",
  "ración y cuarto": "1¼ portions", "ración y media": "1½ portions", "casi ración doble": "almost a double portion", "ración doble": "double portion",
  "ración doble y cuarto": "2¼ portions", "ración doble y media": "2½ portions", "casi ración triple": "almost a triple portion", "ración triple": "triple portion" };
export const racionEn = (r) => {
  if (!activo || !r) return r;
  const m = /^x\s*(\d+(?:[.,]\d+)?) de la receta$/.exec(r);
  if (X) return m ? X.deLaReceta(m[1].replace(".", ",")) : X.RACION[r] || r;
  return m ? `×${m[1].replace(",", ".")} of the recipe` : RACION[r] || r;
};
// Cantidades de la lista de la compra: salen de _fmtCompra (App.jsx) y fmtParte (PlanTab.jsx)
const PAL = { "bandeja": "tray", "cuña": "wedge", "paquete": "packet", "paquetes": "packets", "pieza": "piece", "piezas": "pieces", "lata": "tin", "latas": "tins",
  "malla": "net bag", "mallas": "net bags", "cabeza": "head", "cabezas": "heads", "bolsa": "bag", "bolsas": "bags", "bandejas": "trays", "tarrina": "tub", "tarrinas": "tubs",
  "trozo": "piece", "trozos": "pieces", "manojo": "bunch", "manojos": "bunches", "bote": "jar", "botes": "jars", "seco": "dried", "docena": "dozen", "docenas": "dozen",
  "brick": "carton", "bricks": "cartons", "brik": "carton", "briks": "cartons", "pack": "pack", "packs": "packs", "botella": "bottle", "botellas": "bottles",
  "sobre": "sachet", "sobres": "sachets", "vaso": "glass", "vasos": "glasses", "taza": "cup", "tazas": "cups", "tableta": "bar", "tabletas": "bars", "bloque": "block", "barra": "loaf",
  "ud": "pcs", "uds": "pcs", "cda": "tbsp", "cdas": "tbsp", "cdta": "tsp", "cdtas": "tsp", "cucharada": "tbsp", "cucharadas": "tbsp", "cucharadita": "tsp", "cucharaditas": "tsp",
  "o": "or", "y": "and", "de": "of", "para": "for", "veces": "times", "vez": "time" };
export const compraEn = (c) => {
  if (!activo || !c) return c;
  if (X) return String(c).replace(/al gusto/gi, X.alGusto).replace(/manojo o bote seco/g, X.manojoOBote).replace(/(\d)\.(\d)/g, "$1,$2").replace(/\b1 ud\b/g, X.ud1).replace(/\bud\b/g, "uds")
    .replace(/[a-záéíóúñ]+/gi, (w) => X.PAL[w.toLowerCase()] ?? w).replace(/ {2,}/g, " ");
  return String(c).replace(/al gusto/gi, "to taste").replace(/manojo o bote seco/g, "bunch or dried jar")
    .replace(/(\d),(\d)/g, "$1.$2").replace(/\b1 ud\b/g, "1 pc")
    .replace(/[a-záéíóúñ]+/gi, (w) => PAL[w.toLowerCase()] || w);
};
/** Artículo de la lista de la compra, con o sin su emoji delante. */
export const artEn = (nombre) => {
  if (!activo || !nombre) return nombre;
  const m = /^([^\p{L}\d]*)([\s\S]*)$/u.exec(nombre), base = m[2].trim();
  const v = tabla && tabla[base.toLowerCase()];
  if (v) return m[1] + v;
  const x = ingEn(base);
  return m[1] + (x === base ? base : x.charAt(0).toUpperCase() + x.slice(1));
};
/** Medida casera de «¿Qué comiste?» (tapa, puñado, chorrito…). */
export const medidaEn = (u) => (activo && medidas && medidas[u]) || u;
/** Para buscar en inglés: «spinach» → términos españoles con los que ya sabe buscar el recetario. */
export const terminosEs = (q) => {
  const mx = buscarEspana(q);   // «jitomate» encuentra las recetas con tomate
  if (mx.length) return mx.map(claveNombre);
  const n = claveNombre(q), b = X ? X.raiz(n) : n.replace(/(ies|es|s)$/, "");
  // En alemán las palabras se componen («Kichererbsenmehl»), y las cortas van enteras: «Eier» también encuentra «Ei», y «Reis» no se queda en «rei».
  const corta = X && X.compuestas && ` ${n.replace(/er$/, "")} `;
  if (!activo || !tabla || b.length < (corta ? 2 : 3)) return [];
  return Object.entries(tabla).filter(([, en]) => (corta ? (b.length > 2 && claveNombre(en).includes(b)) || ` ${claveNombre(en)} `.includes(corta) : (" " + claveNombre(en)).includes(" " + b))).map(([es]) => claveNombre(es));
};
// Dia de la semana (1 = lunes) para pintar; los datos siguen en espanol.
const DIAS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const diaEn = (i, es, corto) => (activo && DIAS_EN[i] ? (X ? (corto ? (Array.isArray(X.cortos) ? X.cortos[i] : X.DIAS[i].slice(0, X.cortos)) : X.DIAS[i]) : corto ? DIAS_EN[i].slice(0, 3) : DIAS_EN[i]) : es);
// Decimales con punto en ingles y con coma en espanol.
export const decimal = (s) => (activo && !X ? s : s.replace(".", ","));
