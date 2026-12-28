// ─── Cambio de receta con gemas: qué receta se ofrece (28-sep-2026) ──────────
// Quejas de Alejandro sobre varios pacientes: «da siempre las mismas opciones» y,
// a una paciente alérgica al salmón, le cambió el atún por salmón. Medido antes:
//  · Los rechazos se leían de profile.notas, una columna que NO existe: el filtro
//    de alergias recibía siempre un texto vacío y no vetaba nada a nadie. Los del
//    estándar viven en patient_config.notas; los del premium, en su hoja, que la
//    App no ve.
//  · No miraba la dieta (descarga, cetogénica, sin gluten, vegetariana…), ni los
//    desayunos realistas, ni «solo sencillas».
//  · Se quedaba con el PRIMER nivel de parecido que tuviera algo, aunque fueran
//    1 o 2 recetas, y sorteaba siempre entre las mismas 8. Sin memoria, pulsar
//    otra vez podía devolver la receta de antes.
// Ahora:
//  · el servidor manda en plan_json.cambio_receta qué recetas puede recibir ESTE
//    paciente en cada franja (permitidas_cambio de gbh_automatizacion.py: los
//    filtros duros de la programación), y la App cruza esa lista con los suyos
//    (rechazados de patient_config.notas y descartadas 🗑️ de hoy);
//  · el sorteo es entre las POOL mejores de TODOS los niveles, por orden (mismo
//    tipo y macros muy parecidos primero), no solo del primero con algo;
//  · cada hueco (semana · toma · día) recuerda lo ya enseñado y no lo repite
//    hasta haberlo enseñado todo; el parecido se mide contra la receta que puso
//    la programación, no contra la última que salió del cambio.
// Lo mismo para la receta del día de la pestaña Receta y su cambio con gemas (abajo).
// Tests: tests/cambioReceta.test.mjs (sin Node: 07. App GBH/arnes_cambio_receta.py).

export const F_MIN = 0.70, F_MAX = 1.40;        // = RACION_MIN/MAX del generador
export const MACRO_ESTRICTO = 0.35, MACRO_LAXO = 0.60;
export const POOL = 8;                           // candidatas en cada sorteo
export const PESO_FAVORITA = 4;                  // = FAVORITO_BOOST del generador

export const normNombreCambio = (s) =>
  String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Lista del servidor que corresponde a cada toma.
export const franjaCambio = (toma) =>
  toma === 'Desayuno' ? 'desayuno' : (toma === 'Comida' || toma === 'Cena') ? 'principal' : 'ligera';

// La lista del plan MÁS RECIENTE (por fecha_gen) que la traiga: las restricciones
// son del paciente, no de la semana. null si ningún plan la trae (planes de antes
// del 28-sep): entonces solo filtra la App.
function cambioReciente(planes) {
  let mejor = null, tMejor = -Infinity;
  for (const p of planes || []) {
    const c = p && p.plan_json && p.plan_json.cambio_receta;
    if (!c || c.v !== 1) continue;
    const t = Date.parse(p.fecha_gen || '') || 0;
    if (!mejor || t > tMejor) { mejor = c; tMejor = t; }
  }
  return mejor;
}
const comoSet = (lista) => (Array.isArray(lista) ? new Set(lista.map(String)) : null);

export function permitidasDePlanes(planes, toma) {
  const mejor = cambioReciente(planes);
  return comoSet(mejor && mejor[franjaCambio(toma)]);
}

const catBucket = (r) => {
  const c = String(r.categoria || r.Categoria || r['categoría'] || '').toLowerCase();
  if (/guarnici/.test(c)) return 'g';                 // 2-dic-2026: su propia franja
  if (/comida|cena/.test(c)) return 'cd';
  if (/desayuno|almuerzo|merienda/.test(c)) return 'dam';
  return null;
};
const kcalDe = (r) => parseFloat(r.calorias || r.calorias_totales) || 0;
const perfilDe = (p, h, g) => { const kc = p * 4 + h * 4 + g * 9; return kc > 0 ? [p * 4 / kc, h * 4 / kc, g * 9 / kc] : null; };
export const perfilReceta = (r) =>
  r ? perfilDe(parseFloat(r.proteinas_g) || 0, parseFloat(r.hidratos_g) || 0, parseFloat(r.grasas_g) || 0) : null;
