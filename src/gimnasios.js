// Motor puro de la landing de gimnasios, la invitación del dueño y su panel de afiliados (MAESTRO-2026-1944).
// GYM- (invitación del dueño, da una cuenta gratis) solo se canjea en la web: Apple no deja códigos que
// desbloqueen algo dentro de la app (3.1.1). SOC- (de qué gimnasio es un socio) no cambia plan ni precio: vale en todas.
import { monedaLocal } from './precioEstandar.js';
export const PRECIO_PLAZA = 5;        // €/mes sin IVA
export const MIN_PLAZAS = 10;
// Al mes por socio suscrito; la que manda en el panel es la de la base (gbh_gimnasio_codigos.comision y .moneda).
export const COMISIONES = { EUR: 2, GBP: 2, MXN: 30, USD: 2 };
export const PVP_SUGERIDO = 9.99;     // €/mes, IVA incluido
const IVA = 0.21;
const VIGENCIA_MS = 48 * 3600 * 1000; // el código guardado en el navegador se olvida a las 48 h

// «gym-ab12 cd34» → «GYM-AB12CD34». null si no tiene la forma de un código.
// GYM- es la invitación del dueño (un solo uso, atada a su correo); SOC-, el enlace para sus socios.
export function normalizarCodigo(txt, pref = 'GYM') {
  const s = String(txt == null ? '' : txt).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.length === 11 && s.startsWith(pref) ? `${pref}-${s.slice(3)}` : null;
}

// Lo que paga y lo que le queda al gimnasio, con todas las plazas ocupadas.
export function cuentasGimnasio(plazas, pvp = PVP_SUGERIDO) {
  const n = Math.max(MIN_PLAZAS, Math.round(Number(plazas) || 0));
  return { plazas: n, paga: n * PRECIO_PLAZA, queda: Math.round(n * (pvp / (1 + IVA) - PRECIO_PLAZA)) };
}

// Lo que se guarda en el navegador hasta que la persona entra con su cuenta. «av»: cuenta a la que ya se le
// dijo que la invitación es de otro correo; así se le dice una vez y el código sigue ahí para la cuenta buena.
export const guardarPendiente = (codigo, ahora = Date.now()) => ({ c: codigo, t: ahora });
export function leerPendiente(v, ahora = Date.now(), pref = 'GYM') {
  if (!v || typeof v !== 'object') return null;
  const codigo = normalizarCodigo(v.c, pref);
  const edad = ahora - Number(v.t);
  if (!codigo || !(edad >= 0 && edad < VIGENCIA_MS)) return null;
  return { codigo, avisado: v.av || null };
}

// Respuesta del servidor → frase. null (sin red o sin servidor) NO es un código malo.
export function textoMotivo(r, en = false) {
  const m = r && r.motivo;
  if (m === 'caducado') return en ? 'This invitation has expired. Email us and we’ll renew it.' : 'Esta invitación ha caducado. Escríbenos y te la renovamos.';
  if (m === 'agotado') return en ? 'This invitation has already been used. Each gym has just one.' : 'Esta invitación ya se ha usado. Hay una sola por gimnasio.';
  if (m === 'no_existe') return en ? 'We can’t find that invitation. Check the code letter by letter.' : 'No encontramos esa invitación. Revisa el código letra a letra.';
  if (m === 'otro_correo') return en ? `This invitation belongs to ${r.correo || 'another email'}. Sign in with that account.` : `Esta invitación es de ${r.correo || 'otro correo'}. Entra con esa cuenta.`;
  if (m === 'ya_usado') return en ? 'This account already manages a gym.' : 'Esta cuenta ya lleva un gimnasio.';
  return en ? 'We couldn’t check the invitation. Try again in a moment.' : 'No hemos podido comprobar la invitación. Inténtalo de nuevo en un momento.';
}

// Lo mismo para el código de un socio. El mensaje dice qué hacer, no solo que ha fallado.
export function textoMotivoSocio(r, en = false) {
  const m = r && r.motivo;
  if (m === 'no_existe') return en ? 'We don’t recognise that code. Check it letter by letter.' : 'No reconocemos ese código. Revísalo letra a letra.';
  if (m === 'es_del_dueno') return en ? 'That code is for the gym owner. Ask for the members’ one: it starts with SOC.' : 'Ese código es el del dueño del gimnasio. Pide el de socios: empieza por SOC.';
  if (m === 'ya_usado') return en ? 'Your account already has a gym, and it can’t be changed.' : 'Tu cuenta ya tiene gimnasio y no se puede cambiar.';
  if (m === 'es_dueno') return en ? 'Your account runs a gym: you’re in its ranking without a code.' : 'Tu cuenta lleva un gimnasio: ya sales en su ranking sin código.';
  return en ? 'We couldn’t check the code. Try again in a moment.' : 'No hemos podido comprobar el código. Inténtalo de nuevo en un momento.';
}

