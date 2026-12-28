// El recetario entero (7,9 MB el 27-dic-2026) ya no cabe en localStorage (~5 MB): guardarlo fallaba en
// silencio y se volvía a bajar en cada sesión. IndexedDB lo admite, también en las apps instaladas.
// Todo es «si se puede»: sin IndexedDB, o si falla, se lee null y se descarga como siempre.
export const RECETARIO_TTL = 24 * 60 * 60 * 1000;   // 24 h
const BASE = 'gbh-recetario', TABLA = 'datos', CLAVE = 'todas';

export const vigente = (g, ahora) =>
  !!g && Number.isFinite(g.ts) && ahora >= g.ts && ahora - g.ts < RECETARIO_TTL &&
  Array.isArray(g.filas) && g.filas.length > 0;

const conTabla = (modo, hacer) => new Promise((ok) => {
  let hecho = false;
  const fin = (v) => { if (!hecho) { hecho = true; ok(v); } };
  setTimeout(() => fin(null), 4000);   // hay navegadores que dejan la petición colgada
  try {
    const p = indexedDB.open(BASE, 1);
    p.onupgradeneeded = () => p.result.createObjectStore(TABLA);
    p.onerror = p.onblocked = () => fin(null);
    p.onsuccess = () => {
      try {
        const db = p.result, tx = db.transaction(TABLA, modo), r = hacer(tx.objectStore(TABLA));
        tx.oncomplete = () => { db.close(); fin(modo === 'readonly' ? r.result ?? null : true); };
        tx.onerror = tx.onabort = () => { db.close(); fin(null); };
      } catch { fin(null); }
    };
  } catch { fin(null); }
});

export const leerGuardado = async (ahora = Date.now()) => {
  const g = await conTabla('readonly', (t) => t.get(CLAVE));
  return vigente(g, ahora) ? g.filas : null;
};
export const guardar = (filas, ahora = Date.now()) =>
  Array.isArray(filas) && filas.length ? conTabla('readwrite', (t) => t.put({ ts: ahora, filas }, CLAVE)) : Promise.resolve(null);

// Recuento por categoría a partir de los grupos {tipo, categoria, n} que ya suma la base.
// Sirve igual con las filas sueltas de antes (sin n, cada una cuenta 1).
export const recuentoPorCategoria = (grupos, cats) => {
  const suma = (f) => f.reduce((a, g) => a + (g.n ?? 1), 0);
  const byId = {};
  for (const c of cats) byId[c.id] = suma(grupos.filter(c.match));
  return { total: suma(grupos), byId };
};
