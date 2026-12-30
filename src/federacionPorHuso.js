// Federación propuesta según el huso horario del móvil (30-dic-2026, por orden de Alejandro): sin GPS ni permisos.
// Es solo una propuesta: no se guarda nada hasta que la persona trae sus marcas o elige. Quien ya tiene federación no pasa por aquí.
// Al añadir un país en Federaciones.jsx, añade aquí sus husos (lo exige tests/federaciones.test.mjs).
export const HUSOS = {
  es: ["Europe/Madrid", "Atlantic/Canary", "Africa/Ceuta"],
  ie: ["Europe/Dublin"],
  gb: ["Europe/London", "Europe/Belfast"],
  fr: ["Europe/Paris"],
  de: ["Europe/Berlin", "Europe/Busingen"],
  at: ["Europe/Vienna"],
  ch: ["Europe/Zurich"],
  be: ["Europe/Brussels"],
  nl: ["Europe/Amsterdam"],
  lu: ["Europe/Luxembourg"],
  it: ["Europe/Rome"],
  pt: ["Europe/Lisbon", "Atlantic/Madeira", "Atlantic/Azores"],
  se: ["Europe/Stockholm"],
  fi: ["Europe/Helsinki", "Europe/Mariehamn"],
  no: ["Europe/Oslo"],
  is: ["Atlantic/Reykjavik"],
  pl: ["Europe/Warsaw"],
  hu: ["Europe/Budapest"],
  tr: ["Europe/Istanbul", "Asia/Istanbul"],
  ar: ["America/Buenos_Aires", "America/Catamarca", "America/Cordoba", "America/Jujuy", "America/Mendoza", "America/Rosario"],   // y todas las America/Argentina/…
  dk: ["Europe/Copenhagen"],
};
const husoLocal = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ""; } };
export const paisDelHuso = (huso) => (/^America\/Argentina\//.test(huso || "") ? "ar" : Object.keys(HUSOS).find((p) => HUSOS[p].includes(huso)) || null);
/** Una = se propone; dos o más = se elige entre ellas; ninguna = el buscador. */
export const federacionesDelHuso = (lista, huso = husoLocal()) => { const p = paisDelHuso(huso); return p ? lista.filter((f) => f.id.slice(0, 2) === p) : []; };
