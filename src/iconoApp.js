// El icono de la app en el móvil: preguntar cuál hay y cambiarlo. Las reglas están en motorIcono.js; la parte
// nativa (dos órdenes añadidas al complemento App) la pone scripts/prep-native.mjs.
// En la web no hay nada que cambiar, y una versión instalada sin esas órdenes contesta con un error: las dos cosas
// dan `null` y aquí no pasa nada.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { iconoTras } from './motorIcono.js';

const Movil = registerPlugin('App');
const MARCA = 'gbh:icono:preguntar'; // volvió una vez al icono de siempre: ya no se le cambia sin preguntar
const pedida = () => { try { return localStorage.getItem(MARCA) === '1'; } catch { return false; } };

export const esAndroid = () => Capacitor.getPlatform() === 'android';
export const dibujoIcono = (id) => id ? `/icons/bo/${id}.webp` : '/icons/icon-192x192.png?v=20270101';

// "" = el de siempre; null = aquí no se puede cambiar
export async function iconoActual() {
  try {
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('App')) return null;
    const r = await Movil.iconoActual();
    return r && r.disponible ? r.icono || '' : null;
  } catch { return null; }
}

export async function cambiarIcono(icono) {
  try {
    await Movil.cambiarIcono({ icono });
    if (!icono) try { localStorage.setItem(MARCA, '1'); } catch { /* privado */ }
    return true;
  } catch { return false; }
}

// Al salir del editor. En iPhone cambia solo (la sorpresa la enseña el propio iPhone); en Android devuelve qué
// proponer, porque allí el lanzador puede quitar la app de la pantalla de inicio y eso se pregunta antes.
export async function iconoAlSalir({ antes, despues }) {
  if (antes === despues) return null;
  const actual = await iconoActual();
  const r = iconoTras({ plataforma: Capacitor.getPlatform(), antes, despues, actual, preguntar: pedida() });
  if (r.accion === 'preguntar') return { icono: r.icono, actual };
  if (r.accion === 'cambiar') try { await Movil.cambiarIcono({ icono: r.icono }); } catch { /* se queda el que había */ }
  return null;
}