// Reparto calórico P/H/G: 0 = idéntico, 2 = opuesto; sin datos, 0,5 (ni premia ni descarta).
export const distanciaMacros = (a, b) =>
  (!a || !b) ? 0.5 : Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

/**
 * Elige la receta que da el cambio.
 *  recetas      filas de `recipes` (Supabase)
 *  actual       la receta que se ve: {nombre, tipo, calorias, proteinas_g, hidratos_g, grasas_g, kcal_objetivo}
 *  ancla        la que puso la programación en ese hueco (mismos campos); null → actual
 *  toma         'Desayuno' | 'Almuerzo' | 'Comida' | 'Merienda' | 'Cena'
 *  permitidas   Set de id_receta de la franja (lista del servidor) o null
 *  rechazada    (receta) => bool: el filtro de la App (notas del paciente)
 *  descartadas, favoritas, vistas, enPlan: Sets de nombres normalizados
 *  azar         () => [0, 1)
 * Franja, lista del servidor, rechazados, descartadas y escala (ración 0,70-1,40)
 * son DUROS; el tipo y los macros solo ordenan, y nunca pasa de MACRO_LAXO.
 * Devuelve {receta, factor, pool, nivel, reinicio} o {receta: null, motivo}.
 */
export function elegirRecetaCambio({ recetas, actual, ancla = null, toma, permitidas = null,
  rechazada = () => false, descartadas = new Set(), favoritas = new Set(), vistas = new Set(),
  enPlan = new Set(), azar = Math.random }) {
  const lista = recetas || [];
  const kcalObjetivo = parseFloat(actual && actual.kcal_objetivo) || parseFloat(actual && actual.calorias) || 0;
  const nomActual = normNombreCambio(actual && actual.nombre);
  const ref = ancla || actual || {};
  const tipoRef = String(ref.tipo || '');
  const perfilRef = perfilReceta(ref);
  const bucket = toma === 'Guarnición' ? 'g' : (toma === 'Comida' || toma === 'Cena') ? 'cd' : 'dam';
  const hayCategorias = lista.some((r) => catBucket(r) !== null);   // red por si faltara el dato
  const nom = (r) => normNombreCambio(r.nombre || r.nombre_receta || '');
  const escala = (r) => {
    const k = kcalDe(r);
    if (!kcalObjetivo || !k) return false;
    const f = kcalObjetivo / k;
    return f >= F_MIN && f <= F_MAX;
  };
  const validas = [];
  for (const r of lista) {
    const n = nom(r);
    if (!n || n === nomActual) continue;
    if (hayCategorias && catBucket(r) !== bucket) continue;
    if (permitidas && !permitidas.has(String(r.id_receta == null ? '' : r.id_receta))) continue;
    if (descartadas.has(n) || rechazada(r) || !escala(r)) continue;
    const d = distanciaMacros(perfilRef, perfilReceta(r));
    const mismo = String(r.tipo || '') === tipoRef;
    // Los cuatro niveles de siempre: 1) mismo tipo y macros muy parecidos,
    // 2) otro tipo y muy parecidos, 3) mismo tipo y razonables, 4) otro y razonables.
    const nivel = d <= MACRO_ESTRICTO ? (mismo ? 1 : 2) : d <= MACRO_LAXO ? (mismo ? 3 : 4) : 0;
    if (nivel) validas.push({ r, n, d, nivel, repe: enPlan.has(n) ? 1 : 0 });
  }
  if (!validas.length) return { receta: null, motivo: 'sin_alternativa' };
  // Lo ya enseñado en este hueco no vuelve hasta que se ha enseñado todo.
  let cands = validas.filter((x) => !vistas.has(x.n));
  const reinicio = !cands.length;
  if (reinicio) cands = validas;
  // Mejor nivel primero; dentro del nivel, lo que no está ya en la semana y lo más parecido.
  cands.sort((a, b) => a.nivel - b.nivel || a.repe - b.repe || a.d - b.d || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));
  const pool = cands.slice(0, POOL);
  const pesos = pool.map((x) => (favoritas.has(x.n) ? PESO_FAVORITA : 1));
  let u = azar() * pesos.reduce((s, x) => s + x, 0);
  let elegida = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) { u -= pesos[i]; if (u < 0) { elegida = pool[i]; break; } }
  // Ración: el mismo escalado de antes, en pasos de 0,05 dentro de 0,70-1,40.
  const kBase = kcalDe(elegida.r);
  let factor = 1;
  if (kcalObjetivo > 0 && kBase > 0) {
    factor = Math.round(Math.max(F_MIN, Math.min(F_MAX, kcalObjetivo / kBase)) * 20) / 20;
    if (Math.abs(factor - 1) < 0.05) factor = 1;
  }
  return { receta: elegida.r, factor, pool: pool.map((x) => x.r), nivel: elegida.nivel, reinicio };
}

