// El sueño del móvil: la parte que solo hace cuentas (2-ene-2027, orden de Alejandro: «añade también
// el sueño»). Sin complementos ni React, para poder probarla entera (tests/motorSueno.test.mjs).
//
// Reglas:
//  · La noche del día D va de las 18:00 de D-1 a las 18:00 de D, en hora local. Quien trabaja de
//    noche y duerme por la mañana también la tiene contada en su día.
//  · Un mismo sueño lo suelen escribir DOS fuentes (el reloj y el teléfono). No se suman: se cuenta
//    cada fuente por su lado y manda la que más durmió. Así el número coincide con el que la persona
//    ve en su propia app de sueño.
//  · Estar en la cama no es dormir, y despertarse tampoco: se quitan.
//  · La app marca la misión; NUNCA la desmarca.

export const META_MIN = 420;                 // 7 horas
export const DIAS_SUENO = 8;                 // noches que se leen: hoy y las siete anteriores
export const TOPE_MIN = 16 * 60;             // más que esto en una noche es un dato roto
export const MINIMO_MIN = 30;                // menos que esto no es una noche: no se enseña
const DESPIERTO = new Set(['awake', 'inbed', 'in_bed', 'awakeinbed', 'awake_in_bed', 'outofbed', 'out_of_bed']);

const despierto = (s) => DESPIERTO.has(String(s || '').toLowerCase());
const ms = (x) => { const t = x instanceof Date ? x.getTime() : Date.parse(x); return Number.isFinite(t) ? t : null; };
const dos = (n) => String(n).padStart(2, '0');
export const claveNoche = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;

// [inicio, fin) de la noche que corresponde al día de `d`, en milisegundos.
export function ventanaNoche(d) {
  const a = d.getFullYear(), m = d.getMonth(), n = d.getDate();
  return [new Date(a, m, n - 1, 18).getTime(), new Date(a, m, n, 18).getTime()];
}

// Desde cuándo hay que pedir muestras para tener las `dias` últimas noches.
export function inicioLectura(ahora, dias = DIAS_SUENO) {
  return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - dias, 18);
}

// Une tramos solapados: lista de [inicio, fin] ordenada y sin pisarse.
export function unirTramos(tramos) {
  const v = tramos.filter(([a, b]) => a != null && b != null && b > a).sort((x, y) => x[0] - y[0]);
  const s = [];
  for (const [a, b] of v) {
    const u = s[s.length - 1];
    if (u && a <= u[1]) u[1] = Math.max(u[1], b); else s.push([a, b]);
  }
  return s;
}

// `tramos` menos `quitar` (los dos ya unidos).
export function restarTramos(tramos, quitar) {
  let s = tramos.map((t) => [...t]);
  for (const [qa, qb] of quitar) {
    const n = [];
    for (const [a, b] of s) {
      if (qb <= a || qa >= b) { n.push([a, b]); continue; }
      if (qa > a) n.push([a, qa]);
      if (qb < b) n.push([qb, b]);
    }
    s = n;
  }
  return s;
}

// Una muestra → lo dormido y lo despierto que aporta.
//  Android (Health Connect): una muestra por sesión con las fases en `stages`; se cuenta la sesión
//  entera menos los ratos despierto. iPhone (Salud): una muestra por tramo, con `sleepState`.
function partes(m) {
  const a = ms(m?.startDate), b = ms(m?.endDate);
  if (a == null || b == null || b <= a) return null;
  if (despierto(m.sleepState)) return { dormido: [], despierto: String(m.sleepState).toLowerCase() === 'awake' ? [[a, b]] : [] };
  const fuera = (Array.isArray(m.stages) ? m.stages : [])
    .filter((e) => despierto(e?.stage)).map((e) => [ms(e.startDate), ms(e.endDate)]);
  return { dormido: [[a, b]], despierto: fuera };
}

// Minutos dormidos por noche: {'2027-01-02': 437, …}. Solo salen las noches con dato bueno.
export function minutosPorNoche(muestras, ahora, dias = DIAS_SUENO) {
  const fuentes = new Map();
  for (const m of Array.isArray(muestras) ? muestras : []) {
    const p = partes(m); if (!p) continue;
    const k = m.sourceId || m.sourceName || '?';
    const f = fuentes.get(k) || { dormido: [], despierto: [] };
    f.dormido.push(...p.dormido); f.despierto.push(...p.despierto);
    fuentes.set(k, f);
  }
  const limpias = [...fuentes.values()].map((f) => restarTramos(unirTramos(f.dormido), unirTramos(f.despierto)));
  const r = {};
  for (let i = 0; i < dias; i++) {
    const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - i, 12);
    const [ini, fin] = ventanaNoche(d);
    let mejor = 0;
    for (const t of limpias) {
      let s = 0;
      for (const [a, b] of t) s += Math.max(0, Math.min(b, fin) - Math.max(a, ini));
      const min = Math.round(s / 60000);
      if (min <= TOPE_MIN && min > mejor) mejor = min;
    }
    if (mejor >= MINIMO_MIN) r[claveNoche(d)] = mejor;
  }
  return r;
}

// ¿Marca la app la misión de hoy ella sola?
export const debeMarcar = ({ minutos, yaMarcado, marcadoSolo }) =>
  !yaMarcado && !marcadoSolo && Number.isFinite(minutos) && minutos >= META_MIN;

// Lo que se guarda para el informe de la semana: las últimas 14 noches, sin perder las ya guardadas.
// Devuelve null si no cambia nada (para no escribir por escribir).
export function fundirNoches(guardadas, nuevas, tope = 14) {
  const g = guardadas && typeof guardadas === 'object' ? guardadas : {};
  const j = { ...g, ...nuevas };
  const r = {};
  for (const k of Object.keys(j).filter((x) => /^\d{4}-\d\d-\d\d$/.test(x)).sort().slice(-tope)) r[k] = j[k];
  return JSON.stringify(r) === JSON.stringify(g) ? null : r;
}

export const horasMin = (min) => [Math.floor(min / 60), Math.round(min % 60)];

// Qué enseña la misión. 'oculto' = la app se comporta exactamente como antes.
//  En iPhone «concedido» solo quiere decir que ya se preguntó (Apple no dice si dijo que no): sin
//  datos no se acusa a nadie, se calla.
export function estadoSueno({ nativo, activo, disponible, permiso, minutos }) {
  if (!nativo || !activo || !disponible) return 'oculto';
  if (permiso === 'concedido') return Number.isFinite(minutos) ? 'vivo' : 'sin-datos';
  if (permiso === 'denegado') return 'denegado';
  return permiso === 'pendiente' ? 'pedir' : 'oculto';
}
