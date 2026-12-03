// node --test tests/recetarioFiltros.test.mjs  (sin Node en el PC de GBH: los mismos casos se ejecutaron en
// Chrome importando src/recetarioFiltros.js, anexo 5 de MAESTRO-2026-1685)
import test from 'node:test';
import assert from 'node:assert/strict';
import { tramosDe, rangoTramo, contarTramos, cribar, repartoMacros, ORDENES, ORDEN_DEFECTO,
  TOMAS, filtrarToma, contarTomas } from '../src/recetarioFiltros.js';

const R = [
  { id_receta: 'REC3', calorias: 300, proteinas_g: 30, hidratos_g: 10, grasas_g: 10 },  // mucha proteína
  { id_receta: 'REC1', calorias: 450, proteinas_g: 10, hidratos_g: 80, grasas_g: 5 },   // muchos hidratos
  { id_receta: 'REC2', calorias: 450, proteinas_g: 20, hidratos_g: 20, grasas_g: 30 },  // mucha grasa
  { id_receta: 'REC4', calorias: 800, proteinas_g: 40, hidratos_g: 90, grasas_g: 30 },
  { id_receta: 'REC5', calorias: '350', proteinas_g: '0', hidratos_g: null, grasas_g: undefined }, // sin macros
];
const ids = (l) => l.map((r) => r.id_receta);

test('tramos: los ligeros para desayuno y postre, los de plato para el resto', () => {
  assert.equal(tramosDe('desayuno')[0].max, 200);
  assert.equal(tramosDe('postre')[3].min, 500);
  assert.equal(tramosDe('carne')[0].max, 350);
  assert.equal(rangoTramo(tramosDe('carne')[0]), '≤ 350');
  assert.equal(rangoTramo(tramosDe('carne')[1]), '350–500');
  assert.equal(rangoTramo(tramosDe('carne')[3]), '+700');
});

test('contarTramos: cada receta en UN tramo; el corte es [min, max)', () => {
  assert.deepEqual(contarTramos(R, tramosDe('carne')), { t1: 1, t2: 3, t3: 0, t4: 1 });
});

test('reparto de macros: suma 100 y una receta sin macros da ceros', () => {
  const m = repartoMacros(R[0]);
  assert.ok(Math.abs(m.p + m.h + m.g - 100) < 1e-9);
  assert.deepEqual(repartoMacros(R[4]), { p: 0, h: 0, g: 0 });
});

test('cribar: tramo y orden, con desempate por kcal y luego id', () => {
  const T = tramosDe('carne');
  assert.deepEqual(ids(cribar(R, T, null, 'kcal_asc')), ['REC3', 'REC5', 'REC1', 'REC2', 'REC4']);
  assert.deepEqual(ids(cribar(R, T, null, 'kcal_desc')), ['REC4', 'REC1', 'REC2', 'REC5', 'REC3']);
  assert.deepEqual(ids(cribar(R, T, 't2', 'prot')), ['REC2', 'REC1', 'REC5']);
  assert.equal(ids(cribar(R, T, null, 'prot'))[0], 'REC3');
  assert.equal(ids(cribar(R, T, null, 'hc_alto'))[0], 'REC1');
  assert.equal(ids(cribar(R, T, null, 'grasa_baja'))[0], 'REC5');
  assert.equal(ids(cribar(R, T, null, 'hc_bajo'))[0], 'REC5');
  assert.deepEqual(ids(cribar(R, T, 't3', 'prot')), []);
  assert.deepEqual(ids(cribar(R, T, null, 'no-existe')), ids(cribar(R, T, null, ORDEN_DEFECTO)));
  assert.equal(R[0].id_receta, 'REC3');   // no reordena la lista de entrada
});

test('búsqueda: filtro por comida; las guarniciones van con comida y cena', () => {
  const B = [
    { id_receta: 'A', categoria: 'Desayuno/Almuerzo/Merienda' },
    { id_receta: 'B', categoria: 'Comida/Cena' },
    { id_receta: 'C', categoria: 'Guarnición' },
    { id_receta: 'D', categoria: 'Post-entreno' },
  ];
  assert.deepEqual(ids(filtrarToma(B, 'desayuno')), ['A']);
  assert.deepEqual(ids(filtrarToma(B, 'comida')), ['B', 'C']);
  assert.deepEqual(ids(filtrarToma(B, null)), ['A', 'B', 'C', 'D']);
  assert.deepEqual(contarTomas(B), { desayuno: 1, comida: 2 });
  for (const t of TOMAS) assert.ok(t.es && t.en && t.icon, t.id);
});

test('cada orden tiene textos en los dos idiomas', () => {
  for (const o of ORDENES) assert.ok(o.es && o.en && o.pistaEs && o.pistaEn && o.icon, o.id);
});