// ── Menú desglosado (1º y 2º, o plato y postre): cambio plato a plato (12-oct-2026) ──
// Aritz, en su primera semana con dos platos en comida y cena, no podía cambiar
// ninguno: la App escondía «Cambiar» en los menús porque cambiar un plato
// descuadraba los totales guardados de la toma. Ahora cada plato se cambia por
// separado, con los roles con que lo eligió la programación
// (elegir_menu_desglosado de gbh_automatizacion.py):
//  · 1º → solo lo que vale de entrante: la lista 'entrante' del servidor
//    (_mascara_entrante: sopa/crema, ensalada o vegetariano de corte hidrato).
//    Si el plan no la trae (generado antes del 12-oct), solo sopa/crema o
//    ensalada: menos variedad, pero nunca un plato proteico de primero.
//  · 2º → de 'principal', nunca de tipo entrante y, si hay alguno, con al menos
//    el 20 % de las kcal en proteína (la preferencia de rol='segundo').
//  · Plato (menú con postre) → como una comida normal; Postre → de 'ligera' y
//    de tipo Postre.
//  · Nunca el mismo plato que el otro del menú. Las kcal son las que puso la
//    programación al plato, y la celda se recompone como _componer_menu.
export const TIPOS_ENTRANTE = new Set(['Sopa/Crema', 'Ensalada']);   // = TIPOS_ENTRANTE del generador
export const PROTEINA_SEGUNDO = 0.20;                                 // = el 20 % de rol='segundo'

export function rolPlatoMenu(etiquetas, i) {
  const et = String((Array.isArray(etiquetas) && etiquetas[i]) || '');
  if (et === '1º') return 'entrante';
  if (et === '2º') return 'segundo';
  if (et === 'Postre') return 'postre';
  if (et === 'Plato') return 'principal';
  if (et === 'Guarnición') return 'guarnicion';   // 2-dic-2026: «Plato + Guarnición»
  return i === 0 ? 'entrante' : 'segundo';      // sin etiquetas: el menú clásico
}

// Las listas del servidor de cada rol: el postre sale de la franja ligera; el
// resto, de la principal, y el 1º además de 'entrante' (null si no viene).
export function listasPlatoMenu(planes, rol) {
  const c = cambioReciente(planes);
  if (rol === 'postre') return { permitidas: comoSet(c && c.ligera), entrantes: null };
  // Guarnición (2-dic-2026): solo de la lista 'guarnicion' del servidor; sin
  // ella (planes de antes) no se ofrece nada, nunca un plato principal.
  if (rol === 'guarnicion') return { permitidas: comoSet((c && c.guarnicion) || []), entrantes: null };
  return { permitidas: comoSet(c && c.principal), entrantes: rol === 'entrante' ? comoSet(c && c.entrante) : null };
}

const idReceta = (r) => String(r.id_receta == null ? '' : r.id_receta);
const esProteica = (r) => (parseFloat(r.proteinas_g) || 0) * 4 >= kcalDe(r) * PROTEINA_SEGUNDO;

/**
 * Elige el plato nuevo de un menú. Mismos parámetros que elegirRecetaCambio
 * (actual = el plato que se ve, con su kcal_objetivo), salvo `toma`, que la pone
 * el rol, más:
 *  rol        'entrante' | 'segundo' | 'principal' | 'postre' (rolPlatoMenu)
 *  entrantes  Set de id_receta de la lista 'entrante' del servidor, o null
 *  otro       nombre del otro plato del menú: nunca sale
 */
