// node --test tests/textoLibre.test.mjs (anexo 10 de MAESTRO-2026-1685). Con el diccionario REAL de la app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pareceFrase, leerFrase } from '../src/textoLibre.js';
import { _NUTRI_ING } from '../src/nutriIng.js';
import { sumaItems } from '../src/kcalDia.js';

const lee = (t) => leerFrase(t, _NUTRI_ING);
const resumen = (r) => r.items.map((x) => `${x.q}×${x.u}:${x.n}`);

test('frase o búsqueda: una cantidad delante o varios alimentos', () => {
  assert.equal(pareceFrase('huevo'), false);
  assert.equal(pareceFrase('café con leche'), false);          // «con» no separa: es una búsqueda
  assert.equal(pareceFrase('pechuga'), false);
  assert.equal(pareceFrase('2 huevos'), true);
  assert.equal(pareceFrase('una tostada'), true);
  assert.equal(pareceFrase('yogur y avena'), true);
  assert.equal(pareceFrase('leche, pan'), true);
  assert.equal(lee('huevo'), null);
});

test('«2 huevos y una tostada»: medidas del propio alimento', () => {
  const r = lee('2 huevos y una tostada');
  assert.deepEqual(resumen(r), ['2×huevo:Huevos', '1×tostada:Pan/tostadas']);
  assert.deepEqual(r.noEntendido, []);
  assert.equal(Math.round(sumaItems(r.items).kcal), Math.round(144.9 * 1.1 + 238.8 * 0.3));
});

test('medida casera escrita, gramos y alimentos con «con» dentro', () => {
  assert.deepEqual(resumen(lee('2 rebanadas de pan')), ['2×rebanada:Pan/tostadas']);
  assert.deepEqual(resumen(lee('un vaso de leche')), ['1×vaso:Leche']);
  assert.deepEqual(resumen(lee('100 g de arroz')), ['100×g:Arroz']);
  assert.deepEqual(resumen(lee('un café con leche')), ['1×taza:Café con leche (sin azúcar)']);
  assert.deepEqual(resumen(lee('media manzana')), ['0.5×manzana:Manzana']);
  assert.deepEqual(resumen(lee('una cucharada de aceite')), ['1×cucharada:Aceite de oliva']);
});

test('los siete alimentos corrientes que faltaban (anexo 13 de MAESTRO-2026-1685)', () => {
  assert.deepEqual(resumen(lee('un vaso de kéfir')), ['1×vaso:Kéfir']);
  assert.deepEqual(resumen(lee('un vaso de gazpacho')), ['1×vaso:Gazpacho']);
  assert.deepEqual(resumen(lee('2 cucharadas de hummus')), ['2×cucharada:Hummus (estimado)']);
  assert.deepEqual(resumen(lee('una cucharada de nocilla')), ['1×cucharada:Crema de cacao y avellanas']);
  assert.deepEqual(resumen(lee('una taza de té')), ['1×taza:Té / infusión']);
});

test('lo que no entiende se devuelve aparte, sin inventar', () => {
  const r = lee('2 huevos y un trozo de unicornio');
  assert.deepEqual(resumen(r), ['2×huevo:Huevos']);
  assert.deepEqual(r.noEntendido, ['un trozo de unicornio']);
});

test('los ítems llevan sus números dentro, como los de la búsqueda', () => {
  const [x] = lee('3 huevos').items;
  assert.equal(x.t, 'ing');
  assert.equal(x.ug, 55);
  assert.equal(x.k, _NUTRI_ING.Huevos.k);
});
