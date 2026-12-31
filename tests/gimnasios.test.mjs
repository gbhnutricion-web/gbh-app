import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarCodigo, cuentasGimnasio, guardarPendiente, leerPendiente, textoMotivo, canjeCerrado, cuentasPanel, correoAmpliar, enlaceSocios, textoBienvenida, textoMotivoSocio, filasRankingGimnasio, textoInvitarGimnasio } from '../src/gimnasios.js';
import { precioEstandar, CAMBIO_PRECIO, LIBRAS, PESOS, enLibras, monedaLocal, yaPaga } from '../src/precioEstandar.js';

export const CASOS = [
  ['código: minúsculas y espacios', () => normalizarCodigo(' gym-ab12 cd34 '), 'GYM-AB12CD34'],
  ['código: sin guion', () => normalizarCodigo('GYMAB12CD34'), 'GYM-AB12CD34'],
  ['código: el de invitación de un amigo no vale', () => normalizarCodigo('GBH-AB12C'), null],
  ['código: corto', () => normalizarCodigo('GYM-AB1'), null],
  ['código: vacío', () => normalizarCodigo(null), null],
  ['cuentas: 20 plazas', () => cuentasGimnasio(20), { plazas: 20, paga: 100, queda: 65 }],
  ['cuentas: 50 plazas', () => cuentasGimnasio(50), { plazas: 50, paga: 250, queda: 163 }],
  ['cuentas: por debajo del mínimo', () => cuentasGimnasio(3).plazas, 10],
  ['pendiente: recién guardado', () => leerPendiente(guardarPendiente('GYM-AB12CD34', 1000), 2000), { codigo: 'GYM-AB12CD34', avisado: null }],
  ['pendiente: a las 48 h se olvida', () => leerPendiente(guardarPendiente('GYM-AB12CD34', 0), 48 * 3600 * 1000), null],
  ['pendiente: basura', () => leerPendiente('GYM-AB12CD34', 10), null],
  ['sin red no es un código malo', () => /No hemos podido/.test(textoMotivo(null)) && !canjeCerrado(null), true],
  ['agotado se cierra', () => canjeCerrado({ ok: false, motivo: 'agotado' }), true],
];
CASOS.push(
  ['libras: apagadas, Londres no las ve', () => enLibras({ ...LIBRAS, activo: false }, 'Europe/London'), false],
  ['libras: encendidas, Londres sí', () => enLibras({ ...LIBRAS, activo: true }, 'Europe/London'), true],
  ['libras: encendidas, Dublín y Madrid no', () => ['Europe/Dublin', 'Europe/Madrid', ''].some((h) => enLibras({ ...LIBRAS, activo: true }, h)), false],
  ['libras: alta nueva', () => precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO, 'GBP').en, '£8.99'],
  ['libras: año', () => precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO, 'GBP').anual.en, '£71.99'],
  ['libras: mismo enlace de pago', () => precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO, 'GBP').enlace, CAMBIO_PRECIO.enlaceMes],
  ['libras: la cuenta anterior sigue en 7 €', () => precioEstandar({ created_at: '2026-12-23T10:00:00Z' }, CAMBIO_PRECIO, 'GBP').en, '€7'],
  ['libras: panel del gimnasio', () => cuentasPanel({ altas: 8, de_pago: 3, objetivo: 20, comision: 2 }, 'GBP').ingresos, '£6'],
  ['pesos: mes y año', () => [precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO, 'MXN').es, precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO, 'MXN').anual.es], ['$149 MXN', '$1,199 MXN']],
  ['pesos: mismos enlaces de pago', () => [precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO, 'MXN').enlace, precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO, 'MXN').anual.enlace], [CAMBIO_PRECIO.enlaceMes, CAMBIO_PRECIO.enlaceAnual]],
  ['pesos: apagados, euros', () => precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO, 'MXN', { ...PESOS, activo: false }).es, '9,99 €'],
  ['pesos: la cuenta anterior sigue en 7 €', () => precioEstandar({ created_at: '2026-12-23T10:00:00Z' }, CAMBIO_PRECIO, 'MXN').es, '7 €'],
  ['moneda por huso', () => ['America/Mexico_City', 'America/Tijuana', 'America/Cancun', 'Europe/London', 'Europe/Madrid', 'America/New_York', ''].map((h) => monedaLocal(h)), ['MXN', 'MXN', 'MXN', 'GBP', 'EUR', 'USD', 'EUR']],
  ['pesos: el panel lee la moneda de la base, esté donde esté el dueño', () => cuentasPanel({ altas: 8, de_pago: 3, objetivo: 20, comision: 30, moneda: 'MXN' }, 'EUR').ingresos, '90\u00A0pesos'],
  ['pesos: sin moneda en la base no se inventan', () => cuentasPanel({ altas: 8, de_pago: 3, objetivo: 20, comision: 2 }, 'MXN').ingresos, '6\u00A0€'],
  ['pesos: la base manda también en Londres', () => cuentasPanel({ altas: 8, de_pago: 3, objetivo: 20, comision: 30, moneda: 'MXN' }, 'GBP').comision, '30\u00A0pesos'],
);
const PANEL = { ok: true, gimnasio: 'Box & Fit', altas: 8, de_pago: 3, objetivo: 20, comision: 2 };
CASOS.push(
  ['código: enlace de socios', () => normalizarCodigo('soc-ab12cd34', 'SOC'), 'SOC-AB12CD34'],
  ['código: el de socios no vale como invitación', () => normalizarCodigo('SOC-AB12CD34'), null],
  ['pendiente: el de socios no se lee como invitación', () => leerPendiente(guardarPendiente('SOC-AB12CD34', 0), 1), null],
  ['pendiente: el de socios', () => leerPendiente(guardarPendiente('SOC-AB12CD34', 0), 1, 'SOC').codigo, 'SOC-AB12CD34'],
  ['reenviada: con otro correo el código se conserva', () => canjeCerrado({ ok: false, motivo: 'otro_correo' }), false],
  ['reenviada: dice de quién es', () => textoMotivo({ motivo: 'otro_correo', correo: 'gy***@x.es' }), 'Esta invitación es de gy***@x.es. Entra con esa cuenta.'],
  ['panel: a medias', () => cuentasPanel(PANEL), { altas: 8, dePago: 3, objetivo: 20, pct: 40, faltan: 12, ingresos: '6\u00A0€', ingresosObjetivo: '40\u00A0€', comision: '2\u00A0€' }],
  ['panel: con 19 aún no llega', () => cuentasPanel({ ...PANEL, altas: 19 }).pct, 95],
  ['panel: pasado el objetivo no se sale', () => { const c = cuentasPanel({ ...PANEL, altas: 23 }); return [c.pct, c.faltan]; }, [100, 0]],
  ['panel: comisión con céntimos', () => cuentasPanel({ ...PANEL, comision: '1.50' }).ingresos, '4,50\u00A0€'],
  ['panel: correo con & en el nombre', () => new URL(correoAmpliar(PANEL)).searchParams.get('subject'), 'Ampliar inscripciones · Box & Fit'],
  ['bienvenida: cuenta gratis', () => textoBienvenida({ plan: 'standard', plan_until: null }), 'Tu cuenta es gratis. Tu progreso está en Afiliados.'],
  ['bienvenida: a quien ya paga se le avisa', () => textoBienvenida({ plan: 'standard', plan_until: '2027-02-01' }), 'Sigues pagando tu suscripción. Cancélala y conservas el Estándar gratis.'],
  ['bienvenida: premium', () => textoBienvenida({ plan: 'premium', plan_until: null }), 'Tu Premium sigue igual. Tu progreso está en Afiliados.'],
  ['sin conexión: el código no se da por gastado', () => [canjeCerrado(null), typeof textoMotivo(undefined)], [false, 'string']],
  ['panel: enlace', () => enlaceSocios('SOC-AB12CD34'), 'https://app.gbhnutricion.es/g/SOC-AB12CD34'],
);
const NUEVO = { desde: '2027-01-11T00:00:00+01:00', enlaceMes: 'https://m', enlaceAnual: 'https://a' };
CASOS.push(
  ['precio: encendido, alta nueva 9,99 €', () => precioEstandar({ created_at: '2030-01-01' }, CAMBIO_PRECIO).es, '9,99 €'],
  ['precio: encendido, cuenta anterior 7 €', () => precioEstandar({ created_at: '2026-12-23T10:00:00Z' }, CAMBIO_PRECIO).es, '7 €'],
  ['precio: tres enlaces de pago distintos', () => new Set([CAMBIO_PRECIO.enlaceMes, CAMBIO_PRECIO.enlaceAnual, precioEstandar({}, CAMBIO_PRECIO).enlace]).size, 3],
  ['precio: alta nueva', () => precioEstandar({ created_at: '2027-01-11T10:00:00Z' }, NUEVO).es, '9,99 €'],
  ['precio: alta nueva paga por el enlace nuevo', () => precioEstandar({ created_at: '2027-01-11T10:00:00Z' }, NUEVO).enlace, 'https://m'],
  ['precio: cuenta anterior sigue en 7 €', () => precioEstandar({ created_at: '2027-01-10T22:59:00Z' }, NUEVO).es, '7 €'],
  ['precio: sin fecha de alta, 7 €', () => precioEstandar({}, NUEVO).es, '7 €'],
  ['precio: falta un enlace, apagado', () => precioEstandar({ created_at: '2027-02-01' }, { ...NUEVO, enlaceAnual: null }).es, '7 €'],
);
const MES = '2027-02-01T00:00:00Z', HOY = Date.parse('2027-01-15T00:00:00Z');
CASOS.push(
  ['socio: el código del dueño se explica', () => /empieza por SOC/.test(textoMotivoSocio({ motivo: 'es_del_dueno' })), true],
  ['socio: ya tiene gimnasio', () => textoMotivoSocio({ ok: false, motivo: 'ya_usado', gimnasio: 'X' }), 'Tu cuenta ya tiene gimnasio y no se puede cambiar.'],
  ['socio: el dueño no necesita código', () => /sin código/.test(textoMotivoSocio({ motivo: 'es_dueno' })), true],
  ['ranking: peso desconocido es null, no 0', () => filasRankingGimnasio({ filas: [{ id: 'a', weight_diff: null, last_weight_date: '2026-12-20' }] })
    .map((p) => [p.weightDiff, p.weightAbs, p.lastWeightDate, p.streak]), [[null, 0, null, 0]]],
  ['ranking: bajar y subir cuentan igual', () => filasRankingGimnasio({ filas: [{ weight_diff: '-3.2' }, { weight_diff: 3.2 }] }).map((p) => p.weightAbs), [3.2, 3.2]],
  ['ranking: sin respuesta, sin filas', () => filasRankingGimnasio(null), []],
  ['ranking: la invitación al gimnasio lleva el enlace', () => /\/gimnasios$/.test(textoInvitarGimnasio()), true],
  ['socio: sin red no es un código malo', () => /No hemos podido/.test(textoMotivoSocio(null)), true],
  ['doble pago: con plan en vigor no se abre otra compra', () => yaPaga({ plan: 'standard', plan_until: MES }, HOY), true],
  ['doble pago: en prueba sí se puede pagar', () => yaPaga({ plan: 'standard', plan_until: MES, trial_ends_at: MES }, HOY), false],
  ['doble pago: vencido sí se puede pagar', () => yaPaga({ plan: 'standard', plan_until: '2027-01-01T00:00:00Z' }, HOY), false],
  ['doble pago: gratis sí se puede pagar', () => yaPaga({ plan: 'free', plan_until: null }, HOY), false],
);
for (const [que, f, esperado] of CASOS) test(`gimnasios · ${que}`, () => assert.deepEqual(f(), esperado));
