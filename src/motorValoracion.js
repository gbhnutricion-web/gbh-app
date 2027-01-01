// ─── Valoración en la tienda · cuándo se pide (1-ene-2027) ───
// Aquí solo se decide SI toca. Quien habla con el móvil es src/valoracion.js.
// Regla de Alejandro (1-ene-2027): nunca el primer día ni a las horas; a partir de 7 días de uso y
// en múltiplos de 7; y a quien ya valoró no le vuelve a salir.
// Esto último lo hace la tienda, porque a la app no le dicen quién valoró:
//  · Apple: si la persona ya valoró, no enseña la ventana hasta pasados 365 días Y con versión
//    nueva. Si no ha valorado, como mucho 3 veces en 365 días.
//  · Google: con la reseña ya puesta, no la enseña; y además tiene su propio cupo.
// Así que cada 7 días se le pregunta a la tienda, y ella decide si sale.
// Google prohíbe preguntar antes («¿te gusta la app?») y prohíbe lanzarla desde un botón: por eso
// no hay pregunta previa, ni filtro de contentos, ni gemas a cambio, ni botón.
export const CADA_DIAS = 7;
const DIA = 86400000;

// Días distintos con la dieta registrada.
export function diasConRegistro(logs) {
  if (!Array.isArray(logs)) return 0;
  return new Set(logs.filter(l => l && l.diet && l.date).map(l => l.date)).size;
}

// Días de calendario entre dos momentos: lo pedido el lunes por la noche toca el lunes por la mañana.
const medianoche = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const diasEntre = (a, b) => Math.round((medianoche(b) - medianoche(a)) / DIA);

// ultima: milisegundos del último intento en este móvil (0 o vacío = nunca).
export function tocaPedirValoracion({ logs, ultima, ahora, enPrueba }) {
  if (enPrueba) return false;                              // en la prueba gratis hay otros avisos
  if (diasConRegistro(logs) < CADA_DIAS) return false;     // todavía la conoce poco
  const u = Number(ultima) || 0;
  if (!u) return true;
  return Math.abs(diasEntre(u, ahora)) >= CADA_DIAS;       // abs: un reloj cambiado no la dispara
}
