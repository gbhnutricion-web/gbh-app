// Las cuentas del sueño (2-ene-2027). Fechas fijas en hora local.
import test from 'node:test';
import {
  minutosPorNoche, ventanaNoche, inicioLectura, unirTramos, restarTramos, debeMarcar, fundirNoches,
  estadoSueno, horasMin, claveNoche, META_MIN,
} from '../src/motorSueno.js';

const ok = (c, m) => { if (!c) throw new Error(m || 'no se cumple'); };
const igual = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${m || ''} ${x} ≠ ${y}`); };
const F = (d, h = 0, m = 0) => new Date(2027, 0, d, h, m);
const iso = (d) => d.toISOString();
const AHORA = F(12, 9);
const M = (a, b, extra = {}) => ({ dataType: 'sleep', unit: 'minute', value: (b - a) / 60000, startDate: iso(a), endDate: iso(b), sourceId: 'x', ...extra });
const fase = (a, b, stage) => ({ startDate: iso(a), endDate: iso(b), stage, durationMinutes: (b - a) / 60000 });

test('Android: la sesión entera cuando no trae fases', () => {
  igual(minutosPorNoche([M(F(11, 23), F(12, 7), { hasStageData: false })], AHORA), { '2027-01-12': 480 });
});
test('Android: se quitan los ratos despierto de dentro de la sesión', () => {
  const s = M(F(11, 23), F(12, 7), { hasStageData: true, stages: [fase(F(11, 23), F(12, 3), 'light'), fase(F(12, 3), F(12, 3, 40), 'awake'), fase(F(12, 3, 40), F(12, 7), 'deep')] });
  igual(minutosPorNoche([s], AHORA), { '2027-01-12': 440 });
});
test('iPhone: suma las fases y no cuenta la cama ni los desvelos', () => {
  const v = [M(F(11, 22, 30), F(12, 7, 30), { sleepState: 'inBed' }), M(F(11, 23), F(12, 2), { sleepState: 'light' }),
    M(F(12, 2), F(12, 2, 20), { sleepState: 'awake' }), M(F(12, 2, 20), F(12, 5), { sleepState: 'deep' }), M(F(12, 5), F(12, 7), { sleepState: 'rem' })];
  igual(minutosPorNoche(v, AHORA), { '2027-01-12': 180 + 160 + 120 });
});
test('solo cama: no hay dato de sueño', () => {
  igual(minutosPorNoche([M(F(11, 23), F(12, 7), { sleepState: 'inBed' })], AHORA), {});
});
test('dos fuentes con la misma noche no se suman: manda la que más durmió', () => {
  const v = [M(F(11, 23), F(12, 6, 30), { sourceId: 'reloj' }), M(F(11, 23, 30), F(12, 7, 30), { sourceId: 'movil' })];
  igual(minutosPorNoche(v, AHORA), { '2027-01-12': 480 });
});
test('la misma fuente repetida o solapada cuenta una vez', () => {
  const v = [M(F(11, 23), F(12, 5)), M(F(11, 23), F(12, 5)), M(F(12, 4), F(12, 7))];
  igual(minutosPorNoche(v, AHORA), { '2027-01-12': 480 });
});
test('turno de noche: lo dormido por la mañana es del mismo día', () => {
  igual(minutosPorNoche([M(F(12, 8), F(12, 15, 30))], F(12, 17)), { '2027-01-12': 450 });
});
test('cada noche en su día, y los datos de antes de la ventana no entran', () => {
  const v = [M(F(2, 23), F(3, 7)), M(F(9, 23), F(10, 6)), M(F(10, 23), F(11, 7)), M(F(11, 23), F(12, 7))];
  igual(minutosPorNoche(v, AHORA), { '2027-01-12': 480, '2027-01-11': 480, '2027-01-10': 420 });
});
test('noche del cambio de hora: se cuenta lo dormido de verdad', () => {
  const a = new Date(2027, 2, 27, 23), b = new Date(2027, 2, 28, 7);
  igual(minutosPorNoche([M(a, b)], new Date(2027, 2, 28, 9)), { '2027-03-28': Math.round((b - a) / 60000) });
});
test('basura: fechas rotas, al revés, sin muestras o de más de 16 horas', () => {
  igual(minutosPorNoche(null, AHORA), {});
  igual(minutosPorNoche([{}, { startDate: 'x', endDate: 'y' }, M(F(12, 7), F(12, 6))], AHORA), {});
  igual(minutosPorNoche([M(F(11, 18), F(12, 12))], F(12, 13)), {});
  igual(minutosPorNoche([M(F(12, 8), F(12, 8, 20))], AHORA), {}, 'una cabezada no es una noche');
});
test('ventana y lectura', () => {
  const [a, b] = ventanaNoche(F(12, 9)); igual([a, b], [F(11, 18).getTime(), F(12, 18).getTime()]);
  ok(inicioLectura(AHORA).getTime() <= ventanaNoche(F(5, 12))[0], 'llega a la noche de hace siete días');
  igual(claveNoche(F(3, 1)), '2027-01-03');
});
test('unir y restar tramos', () => {
  igual(unirTramos([[5, 9], [1, 3], [2, 6], [9, 10]]), [[1, 10]]);
  igual(restarTramos([[0, 10]], [[2, 3], [9, 12]]), [[0, 2], [3, 9]]);
});
test('marca a las 7 horas, una vez, y nunca desmarca', () => {
  ok(debeMarcar({ minutos: META_MIN, yaMarcado: false, marcadoSolo: false }));
  ok(!debeMarcar({ minutos: 419, yaMarcado: false, marcadoSolo: false }));
  ok(!debeMarcar({ minutos: 500, yaMarcado: true, marcadoSolo: false }));
  ok(!debeMarcar({ minutos: 500, yaMarcado: false, marcadoSolo: true }));
  ok(!debeMarcar({ minutos: undefined, yaMarcado: false, marcadoSolo: false }));
});
test('lo guardado para el informe: catorce noches, sin escribir si no cambia', () => {
  igual(fundirNoches({ '2027-01-11': 400 }, { '2027-01-12': 450 }), { '2027-01-11': 400, '2027-01-12': 450 });
  igual(fundirNoches({ '2027-01-12': 450 }, { '2027-01-12': 450 }), null);
  igual(fundirNoches(null, {}), null);
  const m = {}; for (let i = 1; i <= 20; i++) m[claveNoche(F(i))] = 400 + i;
  const r = fundirNoches({}, m); igual(Object.keys(r).length, 14); ok(!r['2027-01-06'] && r['2027-01-20'] === 420);
});
test('qué enseña la misión', () => {
  const b = { nativo: true, activo: true, disponible: true, permiso: 'concedido', minutos: 430 };
  igual(estadoSueno(b), 'vivo'); igual(estadoSueno({ ...b, minutos: undefined }), 'sin-datos');
  igual(estadoSueno({ ...b, permiso: 'pendiente' }), 'pedir'); igual(estadoSueno({ ...b, permiso: 'denegado' }), 'denegado');
  for (const k of ['nativo', 'activo', 'disponible']) igual(estadoSueno({ ...b, [k]: false }), 'oculto');
  igual(horasMin(437), [7, 17]);
});
