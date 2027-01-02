// El puente con el sueño del móvil (2-ene-2027): Health Connect en Android y Salud en iPhone, los dos
// por @capgo/capacitor-health, el mismo complemento de los pasos. Solo LEE, y solo el sueño.
// En iPhone el complemento viaja únicamente si la compilación lleva GBH_SALUD_IOS=1 (la cuenta de
// Apple necesita antes la capacidad HealthKit); sin él, isPluginAvailable es falso y todo se calla.
import { Capacitor } from '@capacitor/core';
import { Health } from '@capgo/capacitor-health';
import { inicioLectura, minutosPorNoche, DIAS_SUENO } from './motorSueno';

const hay = () => { try { return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Health'); } catch { return false; } };

export async function suenoDisponible() {
  if (!hay()) return false;
  try { const r = await Health.isAvailable(); return !!r?.available; } catch { return false; }
}

const leido = (r) => (Array.isArray(r?.readAuthorized) ? r.readAuthorized : []).includes('sleep');

export async function permisoSueno() {
  try { return leido(await Health.checkAuthorization({ read: ['sleep'] })) ? 'concedido' : 'pendiente'; }
  catch { return 'desconocido'; }
}

export async function pedirPermisoSueno() {
  try { return leido(await Health.requestAuthorization({ read: ['sleep'] })) ? 'concedido' : 'denegado'; }
  catch { return 'denegado'; }
}

// Minutos por noche de los últimos días, o null si no se ha podido leer.
// limit: sin él, el complemento devuelve 100 muestras, y un reloj escribe decenas de tramos por noche.
export async function leerSueno(ahora = new Date()) {
  try {
    const r = await Health.readSamples({
      dataType: 'sleep', startDate: inicioLectura(ahora).toISOString(), endDate: ahora.toISOString(),
      limit: 5000, ascending: true,
    });
    return minutosPorNoche(r?.samples, ahora, DIAS_SUENO);
  } catch { return null; }
}

export async function abrirAjustesSueno() {
  try { await Health.openHealthConnectSettings(); return true; } catch { return false; }
}
