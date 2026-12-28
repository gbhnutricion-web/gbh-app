// ── Aviso de «hay una versión nueva» en las apps de tienda ───────────────────────────────────────────────
// PEND-2026-387 · propuesta `07. App GBH/PROPUESTA_aviso_version_nueva_2026-10-15.md` (A), recomendada «sí» y
// PREPARADA el 18-oct-2026 en rama local para la próxima tanda de tiendas (una sola revisión). No bloquea la app
// y en la web no sale nunca: la web se pone al día sola con el sw.js. Sin plugins nativos nuevos:
//   · la versión que trae el paquete es la CACHE_VERSION de /sw.js, que viaja dentro del paquete de Capacitor;
//   · la mínima es UNA fila de la tabla app_version_minima (ios, android, texto, enlace_ios, enlace_android),
//     que anon solo lee y escribe el Maestro con sql_supabase.py (`07. App GBH/sql/aviso_version.sql`).
// Sin fila, sin mínima o con cualquier fallo de lectura: no hay aviso. Arnés: `07. App GBH/arnes_aviso_version.py`.

export const RE_CACHE_VERSION = /const\s+CACHE_VERSION\s*=\s*["']([^"']+)["']/;
export const FORMA_VERSION = /^gbh-v\d{4}-\d{2}-\d{2}[a-z]?$/;
export const RUTA_MINIMA = 'app_version_minima?select=ios,android,texto,enlace_ios,enlace_android&limit=1';
export const ENLACE_IOS = 'https://apps.apple.com/app/id6807161350';                          // App Store, ficha pública (28-dic-2026)
export const ENLACE_ANDROID = 'https://play.google.com/store/apps/details?id=es.gbhnutricion.app';

export function versionDelPaquete(textoSw) {
  const m = RE_CACHE_VERSION.exec(textoSw || '');
  return m && FORMA_VERSION.test(m[1]) ? m[1] : null;
}

// gbh-vAAAA-MM-DD<letra>: el orden de texto es el orden de las entregas.
export function esMasVieja(actual, minima) {
  return !!(actual && minima && FORMA_VERSION.test(actual) && FORMA_VERSION.test(minima) && actual < minima);
}

export function decidirAviso({ plataforma, actual, fila }) {
  if (plataforma !== 'ios' && plataforma !== 'android') return null;      // la web nunca
  if (!fila) return null;
  const minima = fila[plataforma] || null;
  if (!esMasVieja(actual, minima)) return null;
  const enlace = plataforma === 'ios' ? (fila.enlace_ios || ENLACE_IOS) : (fila.enlace_android || ENLACE_ANDROID);
  const texto = String(fila.texto || '').trim() || null;
  return { plataforma, actual, minima, enlace, texto };
}

// leerSw: () => texto de /sw.js del paquete · leerFila: () => respuesta de sbReq("GET", RUTA_MINIMA).
export async function comprobarAviso({ plataforma, leerSw, leerFila }) {
  if (plataforma !== 'ios' && plataforma !== 'android') return null;      // en la web no se lee nada
  let actual = null;
  try { actual = versionDelPaquete(await leerSw()); } catch { return null; }
  if (!actual) return null;
  let fila = null;
  try { const r = await leerFila(); fila = Array.isArray(r) ? (r[0] || null) : null; } catch { return null; }
  return decidirAviso({ plataforma, actual, fila });
}
