// ─── Valoración en la tienda · puente con el complemento nativo (1-ene-2027) ───
// En la web no hace nada: el complemento (@capgo/capacitor-in-app-review) solo va en la app de
// tienda, así que aquí se registra por su nombre y no se importa el paquete.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { tocaPedirValoracion } from './motorValoracion.js';

const Resena = registerPlugin('CapgoInAppReview');
const clave = (id) => `gbh:valoracion:${id}`;

export const valoracionDisponible = () => {
  try { return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('CapgoInAppReview'); } catch { return false; }
};

// Devuelve true si se le ha pedido la ventana al móvil (no si salió: eso no lo dice nadie).
export async function pedirValoracion({ id, logs, enPrueba }) {
  if (!id || !valoracionDisponible()) return false;
  try {
    const ahora = Date.now();
    if (!tocaPedirValoracion({ logs, enPrueba, ahora, ultima: localStorage.getItem(clave(id)) })) return false;
    localStorage.setItem(clave(id), String(ahora));   // antes de pedir: si falla, se espera al siguiente múltiplo
    await Resena.requestReview();
    return true;
  } catch (e) { console.warn('valoracion', e); return false; }
}
