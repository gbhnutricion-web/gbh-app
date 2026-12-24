// node --test tests/ajustePeso.test.mjs  (sin Node en el PC de GBH: se ejecuta en el banco del navegador)
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisoPeso, kcalCorregidas, lineaObjetivo, pesoEsperado, redondeoPar, textoDesvio, topeKcal } from '../src/ajustePeso.js';

const HOY = new Date('2026-12-21T10:00:00');            // lunes
const mas = (f, n) => { const [y, m, d] = f.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const perfil = { target_kcal: 2300, goal_weight: 76, sex: 'M', height_cm: 180, ciclo_retencion: null };
// 80 → 76 kg, −500 kcal/día = −0,4545 kg/semana, desde el lunes 23-nov (hace 4 semanas)
const calculo = { calculated_at: '2026-11-23T10:00:00', current_weight: 80, goal_weight: 76, tdee: 2800, target_kcal: 2300, sex: 'M' };
const linea = lineaObjetivo(calculo, perfil);
const pes = (desv, fechas = ['2026-12-14', '2026-12-17', '2026-12-20']) =>
  fechas.map((f) => ({ log_date: f, weight_kg: +(pesoEsperado(linea, f) + desv).toFixed(2) }));
const ej = (o = {}, hoy = HOY) => avisoPeso({ perfil, calculo, pesajes: pes(0), ajustes: [], ...o }, hoy);
const si = (dias, antes, despues, tipo = 'ajuste', respuesta = 'si') =>
  ({ creado_at: mas('2026-12-21', -dias) + 'T10:00:00', respuesta, tipo, kcal_base: 2300, kcal_antes: antes, kcal_despues: despues });

test('en su línea: no se pregunta', () => assert.equal(ej().motivo, 'bien'));
test('0,5 kg por encima: dentro del margen', () => assert.equal(ej({ pesajes: pes(0.5) }).preguntar, false));
test('1 kg por encima: se propone bajar con el tope del 10 %', () => {
  const r = ej({ pesajes: pes(1) });
  assert.deepEqual([r.preguntar, r.tipo, r.antes, r.despues], [true, 'ajuste', 2300, 2100]);
  assert.ok(Math.abs(r.desviacion - 1) < 0.02);
});
test('1 kg por debajo: se propone subir', () => {
  const r = ej({ pesajes: pes(-1) });
  assert.deepEqual([r.tipo, r.despues], ['ajuste', 2500]);
});
test('volumen: por debajo se sube y por encima se baja', () => {
  const c = { ...calculo, goal_weight: 84, tdee: 2800, target_kcal: 3100 }, p = { ...perfil, goal_weight: 84, target_kcal: 3100 };
  const l = lineaObjetivo(c, p);
  const ps = (d) => ['2026-12-14', '2026-12-20'].map((f) => ({ log_date: f, weight_kg: +(pesoEsperado(l, f) + d).toFixed(2) }));
  assert.equal(avisoPeso({ perfil: p, calculo: c, pesajes: ps(-1.2), ajustes: [] }, HOY).despues, 3400);
  assert.equal(avisoPeso({ perfil: p, calculo: c, pesajes: ps(1.2), ajustes: [] }, HOY).despues, 2800);
});
test('mantenimiento: la línea es plana', () => {
  const c = { ...calculo, goal_weight: null, target_kcal: 2800 }, p = { ...perfil, goal_weight: null, target_kcal: 2800 };
  const r = avisoPeso({ perfil: p, calculo: c, pesajes: [{ log_date: '2026-12-14', weight_kg: 82 }, { log_date: '2026-12-20', weight_kg: 82 }], ajustes: [] }, HOY);
  assert.deepEqual([r.esperado, r.desviacion, r.despues], [80, 2, 2550]);
});
test('la línea se queda en el objetivo al llegar', () => assert.equal(pesoEsperado(linea, '2027-12-01'), 76));

test('margen: 3 semanas desde el cálculo, con 2 días de holgura', () => {
  const c = (f) => ({ ...calculo, calculated_at: f + 'T10:00:00' });
  assert.equal(ej({ calculo: c('2026-12-03'), pesajes: pes(3) }).preguntar, false);
  assert.equal(ej({ calculo: c('2026-12-03'), pesajes: pes(3) }).motivo, 'margen');
  assert.equal(ej({ calculo: c('2026-12-02'), pesajes: pes(3) }).preguntar, true);
});
test('margen: tampoco se insiste tras un sí ni tras un no', () => {
  for (const d of [1, 7, 15, 18]) {
    assert.equal(ej({ perfil: { ...perfil, target_kcal: 2100 }, pesajes: pes(3), ajustes: [si(d, 2300, 2100)] }).motivo, 'margen');
    assert.equal(ej({ pesajes: pes(3), ajustes: [si(d, 2300, 2100, 'ajuste', 'no')] }).motivo, 'margen');
  }
  assert.equal(ej({ pesajes: pes(3), ajustes: [si(21, 2300, 2100, 'ajuste', 'no')] }).preguntar, true);
});
const conAjuste = (desv, kcal = 2100) => ej({ perfil: { ...perfil, target_kcal: kcal }, pesajes: pes(desv), ajustes: [si(21, 2300, kcal)] });
test('con el ajuste puesto y aún desviado: se mantiene sin preguntar', () => {
  assert.equal(conAjuste(1.5).motivo, 'en_marcha');
  assert.equal(conAjuste(0.6).motivo, 'en_marcha');    // entre medio umbral y el umbral
});
test('recuperado: se propone volver a la base', () => {
  for (const d of [0.2, 0, -0.5]) {
    const r = conAjuste(d);
    assert.deepEqual([r.preguntar, r.tipo, r.antes, r.despues], [true, 'vuelta', 2100, 2300]);
  }
});
test('se pasa al otro lado: se calcula desde la base, sin acumular', () => {
  const r = conAjuste(-1.5);
  assert.deepEqual([r.tipo, r.antes, r.despues], ['ajuste', 2100, 2500]);
});
test('si subía por ir por debajo, la vuelta es a menos kcal', () => {
  assert.deepEqual([conAjuste(-0.1, 2500).tipo, conAjuste(-0.1, 2500).despues], ['vuelta', 2300]);
  assert.equal(conAjuste(-0.6, 2500).motivo, 'en_marcha');
});
test('tras la vuelta se puede volver a ajustar', () => {
  const r = ej({ pesajes: pes(1), ajustes: [si(50, 2300, 2100), si(22, 2100, 2300, 'vuelta')] });
  assert.deepEqual([r.tipo, r.antes, r.despues], ['ajuste', 2300, 2100]);
});
test('recalcular el objetivo borra los ajustes anteriores', () => {
  const r = ej({ pesajes: pes(1), ajustes: [si(60, 2700, 2450)] });
  assert.deepEqual([r.antes, r.despues], [2300, 2100]);
});

test('datos que no cuadran: silencio', () => {
  assert.equal(ej({ perfil: { ...perfil, target_kcal: 2000 }, pesajes: pes(3) }).motivo, 'kcal_a_mano');
  assert.equal(ej({ perfil: { ...perfil, goal_weight: 74 }, pesajes: pes(3) }).motivo, 'objetivo');
  assert.equal(ej({ perfil: { ...perfil, goal_weight: null }, pesajes: pes(3) }).motivo, 'objetivo');
  assert.equal(ej({ calculo: null }).motivo, 'objetivo');
  assert.equal(ej({ calculo: { ...calculo, target_kcal: 3000 }, perfil: { ...perfil, target_kcal: 3000 } }).motivo, 'objetivo');
});
test('sin pesajes suficientes o recientes: silencio', () => {
  assert.equal(ej({ pesajes: [] }).motivo, 'sin_pesajes');
  assert.equal(ej({ pesajes: pes(3, ['2026-12-20']) }).motivo, 'sin_pesajes');
  assert.equal(ej({ pesajes: pes(3, ['2026-12-01', '2026-12-05']) }).motivo, 'sin_pesajes');
  assert.equal(ej({ pesajes: pes(3, ['2026-11-01', '2026-12-20']) }).motivo, 'sin_pesajes');   // el viejo es de antes del cálculo
});
test('con IMC bajo no se propone comer menos', () => {
  assert.equal(ej({ perfil: { ...perfil, height_cm: 215 }, pesajes: pes(2) }).motivo, 'imc');
  assert.equal(ej({ perfil: { ...perfil, height_cm: 215 }, pesajes: pes(-2) }).preguntar, true);
});
test('la retención del ciclo no cuenta como desvío', () => {
  const p = { ...perfil, sex: 'F', ciclo_retencion: { semana_ref: 1, fecha_ref: '2026-11-23', retencion_kg: 2 } };
  const l = lineaObjetivo(calculo, p);
  assert.equal(+(pesoEsperado(l, '2026-12-14') - pesoEsperado(linea, '2026-12-14')).toFixed(6), 2);
  assert.equal(+(pesoEsperado(l, '2026-12-21') - pesoEsperado(linea, '2026-12-21')).toFixed(6), 0);
  assert.equal(avisoPeso({ perfil: p, calculo, pesajes: pes(2), ajustes: [] }, HOY).motivo, 'bien');
});
test('suelos de seguridad', () => {
  assert.equal(kcalCorregidas(82, 80, 1650, 'M'), 1600);
  assert.equal(kcalCorregidas(82, 80, 1600, 'M'), null);
  assert.equal(kcalCorregidas(82, 80, 1450, 'F'), 1400);
  assert.equal(kcalCorregidas(58, 60, 1200, 'F'), 1400);
});
test('tope y redondeo', () => {
  assert.deepEqual([1500, 1850, 2250, 2800, 3200, 3700].map(topeKcal), [150, 150, 200, 250, 300, 350]);
  assert.deepEqual([0.5, 1.5, 2.5, -0.5, -1.5, -2.5].map(redondeoPar).map((x) => x + 0), [0, 2, 2, 0, -2, -2]);
});
test('el texto del desvío', () => {
  assert.deepEqual([textoDesvio(0.83), textoDesvio(-0.97), textoDesvio(1.24), textoDesvio(1.24, 'en'), textoDesvio(2)], ['800 g', '1 kg', '1,2 kg', '1.2 kg', '2 kg']);
});
