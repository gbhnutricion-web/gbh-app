// Precio del plan Estándar en la web (MAESTRO-2026-1944, aprobado por Alejandro el 23-dic-2026).
// 9,99 €/mes o 79,99 €/año para altas nuevas; quien ya tenía cuenta antes del cambio sigue en 7 €/mes.
//
// APAGADO: mientras falte la fecha o cualquiera de los dos enlaces, TODO el mundo ve 7 € y paga por
// el enlace de siempre. Encenderlo es rellenar los tres valores a la vez (y subir el precio en Apple).
// El texto y el enlace salen de la misma función a propósito: no se puede enseñar un precio y cobrar otro.
export const CAMBIO_PRECIO = {
  desde: null,        // ISO con zona, p. ej. '2027-01-11T00:00:00+01:00'
  enlaceMes: null,    // enlace de pago de Stripe de 9,99 €/mes
  enlaceAnual: null,  // enlace de pago de Stripe de 79,99 €/año
};

const ENLACE_7 = 'https://buy.stripe.com/aFa00k9SL8B32ud4nDbQY00';
const ANTIGUO = { es: '7 €', en: '€7', enlace: ENLACE_7, anual: null };

export function precioEstandar(perfil, cambio = CAMBIO_PRECIO) {
  const desde = cambio && cambio.desde ? Date.parse(cambio.desde) : NaN;
  if (Number.isNaN(desde) || !cambio.enlaceMes || !cambio.enlaceAnual) return ANTIGUO;
  // Sin fecha de alta conocida (perfil guardado antiguo) se queda el precio antiguo: nunca cobrar de más.
  const alta = perfil && perfil.created_at ? Date.parse(perfil.created_at) : NaN;
  if (Number.isNaN(alta) || alta < desde) return ANTIGUO;
  return {
    es: '9,99 €', en: '€9.99', enlace: cambio.enlaceMes,
    anual: { es: '79,99 €', en: '€79.99', enlace: cambio.enlaceAnual },
  };
}