// Lo que cada rol del menú NO admite, y la franja en la que se busca.
function filtroRol(rol, entrantes, otro, rechazada) {
  const tipo = (r) => String(r.tipo || '');
  const encaja = rol === 'entrante' ? (entrantes ? (r) => entrantes.has(idReceta(r)) : (r) => TIPOS_ENTRANTE.has(tipo(r)))
    : rol === 'segundo' ? (r) => !TIPOS_ENTRANTE.has(tipo(r))
    : rol === 'postre' ? (r) => tipo(r) === 'Postre'
    : rol === 'guarnicion' ? (r) => /guarnici/i.test(String(r.categoria || r.Categoria || ''))
    : () => true;
  const nomOtro = normNombreCambio(otro);
  return {
    toma: rol === 'postre' ? 'Merienda' : rol === 'guarnicion' ? 'Guarnición' : 'Comida',
    veta: (r) => rechazada(r) || !encaja(r) || (!!nomOtro && normNombreCambio(r.nombre || r.nombre_receta) === nomOtro),
  };
}
export function elegirPlatoMenu({ rol, entrantes = null, otro = null, rechazada = () => false, ...resto }) {
  const { toma, veta } = filtroRol(rol, entrantes, otro, rechazada);
  if (rol === 'segundo') {
    const proteica = elegirRecetaCambio({ ...resto, toma, rechazada: (r) => veta(r) || !esProteica(r) });
    if (proteica.receta) return proteica;
  }
  return elegirRecetaCambio({ ...resto, toma, rechazada: veta });
}

