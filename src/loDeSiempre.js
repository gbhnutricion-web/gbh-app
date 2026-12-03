// ─── «Lo de siempre» en «¿Qué comiste?»: lo de ayer y lo que más se repite ─────────
// Anexo 10 de MAESTRO-2026-1685 (idea de MyFitnessPal, Yazio y FatSecret, por orden de Alejandro).
// De los registros de las últimas semanas (daily_logs.meals_real), las combinaciones de alimentos que el
// paciente ya apuntó EN ESA MISMA TOMA: primero la de ayer, luego las más repetidas. Un toque las añade.
// Lógica pura. Tests: tests/loDeSiempre.test.mjs.

const DIA = 86400000;
const aDia = (k) => Math.floor(Date.parse(String(k).slice(0, 10) + 'T00:00:00Z') / DIA);
const firma = (items) => items.map((x) => `${x.t}|${x.n}|${x.u || ''}|${x.q}|${x.kcal ?? ''}`).sort().join('§');
const valida = (x) => x && typeof x === 'object' && x.n && (x.t === 'rec' || x.t === 'ing' || x.t === 'libre');

// filas: [{log_date, meals_real}] (pueden venir repetidas: manda la primera de cada fecha) ·
// toma: 'Desayuno'… · diaKey: el día que se está apuntando (AAAA-MM-DD).
// → [{items, fecha, ayer:boolean, veces}] (como mucho `max`), sin el propio día ni días futuros.
export function loDeSiempre(filas, toma, diaKey, { max = 4, dias = 28 } = {}) {
  const hoy = aDia(diaKey);
  if (!Number.isFinite(hoy) || !toma) return [];
  const vistas = new Set();
  const grupos = new Map();
  for (const f of filas || []) {
    if (!f || !f.log_date || vistas.has(f.log_date)) continue;
    vistas.add(f.log_date);
    const d = aDia(f.log_date);
    if (!(d < hoy && d >= hoy - dias)) continue;
    const det = f.meals_real && f.meals_real[toma];
    if (!det || typeof det !== 'object') continue;
    for (const lista of [det.items, det.extras]) {
      if (!Array.isArray(lista) || !lista.length || !lista.every(valida)) continue;
      const k = firma(lista);
      const g = grupos.get(k) || { items: lista, fecha: f.log_date, d, veces: 0 };
      g.veces += 1;
      if (d > g.d) { g.d = d; g.fecha = f.log_date; g.items = lista; }
      grupos.set(k, g);
    }
  }
  return [...grupos.values()]
    .map((g) => ({ items: g.items.map((x) => ({ ...x })), fecha: g.fecha, ayer: g.d === hoy - 1, veces: g.veces, d: g.d }))
    .sort((a, b) => (b.ayer - a.ayer) || (b.veces - a.veces) || (b.d - a.d))
    .slice(0, max)
    .map(({ d, ...r }) => r);
}
