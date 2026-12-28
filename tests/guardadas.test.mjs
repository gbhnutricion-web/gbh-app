// node --test tests/guardadas.test.mjs (sin Node en el PC de GBH: los mismos casos corren en Chrome sin cabeza
// con 07. App GBH/arnes_guardadas.py, que además siembra mutantes). PEND-2026-393 (1) · MAESTRO-2026-942.
// Cada caso lanza un Error si falla.
import test from 'node:test';
import { refiereA, ratioDifflib, normNombre, UMBRAL_RENOMBRADA } from '../src/guardadas.js';

const ok = (c, m) => { if (!c) throw new Error(m || 'no se cumple'); };
const cerca = (a, b, m) => { if (Math.abs(a - b) > 1e-12) throw new Error(`${m || ''} ${a} ≠ ${b}`); };

// difflib.SequenceMatcher(None, a, b).ratio() de Python 3.14, calculado el 18-oct sobre los nombres ya normalizados.
const PARIDAD = [
  ['', '', 1.0], ['a', '', 0.0], ['', 'b', 0.0], ['abc', 'abc', 1.0],
  ['sopa de calabaza y calabacin', 'espaguetis con tomate y huevo duro', 0.3225806451612903],
  ['pollo al curry con arroz', 'pollo al curry con arroz basmati', 0.8571428571428571],
  ['tortilla de queso', 'tortilla francesa con queso', 0.7272727272727273],
  ['arroz con pollo expres', 'arroz con pollo expres', 1.0],
  ['crema de calabacin', 'crema de calabaza', 0.8571428571428571],
  ['lentejas estofadas con verduras', 'lentejas con verduras', 0.8076923076923077],
  ['huevos rotos con patata y jamon', 'huevos revueltos con jamon', 0.7368421052631579],
  ['ensalada de pasta con atun', 'ensalada de pasta con pavo', 0.8846153846153846],
  ['aaaaabbbbb', 'ababababab', 0.6], ['abcabcabc', 'cbacbacba', 0.4444444444444444],
  ['x'.repeat(250) + 'y', 'x'.repeat(240) + 'yz', 0.9776876267748479],            // autojunk: «x» es popular en b
  [('la receta '.repeat(25)).trim(), ('una receta '.repeat(22)).trim(), 0.0],     // autojunk lo deja sin nada
  ['a' + 'x'.repeat(300) + 'y', 'b' + 'x'.repeat(300) + 'y', 0.9966887417218543], // el bloque crece HACIA ATRÁS sobre lo popular
];

export const CASOS = [
  { que: 'REC709 de Juan Gil: mismo ID, la receta hoy es otra (sopa) → NO es esta', prueba: async () => {
    ok(!refiereA({ recipe_id: 'REC709', nombre: 'Espaguetis con tomate y huevo duro' },
                 { id_receta: 'REC709', nombre: 'Sopa de calabaza y calabacín' }));
  } },
  { que: 'mismo ID y mismo nombre (mayúsculas, tildes y espacios dan igual) → sí', prueba: async () => {
    ok(refiereA({ recipe_id: 'REC100', nombre: '  Pollo  al CURRY con arróz ' }, { id_receta: 'REC100', nombre: 'Pollo al curry con arroz' }));
  } },
  { que: 'mismo ID y la fila no guardó nombre → sí (como el servidor)', prueba: async () => {
    ok(refiereA({ recipe_id: 'REC100', nombre: '' }, { id_receta: 'REC100', nombre: 'Lo que sea' }));
    ok(refiereA({ recipe_id: 'REC100' }, { id_receta: 'REC100', nombre: 'Lo que sea' }));
  } },
  { que: "id 'plan_<slug>' (guardada desde un plan) y mismo nombre → sí", prueba: async () => {
    ok(refiereA({ recipe_id: 'plan_tortilla_de_queso', nombre: 'Tortilla de queso' }, { id_receta: 'REC321', nombre: 'Tortilla de Queso' }));
  } },
  { que: 'otro ID y otro nombre → no', prueba: async () => {
    ok(!refiereA({ recipe_id: 'REC1', nombre: 'Lentejas' }, { id_receta: 'REC2', nombre: 'Garbanzos' }));
  } },
  { que: 'mismo ID, renombrada parecida (ratio ≥ 0,8) → sí', prueba: async () => {
    ok(refiereA({ recipe_id: 'REC50', nombre: 'Pollo al curry con arroz' }, { id_receta: 'REC50', nombre: 'Pollo al curry con arroz basmati' }));
  } },
  { que: 'mismo ID, nombres poco parecidos (ratio < 0,8) → no', prueba: async () => {
    ok(!refiereA({ recipe_id: 'REC50', nombre: 'Tortilla de queso' }, { id_receta: 'REC50', nombre: 'Tortilla francesa con queso' }));
  } },
  { que: 'otro ID, nombre parecido pero no igual → no (el parecido solo rescata un mismo ID)', prueba: async () => {
    ok(!refiereA({ recipe_id: 'REC51', nombre: 'Pollo al curry con arroz' }, { id_receta: 'REC50', nombre: 'Pollo al curry con arroz basmati' }));
  } },
  { que: 'ID numérico frente a texto: se comparan como texto', prueba: async () => {
    ok(refiereA({ recipe_id: 709, nombre: 'Sopa' }, { id_receta: '709', nombre: 'Sopa' }));
  } },
  { que: 'sin fila o sin receta → no', prueba: async () => {
    ok(!refiereA(null, { id_receta: 'REC1', nombre: 'x' })); ok(!refiereA({ recipe_id: 'REC1', nombre: 'x' }, null));
  } },
  { que: 'normNombre: igual que normNombreG de App.jsx', prueba: async () => {
    ok(normNombre('  Árroz   con  Pollo ') === 'arroz con pollo'); ok(normNombre(null) === '');
  } },
  { que: 'el umbral es el del servidor (0,8)', prueba: async () => { ok(UMBRAL_RENOMBRADA === 0.8); } },
  { que: 'ratioDifflib = difflib de Python en 17 pares (incluidos los tres de autojunk)', prueba: async () => {
    for (const [a, b, r] of PARIDAD) cerca(ratioDifflib(a, b), r, `«${a.slice(0, 20)}» / «${b.slice(0, 20)}»`);
  } },
];

for (const c of CASOS) test(`guardadas · ${c.que}`, c.prueba);