// ── Recetario del cambio (28-dic-2026): el paciente elige, no se sortea ───────
// El sorteo daba siempre la misma familia (merluza → pescado) porque el mismo tipo
// iba primero. Ahora «Cambiar» abre las recetas de la franja a ±25 kcal del plato
// original, agrupadas por alimento. Los filtros duros son los del sorteo.
export const MARGEN_KCAL = 25;
export const GRUPOS = ['carne', 'pescado', 'huevo', 'vegetal', 'legumbre', 'ensalada', 'sopa', 'dulce', 'otros'];
const NUM = { '¼': 0.25, '⅓': 0.33, '½': 0.5, '⅔': 0.67, '¾': 0.75 };
const aNumero = (t) => (t.match(/\d+(?:[.,]\d+)?|[¼⅓½⅔¾]/g) || []).reduce((s, x) => s + (NUM[x] || parseFloat(x.replace(',', '.')) || 0), 0);
// Gramos de huevo del plato: «2 huevos (110 g)», «3 huevos duros», «5 claras de huevo».
export function gramosHuevo(ingredientes) {
  return String(ingredientes || '').split(/,(?!\d)|\n|;/).reduce((s, parte) => {
    const m = parte.match(/^\s*(?:-\s*)?([\d.,¼⅓½⅔¾ ]*)\s*(?:g\s+(?:de\s+)?)?(huevos?|claras?)\b/i);
    if (!m) return s;
    const g = parte.match(/(\d+)\s*(?:g|ml)\b/i);
    return s + (g ? +g[1] : aNumero(m[1]) * (/clara/i.test(m[2]) ? 33 : 55));
  }, 0);
}
const LEGUMBRE = /\b(lentejas?|garbanzos?|alubias?|judias? (?:blancas?|pintas?|rojas?)|frijoles?|humus|hummus|falafel|soja texturizada|edamame)\b/;
export function grupoAlimento(r) {
  const t = String(r.tipo || r.Tipo || ''), n = normNombreCambio(r.nombre || r.nombre_receta);
  if (t === 'Carne') return 'carne';
  if (t === 'Pescado') return 'pescado';
  if (t === 'Postre') return 'dulce';
  if (/\b(huevos?|claras|revuelto|frittata|tortilla (?:francesa|de|con))\b/.test(n) && gramosHuevo(r.ingredientes) >= 50) return 'huevo';
  if (t !== 'Ensalada' && t !== 'Sopa/Crema' && gramosHuevo(r.ingredientes) >= 100) return 'huevo';
  if (t === 'Ensalada') return 'ensalada';
  if (t === 'Sopa/Crema') return 'sopa';
  if (LEGUMBRE.test(n)) return 'legumbre';
  return t === 'Vegana' || t === 'Vegetariana' ? 'vegetal' : 'otros';
}
// Desayuno, almuerzo, merienda y postre van por tipo de plato, no por alimento: 974 de
// las 2.383 recetas de esa franja son «Postre» y 1.058 vegetarianas o veganas, así que el
// tipo no separa una tostada de unas gachas. Manda la palabra que sale ANTES en el
// nombre («Huevos revueltos con tostada» es huevo; «Tostada con huevo», tostada).
export const GRUPOS_DESAYUNO = ['desayuno', 'tostada', 'postre', 'tortitas', 'huevo', 'batido', 'fruta', 'picoteo'];
const POR_NOMBRE = [
  ['tostada', 'tostad[ao]s?|tostas?|pan|panes|panecillos?|panini|sandwich(?:es)?|bocadillos?|bocatas?|bagels?|rollitos?|wraps?|burritos?|fajitas?|quesadillas?|molletes?|montaditos?|pulguitas?|croissants?|biscotes?|medianoches?|pitas?|focaccias?|pizzas?|bruschettas?|pitufos?|serranitos?|tortillas? (?:integral(?:es)?|de (?:trigo|maiz|harina))'],
  ['tortitas', 'tortitas?|crepes?|creps?|gofres?|pancakes?|panqueques?|blinis?'],
  ['huevo', 'huevos?|tortillas?|revueltos?|claras|omelettes?|frittatas?|shakshuka'],
  ['batido', 'batidos?|smoothies?|licuados?|zumos?|vasos?|leche (?:con|dorada)|cafe con|horchata|infusion|limonadas?|granizados?|bebida de'],
  ['postre', 'bizcoch(?:os?|itos?)|brownies?|blondies?|mug ?cakes?|cheesecakes?|galletas?|cookies?|muffins?|magdalenas?|cupcakes?|tartas?|tartaletas?|tartitas?|mousses?|natillas?|sorbetes?|helados?|polos?|flan(?:es)?|trufas?|bombon(?:es)?|barritas?|bolitas?|bolas?|bocaditos?|rosquill[ao]s?|donuts?|roscon|hojaldres?|pudin(?:g|es)?|budin|coulant|tiramisu|turron|bollitos?|bollos?|cremas? de|compotas?|gelatinas?|arroz con leche|torrijas?|pastel(?:es|itos?)?|palmeritas?|churros?|chocolate|petit suisse|postres?'],
  ['desayuno', 'gachas|parfaits?|porridges?|avena|overnight|bol(?:es)?|bowls?|yogur(?:es)?|granola|mueslis?|chia|cereales|requeson|cottage|queso|skyr|kefir|cuscus|quinoa|arroz|copos|cuajada'],
  ['fruta', 'frutas?|brochetas? de fruta|macedonias?|kiwis?|platanos?|manzanas?|peras?|fresas|naranjas?|mango|pina|melon|sandia|melocoton(?:es)?|higos?|uvas|frambuesas|arandanos|pomelo|mandarinas?|papaya|granada|frutos rojos|caquis?|nectarinas?|ciruelas?|albaricoques?|cerezas'],
  ['picoteo', 'frutos secos|hummus|pates?|untables?|dip|palomitas|crackers?|bastones|palitos|garbanzos|brochetas?|pinchos'],
].map(([g, x]) => [g, new RegExp(`\\b(?:${x})\\b`)]);
export function grupoDesayuno(r) {
  const n = normNombreCambio(r.nombre || r.nombre_receta);
  let mejor = null, pos = Infinity;
  for (const [g, x] of POR_NOMBRE) { const i = n.search(x); if (i >= 0 && i < pos) { pos = i; mejor = g; } }
  return mejor || (String(r.tipo || r.Tipo || '') === 'Postre' ? 'postre' : 'picoteo');
}
/**
 * Todas las recetas por las que se puede cambiar un plato, en grupos por alimento
 * (comida y cena) o por tipo de plato (el resto de tomas).
 * Mismos parámetros que elegirRecetaCambio; en un menú, además rol, entrantes y otro.
 * La ración entera va primero; si el grupo se queda corto, ración ajustada ±15 % y,
 * si sigue corto, la 0,70-1,40 de siempre. Las kcal que se enseñan son las finales.
 * → [{grupo, platos: [{receta, factor, kcal, p, h, g}]}], de macros más a menos parecidos.
 */
