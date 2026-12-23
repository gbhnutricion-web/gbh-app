import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarCodigo, cuentasGimnasio, guardarPendiente, leerPendiente, textoMotivo, canjeCerrado } from '../src/gimnasios.js';
import { precioEstandar, CAMBIO_PRECIO } from '../src/precioEstandar.js';

export const CASOS = [
  ['código: minúsculas y espacios', () => normalizarCodigo(' gym-ab12 cd34 '), 'GYM-AB12CD34'],
  ['código: sin guion', () => normalizarCodigo('GYMAB12CD34'), 'GYM-AB12CD34'],
  ['código: el de invitación de un amigo no vale', () => normalizarCodigo('GBH-AB12C'), null],
  ['código: corto', () => normalizarCodigo('GYM-AB1'), null],
  ['código: vacío', () => normalizarCodigo(null), null],
  ['cuentas: 20 plazas', () => cuentasGimnasio(20), { plazas: 20, paga: 100, queda: 65 }],
  ['cuentas: 50 plazas', () => cuentasGimnasio(50), { plazas: 50, paga: 250, queda: 163 }],
  ['cuentas: por debajo del mínimo', () => cuentasGimnasio(3).plazas, 10],
  ['pendiente: recién guardado', () => leerPendiente(guardarPendiente('GYM-AB12CD34', 30, 1000), 2000), { codigo: 'GYM-AB12CD34', dias: 30 }],
  ['pendiente: a las 48 h se olvida', () => leerPendiente(guardarPendiente('GYM-AB12CD34', 30, 0), 48 * 3600 * 1000), null],
  ['pendiente: basura', () => leerPendiente('GYM-AB12CD34', 10), null],
  ['sin red no es un código malo', () => /No hemos podido/.test(textoMotivo(null)) && !canjeCerrado(null), true],
  ['agotado se cierra', () => canjeCerrado({ ok: false, motivo: 'agotado' }), true],
];
const NUEVO = { desde: '2027-01-11T00:00:00+01:00', enlaceMes: 'https://m', enlaceAnual: 'https://a' };
CASOS.push(
  ['precio: sale apagado (7 € para todos)', () => precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO).es, '7 €'],
  ['precio: alta nueva', () => precioEstandar({ created_at: '2027-01-11T10:00:00Z' }, NUEVO).es, '9,99 €'],
  ['precio: alta nueva paga por el enlace nuevo', () => precioEstandar({ created_at: '2027-01-11T10:00:00Z' }, NUEVO).enlace, 'https://m'],
  ['precio: cuenta anterior sigue en 7 €', () => precioEstandar({ created_at: '2027-01-10T22:59:00Z' }, NUEVO).es, '7 €'],
  ['precio: sin fecha de alta, 7 €', () => precioEstandar({}, NUEVO).es, '7 €'],
  ['precio: falta un enlace, apagado', () => precioEstandar({ created_at: '2027-02-01' }, { ...NUEVO, enlaceAnual: null }).es, '7 €'],
);
for (const [que, f, esperado] of CASOS) test(`gimnasios · ${que}`, () => assert.deepEqual(f(), esperado));
