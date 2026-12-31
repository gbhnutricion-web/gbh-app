import { husoAmericano } from "./unidades.js";
// Precio del plan Estándar en la web (MAESTRO-2026-1944, aprobado por Alejandro el 23-dic-2026).
// 9,99 €/mes o 79,99 €/año para altas nuevas; quien ya tenía cuenta antes del cambio sigue en 7 €/mes.
//
// ENCENDIDO el 24-dic-2026 por orden de Alejandro. Para apagarlo basta con dejar en null cualquiera de
// los tres valores: TODO el mundo vuelve a ver 7 € y a pagar por el enlace de siempre.
// Manda la fecha de ALTA de la cuenta, no la del pago: quien ya tenía cuenta conserva los 7 €.
// El texto y el enlace salen de la misma función a propósito: no se puede enseñar un precio y cobrar otro.
// Desde el 30-dic-2026 los dos enlaces son de Managed Payments: vende Stripe y declara él el IVA de cada país.
// Vuelta atrás: los anteriores siguen activos en Stripe, 5kQ7sMfd5aJb7Ox9HXbQY01 (mes) y fZu9AU0ib2cF3yh4nDbQY02 (año).
export const CAMBIO_PRECIO = {
  desde: '2026-12-24T08:30:00+01:00',  // ISO con zona
  enlaceMes: 'https://buy.stripe.com/6oU8wQ4yr4kNb0J7zPbQY03',    // 9,99 €/mes
  enlaceAnual: 'https://buy.stripe.com/dRmdRa7KD4kNfgZ3jzbQY04',  // 79,99 €/año
};

// Libras en la web (30-dic-2026). El enlace de Stripe es EL MISMO: con un importe fijo en GBP dentro del precio,
// Stripe cobra en libras a quien paga desde el Reino Unido. ENCENDIDO el 30-dic-2026: los dos precios llevan ya 8,99 y 71,99 GBP.
// Vuelta atrás: activo: false. Si se quita el importe en Stripe, apagarlo aquí a la vez.
export const LIBRAS = { activo: true, mes: '£8.99', anual: '£71.99' };
const HUSOS_GB = ['Europe/London', 'Europe/Belfast'];
const husoLocal = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } };
export const enLibras = (libras = LIBRAS, huso = husoLocal()) => !!(libras && libras.activo && HUSOS_GB.includes(huso));

// Pesos mexicanos en la web (30-dic-2026, aprobados por Alejandro): los mismos dos enlaces, con importe fijo de 149 y 1.199 MXN.
// Se escribe «$149 MXN», a la mexicana y sin confundirse con dólares. Vuelta atrás: activo: false (y si se quita en Stripe, aquí a la vez).
export const PESOS = { activo: true, mes: '$149 MXN', anual: '$1,199 MXN' };
const HUSOS_MX = ['Mexico_City', 'Cancun', 'Merida', 'Monterrey', 'Matamoros', 'Chihuahua', 'Ciudad_Juarez', 'Ojinaga', 'Mazatlan',
  'Bahia_Banderas', 'Hermosillo', 'Tijuana', 'Ensenada', 'Santa_Isabel'].map((c) => `America/${c}`);
// Dólares en EE. UU. (31-dic-2026, aprobados por Alejandro): los mismos dos enlaces, con importe fijo de 9,99 y 79,99 USD en Stripe.
// Vuelta atrás: activo: false (y si se quita en Stripe, aquí a la vez).
export const DOLARES = { activo: true, mes: '$9.99', anual: '$79.99' };
export const monedaLocal = (huso = husoLocal(), libras = LIBRAS, dolares = DOLARES) => enLibras(libras, huso) ? 'GBP' : HUSOS_MX.includes(huso) ? 'MXN'
  : dolares.activo && husoAmericano(huso) ? 'USD' : 'EUR';

// Coste de la compra (30-dic-2026): los precios son de supermercado español, en euros. Fuera de la zona euro no se enseña el
// coste ni se pide el gasto real: quien escribe libras, dólares o pesos los guardaría como euros. Sin huso conocido, se enseña.
const HUSOS_EURO = /^(Europe\/(Madrid|Lisbon|Paris|Berlin|Busingen|Rome|San_Marino|Vatican|Dublin|Brussels|Amsterdam|Luxembourg|Vienna|Helsinki|Mariehamn|Athens|Malta|Monaco|Andorra|Ljubljana|Zagreb|Bratislava|Tallinn|Riga|Vilnius|Podgorica|Sofia)|Atlantic\/(Canary|Madeira|Azores)|Africa\/Ceuta|Asia\/(Nicosia|Famagusta))$/;
export const costeEnEuros = (huso = husoLocal()) => !huso || HUSOS_EURO.test(huso);

const ENLACE_7 = 'https://buy.stripe.com/aFa00k9SL8B32ud4nDbQY00';
const ANTIGUO = { es: '7 €', en: '€7', enlace: ENLACE_7, anual: null };

// ¿Tiene ya un plan pagado en vigor (Stripe o App Store)? La prueba no cuenta: lleva trial_ends_at.
export const yaPaga = (p, ahora = Date.now()) =>
  !!(p && p.plan === 'standard' && !p.trial_ends_at && p.plan_until && Date.parse(p.plan_until) > ahora);

export function precioEstandar(perfil, cambio = CAMBIO_PRECIO, moneda = monedaLocal(), pesos = PESOS) {
  const desde = cambio && cambio.desde ? Date.parse(cambio.desde) : NaN;
  if (Number.isNaN(desde) || !cambio.enlaceMes || !cambio.enlaceAnual) return ANTIGUO;
  // Sin fecha de alta conocida (perfil guardado antiguo) se queda el precio antiguo: nunca cobrar de más.
  const alta = perfil && perfil.created_at ? Date.parse(perfil.created_at) : NaN;
  if (Number.isNaN(alta) || alta < desde) return ANTIGUO;
  const local = moneda === 'GBP' ? LIBRAS : moneda === 'MXN' && pesos.activo ? pesos : moneda === 'USD' && DOLARES.activo ? DOLARES : null;
  if (local) return {
    es: local.mes, en: local.mes, enlace: cambio.enlaceMes,
    anual: { es: local.anual, en: local.anual, enlace: cambio.enlaceAnual },
  };
  return {
    es: '9,99 €', en: '€9.99', enlace: cambio.enlaceMes,
    anual: { es: '79,99 €', en: '€79.99', enlace: cambio.enlaceAnual },
  };
}