export function recetasParaCambio({ recetas, actual, ancla = null, toma, permitidas = null, rechazada = () => false,
  descartadas = new Set(), favoritas = new Set(), enPlan = new Set(), rol = null, entrantes = null, otro = null,
  margen = MARGEN_KCAL, suficientes = 12 }) {
  const objetivo = parseFloat(actual && actual.kcal_objetivo) || parseFloat(actual && actual.calorias) || 0;
  if (!objetivo) return [];
  const f = rol ? filtroRol(rol, entrantes, otro, rechazada) : { toma, veta: rechazada };
  const bucket = f.toma === 'Guarnición' ? 'g' : (f.toma === 'Comida' || f.toma === 'Cena') ? 'cd' : 'dam';
  const hayCategorias = (recetas || []).some((r) => catBucket(r) !== null);
  const nomActual = normNombreCambio(actual.nombre), perfil = perfilReceta(ancla || actual);
  const niveles = {}, yaEsta = new Set(), agrupar = bucket === 'dam' ? grupoDesayuno : grupoAlimento;
  for (const r of recetas || []) {
    const n = normNombreCambio(r.nombre || r.nombre_receta), base = kcalDe(r);
    if (!n || !base || n === nomActual || yaEsta.has(n)) continue;
    if (hayCategorias && catBucket(r) !== bucket) continue;
    if (permitidas && !permitidas.has(idReceta(r))) continue;
    if (descartadas.has(n) || f.veta(r)) continue;
    let factor = 1;
    if (Math.abs(base - objetivo) > margen) factor = Math.round((objetivo / base) * 20) / 20;
    const kcal = Math.round(base * factor);
    if (factor < F_MIN || factor > F_MAX || Math.abs(kcal - objetivo) > margen) continue;
    const d = distanciaMacros(perfil, perfilReceta(r));
    if (d > MACRO_LAXO) continue;
    yaEsta.add(n);
    const g = agrupar(r), nivel = factor === 1 ? 0 : factor >= 0.85 && factor <= 1.15 ? 1 : 2;
    const x = (k) => Math.round((parseFloat(r[k]) || 0) * factor);
    ((niveles[g] = niveles[g] || [[], [], []])[nivel]).push({ receta: r, factor, kcal, p: x('proteinas_g'), h: x('hidratos_g'), g: x('grasas_g'),
      d, n, repe: enPlan.has(n), favorita: favoritas.has(n) });
  }
  const orden = (a, b) => (b.favorita - a.favorita) || (a.repe - b.repe) || a.d - b.d || (a.n < b.n ? -1 : 1);
  return (bucket === 'dam' ? GRUPOS_DESAYUNO : GRUPOS).filter((g) => niveles[g]).map((g) => {
    const platos = [];
    for (const nivel of niveles[g]) { if (platos.length >= suficientes) break; platos.push(...nivel.sort(orden)); }
    return { grupo: g, platos };
  });
}

// La celda de un menú con el plato i cambiado, como la compone el servidor
// (_componer_menu): nombre «1º A · 2º B», tipo (el del 2º; el del plato si va
// con postre), kcal y macros como suma de los dos platos, ingredientes juntos e
// instrucciones de cada plato con su rótulo. El resto de claves de la celda
// (compuesta, etiquetas, raciones…) se conserva; la celda de entrada no se toca.
const numero = (x) => { const v = parseFloat(x); return Number.isFinite(v) ? v : 0; };
const decima = (x) => Math.round(x * 10) / 10;
export function recomponerMenu(celda, i, plato) {
  const platos = (celda.platos || []).map((p, k) => (k === i ? plato : p));
  const et = (Array.isArray(celda.etiquetas) && celda.etiquetas.length >= 2) ? celda.etiquetas : ['1º', '2º'];
  const [a, b] = platos;
  const na = a.Nombre_Receta || '', nb = b.Nombre_Receta || '';
  // «Plato + Guarnición» se nombra como el servidor: «Plato + guarnición».
  const nombre = et[1] === 'Guarnición'
    ? `${na} + ${nb.charAt(0).toLowerCase()}${nb.slice(1)}`
    : `${et[0]} ${na} · ${et[1]} ${nb}`;
  return {
    ...celda,
    Nombre_Receta: nombre,
    Tipo: ((et[1] === 'Postre' || et[1] === 'Guarnición') ? a.Tipo : b.Tipo) || '',
    Calorias_Totales: Math.round(numero(a.Calorias_Totales) + numero(b.Calorias_Totales)),
    Proteinas_g: decima(numero(a.Proteinas_g) + numero(b.Proteinas_g)),
    Hidratos_g: decima(numero(a.Hidratos_g) + numero(b.Hidratos_g)),
    Grasas_g: decima(numero(a.Grasas_g) + numero(b.Grasas_g)),
    Ingredientes: [a.Ingredientes, b.Ingredientes].filter(Boolean).join(', '),
    Instrucciones: `— ${et[0]}: ${na} —\n${a.Instrucciones || ''}\n\n— ${et[1]}: ${nb} —\n${b.Instrucciones || ''}`,
    platos,
  };
}

