// node --test tests/almacenRecetario.test.mjs — recuento por categoría, caducidad del recetario guardado
// y espera al menú cuando el servidor va con cola (27-dic-2026).
import test from 'node:test';
import { recuentoPorCategoria, vigente, RECETARIO_TTL } from '../src/almacenRecetario.js';
import { seguirEsperando } from '../src/esperaPlan.js';

const igual = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${m || ''} ${x} ≠ ${y}`); };
const CATS = [{ id: 'carne', match: (r) => r.tipo === 'Carne' }, { id: 'des', match: (r) => r.categoria === 'D' }];

export const CASOS = [
  { que: 'los grupos sumados dan lo mismo que las filas sueltas', prueba: () => {
    const filas = [...Array(5).fill({ tipo: 'Carne', categoria: 'P' }), ...Array(3).fill({ tipo: 'Vegana', categoria: 'D' }), { tipo: 'Carne', categoria: 'D' }];
    const grupos = [{ tipo: 'Carne', categoria: 'P', n: 5 }, { tipo: 'Vegana', categoria: 'D', n: 3 }, { tipo: 'Carne', categoria: 'D', n: 1 }];
    igual(recuentoPorCategoria(grupos, CATS), { total: 9, byId: { carne: 6, des: 4 } });
    igual(recuentoPorCategoria(filas, CATS), recuentoPorCategoria(grupos, CATS));
  } },
  { que: 'lo guardado vale 24 h; caducado, del futuro o vacío, no', prueba: () => {
    const g = { ts: 1000, filas: [1] };
    igual([vigente(g, 1000), vigente(g, 999 + RECETARIO_TTL), vigente(g, 1000 + RECETARIO_TTL), vigente(g, 500), vigente({ ts: 1000, filas: [] }, 1001), vigente(null, 1)],
      [true, true, false, false, false, false]);
  } },
  { que: 'agotado el tiempo, sigue mirando hasta que aparece el menú', prueba: async () => {
    let n = 0, d = 0;
    const r = await seguirEsperando({ agotado: true, dormir: async () => { d++; }, mirar: async () => { n++; if (n === 1) throw new Error('red'); return n === 3 ? ['plan'] : null; } });
    igual([r, n, d], [['plan'], 3, 3]);
  } },
  { que: 'si nunca aparece, termina con null', prueba: async () => {
    let n = 0;
    igual([await seguirEsperando({ agotado: true, dormir: async () => {}, mirar: async () => { n++; return null; } }), n], [null, 8]);
  } },
  { que: 'sin haber agotado el tiempo (sin red, error) no espera', prueba: async () => {
    let n = 0;
    igual([await seguirEsperando({ agotado: false, dormir: async () => { n++; }, mirar: async () => { n++; return 1; } }), n], [null, 0]);
  } },
];
for (const c of CASOS) test(c.que, c.prueba);
