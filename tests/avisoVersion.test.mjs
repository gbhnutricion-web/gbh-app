// node --test tests/avisoVersion.test.mjs (sin Node en el PC de GBH: los mismos casos corren en Chrome sin cabeza
// con 07. App GBH/arnes_aviso_version.py, que además siembra mutantes). PEND-2026-387 · aviso de versión nueva.
// Cada caso lanza un Error si falla.
import test from 'node:test';
import { versionDelPaquete, esMasVieja, decidirAviso, comprobarAviso, ENLACE_IOS, ENLACE_ANDROID, RUTA_MINIMA } from '../src/avisoVersion.js';

const ok = (c, m) => { if (!c) throw new Error(m || 'no se cumple'); };
const igual = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${m || ''} ${x} ≠ ${y}`); };

const SW = 'const CACHE_VERSION = "gbh-v2026-10-15a";  // La app escribe el plan por CELDAS (PEND-2026-387)\nconst APP_SHELL = ["/"];';
const FILA = { ios: 'gbh-v2026-10-18b', android: 'gbh-v2026-10-18b', texto: null, enlace_ios: null, enlace_android: null };
const lector = (texto, fila) => {
  const n = { sw: 0, fila: 0 };
  return { n, leerSw: async () => { n.sw++; if (texto instanceof Error) throw texto; return texto; },
           leerFila: async () => { n.fila++; if (fila instanceof Error) throw fila; return fila; } };
};

export const CASOS = [
  { que: 'lee la CACHE_VERSION de la línea real de sw.js', prueba: async () => {
    igual(versionDelPaquete(SW), 'gbh-v2026-10-15a');
  } },
  { que: 'sw.js sin CACHE_VERSION o con una forma rara: sin versión', prueba: async () => {
    ok(versionDelPaquete('') === null); ok(versionDelPaquete(null) === null);
    ok(versionDelPaquete('const CACHE_VERSION = "v12";') === null);
  } },
  { que: 'más vieja: 10-15a < 10-18b; igual o más nueva, no', prueba: async () => {
    ok(esMasVieja('gbh-v2026-10-15a', 'gbh-v2026-10-18b'));
    ok(!esMasVieja('gbh-v2026-10-18b', 'gbh-v2026-10-18b'));
    ok(!esMasVieja('gbh-v2026-10-19a', 'gbh-v2026-10-18b'));
    ok(esMasVieja('gbh-v2026-10-18a', 'gbh-v2026-10-18b'), 'misma fecha, letra anterior');
    ok(esMasVieja('gbh-v2026-10-18', 'gbh-v2026-10-18a'), 'sin letra va antes que con letra');
  } },
  { que: 'sin mínima, o con una mínima mal escrita: nunca aviso', prueba: async () => {
    ok(!esMasVieja('gbh-v2026-10-15a', null)); ok(!esMasVieja('gbh-v2026-10-15a', 'zzz'));
    ok(!esMasVieja(null, 'gbh-v2026-10-18b'));
  } },
  { que: 'en la web no hay aviso aunque la mínima sea más nueva', prueba: async () => {
    ok(decidirAviso({ plataforma: 'web', actual: 'gbh-v2026-10-15a', fila: FILA }) === null);
    ok(decidirAviso({ plataforma: 'web', actual: 'gbh-v2026-10-15a', fila: { ...FILA, web: 'gbh-v2026-10-18b' } }) === null, 'ni con una columna «web» en la fila');
  } },
  { que: 'iOS con versión vieja: aviso con el enlace de TestFlight por defecto', prueba: async () => {
    igual(decidirAviso({ plataforma: 'ios', actual: 'gbh-v2026-10-15a', fila: FILA }),
          { plataforma: 'ios', actual: 'gbh-v2026-10-15a', minima: 'gbh-v2026-10-18b', enlace: ENLACE_IOS, texto: null });
  } },
  { que: 'Android con versión vieja: aviso con el enlace de Google Play', prueba: async () => {
    const a = decidirAviso({ plataforma: 'android', actual: 'gbh-v2026-10-15a', fila: FILA });
    ok(a && a.enlace === ENLACE_ANDROID && a.minima === 'gbh-v2026-10-18b');
  } },
  { que: 'la fila manda sobre el enlace y el texto por defecto', prueba: async () => {
    const a = decidirAviso({ plataforma: 'ios', actual: 'gbh-v2026-10-15a',
      fila: { ...FILA, enlace_ios: 'https://apps.apple.com/app/id6807161350', texto: '  Actualiza, por favor  ' } });
    ok(a.enlace === 'https://apps.apple.com/app/id6807161350' && a.texto === 'Actualiza, por favor');
  } },
  { que: 'cada plataforma mira su columna: iOS al día aunque Android pida más', prueba: async () => {
    ok(decidirAviso({ plataforma: 'ios', actual: 'gbh-v2026-10-18b', fila: { ...FILA, android: 'gbh-v2026-10-20a' } }) === null);
    ok(decidirAviso({ plataforma: 'android', actual: 'gbh-v2026-10-18b', fila: { ...FILA, android: 'gbh-v2026-10-20a' } }) !== null);
  } },
  { que: 'web: no lee ni el sw.js ni la fila', prueba: async () => {
    const l = lector(SW, [FILA]);
    ok(await comprobarAviso({ plataforma: 'web', ...l }) === null); igual(l.n, { sw: 0, fila: 0 });
  } },
  { que: 'iOS de punta a punta: lee el sw.js y la fila, y avisa', prueba: async () => {
    const l = lector(SW, [FILA]);
    const a = await comprobarAviso({ plataforma: 'ios', ...l });
    ok(a && a.actual === 'gbh-v2026-10-15a' && a.minima === 'gbh-v2026-10-18b'); igual(l.n, { sw: 1, fila: 1 });
  } },
  { que: 'si el sw.js no trae versión no se pregunta a la base', prueba: async () => {
    const l = lector('nada', [FILA]);
    ok(await comprobarAviso({ plataforma: 'ios', ...l }) === null); igual(l.n, { sw: 1, fila: 0 });
  } },
  { que: 'fallos de lectura (sw.js o base) o tabla vacía: sin aviso y sin lanzar', prueba: async () => {
    ok(await comprobarAviso({ plataforma: 'ios', ...lector(new Error('sin red'), [FILA]) }) === null);
    ok(await comprobarAviso({ plataforma: 'ios', ...lector(SW, new Error('404')) }) === null);
    ok(await comprobarAviso({ plataforma: 'ios', ...lector(SW, []) }) === null);
    ok(await comprobarAviso({ plataforma: 'ios', ...lector(SW, null) }) === null, 'sbReq da null si falla');
  } },
  { que: 'la ruta pide una sola fila y solo las columnas del aviso', prueba: async () => {
    ok(RUTA_MINIMA.startsWith('app_version_minima?select=ios,android,texto,enlace_ios,enlace_android') && RUTA_MINIMA.endsWith('&limit=1'));
  } },
];

for (const c of CASOS) test(`avisoVersion · ${c.que}`, c.prueba);