// ── Receta del día (pestaña Receta) ───────────────────────────────────────────
// La del día salía de la fecha, igual para todos, y su cambio con gemas daba cada
// día las MISMAS tres recetas a todo el mundo, sin mirar alergias ni dieta. Ahora
// usan las mismas fuentes que el cambio del plan: la lista del servidor (todas las
// franjas), los rechazados de patient_config.notas y las descartadas 🗑️.

// Unión de las listas de las tres franjas del plan más reciente que las traiga.
export function permitidasTodas(planes) {
  const partes = ['Desayuno', 'Almuerzo', 'Comida'].map((t) => permitidasDePlanes(planes, t));
  if (partes.some((p) => p === null)) return null;
  return new Set(partes.flatMap((p) => [...p]));
}

// ── Fruta de temporada (13-oct-2026, MAESTRO-2026-909) ───────────────────────
// `recipes.temporadas` la escribe 04. Recetario/sincronizar_temporadas.py con la regla del
// generador (temporadas_receta, base GBH_Frutas_Temporada.csv): las estaciones en que la
// receta es de temporada, o null si lo es todo el año. Estaciones en fechas fijas, como
// `estacion_de` del servidor: primavera desde el 21-mar, verano desde el 21-jun, otoño
// desde el 23-sep, invierno desde el 21-dic.
export const ESTACIONES = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
export const CATEGORIAS_GENERALES = ['Comida/Cena', 'Desayuno/Almuerzo/Merienda'];

export function estacionDe(fecha = new Date()) {
  const md = (fecha.getMonth() + 1) * 100 + fecha.getDate();
  if (md >= 321 && md < 621) return 'Primavera';
  if (md >= 621 && md < 923) return 'Verano';
  if (md >= 923 && md < 1221) return 'Otoño';
  return 'Invierno';
}

