// Motor puro de la landing de gimnasios y del código de prueba del dueño (MAESTRO-2026-1944).
// El código solo se canjea en la web: Apple no deja códigos propios dentro de la app (3.1.1).
export const PRECIO_PLAZA = 5;        // €/mes sin IVA
export const MIN_PLAZAS = 10;
export const PVP_SUGERIDO = 9.99;     // €/mes, IVA incluido
const IVA = 0.21;
const VIGENCIA_MS = 48 * 3600 * 1000; // el código guardado en el navegador se olvida a las 48 h

// «gym-ab12 cd34» → «GYM-AB12CD34». Devuelve null si no tiene la forma de un código.
export function normalizarCodigo(txt) {
  const s = String(txt == null ? '' : txt).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const m = s.match(/^GYM([A-Z0-9]{8})$/);
  return m ? `GYM-${m[1]}` : null;
}

// Lo que paga y lo que le queda al gimnasio, con todas las plazas ocupadas.
export function cuentasGimnasio(plazas, pvp = PVP_SUGERIDO) {
  const n = Math.max(MIN_PLAZAS, Math.round(Number(plazas) || 0));
  return { plazas: n, paga: n * PRECIO_PLAZA, queda: Math.round(n * (pvp / (1 + IVA) - PRECIO_PLAZA)) };
}

export const guardarPendiente = (codigo, dias, ahora = Date.now()) => ({ c: codigo, d: dias, t: ahora });
export function leerPendiente(v, ahora = Date.now()) {
  if (!v || typeof v !== 'object') return null;
  const codigo = normalizarCodigo(v.c);
  const edad = ahora - Number(v.t);
  if (!codigo || !(edad >= 0 && edad < VIGENCIA_MS)) return null;
  return { codigo, dias: Number(v.d) > 0 ? Number(v.d) : 30 };
}

// Respuesta del servidor → frase. null (sin red o sin servidor) NO es un código malo.
export function textoMotivo(r, en = false) {
  const m = r && r.motivo;
  if (m === 'caducado') return en ? 'This code has expired. Email us and we’ll send you another one.' : 'Este código ha caducado. Escríbenos y te mandamos otro.';
  if (m === 'agotado') return en ? 'This code has already been used up.' : 'Este código ya se ha usado todas las veces que permitía.';
  if (m === 'no_existe') return en ? 'We can’t find that code. Check it letter by letter.' : 'No encontramos ese código. Revísalo letra a letra.';
  if (m === 'ya_usado') return en ? 'You have already used a trial code on this account.' : 'Ya usaste un código de prueba en esta cuenta.';
  if (m === 'ya_de_pago') return en ? 'Your account already has a paid plan: you don’t need the code.' : 'Tu cuenta ya tiene un plan de pago: no necesitas el código.';
  return en ? 'We couldn’t check the code. Try again in a moment.' : 'No hemos podido comprobar el código. Inténtalo de nuevo en un momento.';
}

// ¿Se olvida el código guardado? Solo con una respuesta clara; si falló la red, se reintenta.
export const canjeCerrado = (r) => !!(r && (r.ok || r.motivo));
