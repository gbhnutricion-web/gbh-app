// Registro de errores de la App (PEND-2026-479 pregunta 1; anexo 13 de MAESTRO-2026-1685, 4-dic-2026).
// Anota QUÉ falló y DÓNDE en la tabla app_errores: nunca el plan, los pesos, las recetas ni lo que escribe
// el paciente. La tabla solo admite ALTA (sin actualizar), así que las repeticiones se cuentan en memoria
// durante VENTANA_MS y la fila sale una sola vez con su `veces` (1…5).
// Freno: como mucho MAX_FILAS_SESION filas por sesión y una por mensaje distinto: un bucle no llena la tabla.
// Interruptor: REGISTRO_ERRORES = false apaga los envíos sin tocar nada más.
export const REGISTRO_ERRORES = true;
export const MAX_FILAS_SESION = 5;
export const VENTANA_MS = 4000;

export const recorta = (s, n) => {
  const t = String(s ?? '');
  return t.length > n ? t.slice(0, n) : t;
};

// Las 5 primeras líneas de la pila, sin la URL completa del bundle (solo el nombre del fichero).
export const pilaCorta = (stack) =>
  recorta(String(stack ?? '').split('\n').slice(0, 5)
    .map((l) => l.replace(/https?:\/\/[^\s)]*\/([^/\s)]+)/g, '$1').trim()).join('\n'), 1500);

// `enviar(fila)` hace el POST; `programar(fn, ms)` es setTimeout (se inyecta para probarlo sin esperar).
export function crearRegistro({ enviar, version = () => '', plataforma = () => 'web',
  programar = (fn, ms) => setTimeout(fn, ms), activo = REGISTRO_ERRORES } = {}) {
  const vistos = new Map();   // mensaje → {fila, enviada}
  let filas = 0;
  return function anotar(donde, err) {
    if (!activo || typeof enviar !== 'function') return false;
    const mensaje = recorta(err?.message ?? (typeof err === 'string' ? err : String(err ?? 'desconocido')), 300);
    const clave = `${donde}|${mensaje}`;
    const visto = vistos.get(clave);
    if (visto) {
      if (!visto.enviada && visto.fila.veces < 5) visto.fila.veces += 1;
      return false;
    }
    if (filas >= MAX_FILAS_SESION) return false;
    filas += 1;
    const fila = { version: recorta(version(), 60), plataforma: recorta(plataforma(), 20), donde: recorta(donde, 80),
      mensaje, pila: pilaCorta(err?.stack), veces: 1 };
    const reg = { fila, enviada: false };
    vistos.set(clave, reg);
    programar(() => { reg.enviada = true; try { Promise.resolve(enviar({ ...fila })).catch(() => {}); } catch { /* sin cola */ } }, VENTANA_MS);
    return true;
  };
}

// Errores que no pasan por React: los de fuera de un componente y las promesas rechazadas sin catch.
export function instalarGlobales(win, anotar) {
  if (!win?.addEventListener) return;
  win.addEventListener('error', (e) => {
    // Un <script> o <img> que no carga trae e.error nulo y sin mensaje: no dice nada útil.
    if (!e?.error && !e?.message) return;
    anotar('global', e.error || e.message);
  });
  win.addEventListener('unhandledrejection', (e) => anotar('promesa', e?.reason));
}