// Sin estación pedida, o sin dato (null = todo el año; columna aún no leída), vale.
export function deTemporada(r, estacion) {
  if (!estacion || !r || r.temporadas == null) return true;
  const t = Array.isArray(r.temporadas) ? r.temporadas
    : String(r.temporadas).replace(/[{}"]/g, '').split(',').map((s) => s.trim()).filter(Boolean);
  return t.includes(estacion);
}

export function puedeComer(r, { permitidas = null, rechazada = () => false, descartadas = new Set(),
  estacion = null, categorias = null } = {}) {
  if (!r) return false;
  if (permitidas && !permitidas.has(String(r.id_receta == null ? '' : r.id_receta))) return false;
  // Receta del día (13-oct-2026, MAESTRO-2026-909): solo las dos categorías generales —las
  // propias, como Post-entreno, son de quien las tiene en su pauta— y solo de temporada.
  if (categorias && !categorias.has(r.categoria)) return false;
  if (!deTemporada(r, estacion)) return false;
  return !descartadas.has(normNombreCambio(r.nombre || r.nombre_receta || '')) && !rechazada(r);
}

// Cambio con gemas: al azar entre las que puede comer, sin repetir lo enseñado hoy
// (enseñado todo, vuelve a empezar). null si no puede comer ninguna.
export function recetaDelDiaAlAzar({ recetas, permitidas = null, rechazada = () => false,
  descartadas = new Set(), excluir = new Set(), azar = Math.random, estacion = null, categorias = null }) {
  const ok = (recetas || []).filter((r) => puedeComer(r, { permitidas, rechazada, descartadas, estacion, categorias }));
  if (!ok.length) return null;
  const nuevas = ok.filter((r) => !excluir.has(String(r.id_receta)));
  const pool = nuevas.length ? nuevas : ok;
  return pool[Math.floor(azar() * pool.length) % pool.length];
}

// La gratuita: fija para todo el día (misma clave, misma receta) entre las que puede comer.
export function recetaDelDiaFija({ recetas, clave, permitidas = null, rechazada = () => false, descartadas = new Set(),
  estacion = null, categorias = null }) {
  const ok = (recetas || []).filter((r) => puedeComer(r, { permitidas, rechazada, descartadas, estacion, categorias }))
    .sort((a, b) => (String(a.id_receta) < String(b.id_receta) ? -1 : String(a.id_receta) > String(b.id_receta) ? 1 : 0));
  if (!ok.length) return null;
  let h = 0;
  for (const ch of String(clave)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ok[h % ok.length];
}

// ── Memoria de cada hueco (localStorage del teléfono) ─────────────────────────
// Qué receta puso la programación (el ancla del parecido) y qué se ha enseñado.
// Solo vale mientras la receta que se ve sea la última que dio el cambio o la
// original: si el hueco cambió por otro lado (se regeneró la semana, otro
// teléfono), se empieza de cero. Sin almacenamiento, se degrada a lo de antes.
const PREFIJO_MEM = 'gbh:cambio:';
const DIAS_MEM = 21;
export const claveMemoriaCambio = (perfil, semana, toma, dia) => `${PREFIJO_MEM}${perfil}:${semana}:${toma}:${dia}`;

const anclaDe = (r) => (r ? { nombre: r.nombre || r.nombre_receta || '', tipo: r.tipo || '',
  proteinas_g: parseFloat(r.proteinas_g) || 0, hidratos_g: parseFloat(r.hidratos_g) || 0,
  grasas_g: parseFloat(r.grasas_g) || 0 } : null);

export function leerMemoriaCambio(storage, clave, actual) {
  const nomAct = normNombreCambio(actual && actual.nombre);
  let m = null;
  try { m = JSON.parse((storage && storage.getItem(clave)) || 'null'); } catch (e) { m = null; }
  if (m && m.ancla && Array.isArray(m.vistas)
      && (m.ultima === nomAct || normNombreCambio(m.ancla.nombre) === nomAct)) {
    return { ancla: m.ancla, vistas: new Set(m.vistas) };
  }
  return { ancla: anclaDe(actual), vistas: new Set(nomAct ? [nomAct] : []) };
}

export function guardarMemoriaCambio(storage, clave, { ancla, vistas, actual, elegida, reinicio }, ahora = Date.now()) {
  const nomEl = normNombreCambio(elegida && (elegida.nombre || elegida.nombre_receta));
  // Al empezar otra vuelta se olvida lo enseñado, salvo la original y la que se
  // acaba de dejar, para que no vuelva a la pulsación siguiente.
  const v = new Set(reinicio ? [] : vistas || []);
  if (reinicio) [ancla && ancla.nombre, actual && actual.nombre].forEach((x) => { if (x) v.add(normNombreCambio(x)); });
  if (nomEl) v.add(nomEl);
  try {
    if (!storage) return;
    storage.setItem(clave, JSON.stringify({ ancla, vistas: [...v].slice(-300), ultima: nomEl, ts: ahora }));
    podarMemoriaCambio(storage, ahora);
  } catch (e) { /* sin almacenamiento: el cambio funciona igual, sin memoria */ }
}

export function podarMemoriaCambio(storage, ahora = Date.now()) {
  try {
    const viejas = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k || !k.startsWith(PREFIJO_MEM)) continue;
      let ts = 0;
      try { ts = (JSON.parse(storage.getItem(k)) || {}).ts || 0; } catch (e) { ts = 0; }
      if (!(ahora - ts < DIAS_MEM * 864e5)) viejas.push(k);
    }
    viejas.forEach((k) => storage.removeItem(k));
  } catch (e) { /* nada que podar */ }
}