// Al activar. A quien ya pagaba no se le puede decir solo «es gratis»: su suscripción sigue cobrándose hasta que la cancele.
export function textoBienvenida(r, en = false) {
  if (r.plan === 'premium') return en ? 'Your Premium plan stays as it is. Your progress is under Members.' : 'Tu Premium sigue igual. Tu progreso está en Afiliados.';
  if (r.plan_until) return en ? 'You’re still paying your subscription. Cancel it and you’ll keep the Standard plan for free.' : 'Sigues pagando tu suscripción. Cancélala y conservas el Estándar gratis.';
  return en ? 'Your account is free. Your progress is under Members.' : 'Tu cuenta es gratis. Tu progreso está en Afiliados.';
}

// ¿Se olvida el código guardado? Solo con una respuesta definitiva: si falló la red se reintenta, y si entró
// otra cuenta se guarda para la del correo invitado.
export const canjeCerrado = (r) => !!(r && (r.ok || (r.motivo && r.motivo !== 'otro_correo')));

// ── Panel del dueño (pestaña «Afiliados») ──
export const enlaceSocios = (codigo) => `https://app.gbhnutricion.es/g/${codigo}`;
export const euros = (n) => `${(Number(n) || 0).toFixed(Number(n) % 1 ? 2 : 0).replace('.', ',')}\u00A0€`;
// En el Reino Unido la comisión son 2 £, no la conversión de 2 €: mismo número, otra moneda.
export const dinero = (n, moneda = 'EUR') => {
  const x = (Number(n) || 0).toFixed(Number(n) % 1 ? 2 : 0);
  return moneda === 'GBP' ? `£${x}` : moneda === 'USD' ? `$${x}` : moneda === 'MXN' ? `${x}\u00A0pesos` : euros(n);
};
// Sin moneda en la base: libras si el huso es británico; si no, euros. Nunca pesos: 2 pesos no es ningún acuerdo.
export function cuentasPanel(p, local = monedaLocal()) {
  const moneda = p.moneda || (local === 'GBP' ? 'GBP' : 'EUR');
  const altas = Number(p.altas) || 0, dePago = Number(p.de_pago) || 0, com = Number(p.comision) || 0;
  const objetivo = Math.max(1, Number(p.objetivo) || 20);
  return { altas, dePago, objetivo, pct: Math.min(100, Math.floor((altas / objetivo) * 100)), faltan: Math.max(0, objetivo - altas),
    ingresos: dinero(dePago * com, moneda), ingresosObjetivo: dinero(objetivo * com, moneda), comision: dinero(com, moneda) };
}
export const CORREO_GBH = 'gbh.nutricion@gmail.com';
export function correoAmpliar(p, en = false, c = (x) => x) {
  const asunto = c(en ? `More sign-ups · ${p.gimnasio}` : `Ampliar inscripciones · ${p.gimnasio}`);
  const cuerpo = c(en ? `Hi Alejandro,\n\n${Number(p.altas) || 0} members of ${p.gimnasio} have signed up and we would like more places.\n\nHow many people we expect: \nContact phone: \n` : `Hola, Alejandro:\n\nEn ${p.gimnasio} ya se han apuntado ${Number(p.altas) || 0} socios y queremos ampliar las inscripciones.\n\nPersonas que calculamos: \nTeléfono de contacto: \n`);
  return `mailto:${CORREO_GBH}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}

// Lo que un cliente manda a su gimnasio para que se inscriba.
export function textoInvitarGimnasio(en = false) {
  const url = 'https://app.gbhnutricion.es/gimnasios';
  return en ? `Hi! I use the GBH Nutrition (Growth Builds Habits) app to plan my meals. If the gym joins, we members get our own ranking. The gym’s account is free: ${url}`
    : `¡Hola! Uso la app de GBH Nutrición para organizar mis comidas. Si el gimnasio se inscribe, los socios tenemos nuestro propio ranking. La cuenta del gimnasio es gratis: ${url}`;
}

// Filas de gbh_ranking_gimnasio con los nombres de campo que usa la tabla del ranking global.
// Peso desconocido es null, no 0: 0 sería «no ha cambiado».
export function filasRankingGimnasio(r) {
  return ((r && r.filas) || []).map((p) => {
    const d = p.weight_diff == null ? null : Number(p.weight_diff);
    return { ...p, streak: p.streak || 0, juegoPts: p.juego_pts || 0, weightDiff: d, weightAbs: d == null ? 0 : Math.abs(d),
      lastWeightDate: d == null ? null : p.last_weight_date || null, fechaConocida: true };
  });
}

// Motivos por los que no se activa una plaza ya pagada (gbh_plaza_canjear)
export function textoMotivoPlaza(r, en) {
  const m = (r && r.motivo) || '';
  if (m === 'pendiente') return en ? 'Your payment is still being confirmed.' : 'Tu pago todavía se está confirmando.';
  if (m === 'usada') return en ? 'This place is already in use on another account.' : 'Esta plaza ya se usa en otra cuenta.';
  if (m === 'ya_tiene') return en ? 'You already have a place at a gym.' : 'Ya tienes una plaza en un gimnasio.';
  if (m === 'premium') return en ? 'Your plan already includes everything.' : 'Tu plan ya lo incluye todo.';
  if (m === 'es_dueno') return en ? 'This is the gym’s account. Sign in with the member’s account.' : 'Esta es la cuenta del gimnasio. Entra con la del socio.';
  return en ? 'Ask at your gym.' : 'Pregunta en tu gimnasio.';
}
