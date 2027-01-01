// El icono de la app con el conjunto que lleva Bo (1-ene-2027). Aquí solo se DECIDE; quien habla con
// el móvil es iconoApp.js, y quien mete los dibujos en cada compilación, scripts/prep-native.mjs.

// ⛔ ESTA LISTA SOLO CRECE. En Android cada icono es una «puerta de entrada» con nombre propio: si se
// borra o se renombra una que ya se publicó, a quien la tuviera puesta le desaparece la app del
// móvil al actualizar. Un conjunto retirado del armario se queda aquí con su dibujo.
export const ICONOS_BO = [
  "angel", "azucar", "brasa", "brocoli", "buho", "burro", "campeon", "chef", "clasica", "cometa",
  "conejo", "enfermeria", "mago", "marea", "payaso", "pirata", "policia", "ricachon", "tempano",
  "unicornio", "vaquero", "zorro",
];

// iPhone: se cambia solo y el sistema enseña el icono nuevo: esa es la sorpresa.
// Android: se pregunta, porque al cambiarlo muchos móviles quitan la app de la pantalla de inicio
// (sigue en la lista de aplicaciones) y eso, sin avisar, parece que la app se ha borrado.
export const ICONO_AUTOMATICO = { ios: true, android: false };

// Qué conjunto lleva puesto Bo: todas sus piezas y ninguna de otro conjunto. "" si no lleva ninguno.
export function conjuntoPuesto(equipados, conjuntos, accesorios) {
  const deConjunto = (id) => !!accesorios.find((a) => a.id === id)?.set;
  const c = conjuntos.find((c) => c.piezas.every((id) => equipados.includes(id))
    && !equipados.some((id) => deConjunto(id) && !c.piezas.includes(id)));
  return c ? c.id : "";
}

// Al salir del editor. `antes` y `despues`: conjunto al entrar y al salir. `actual`: icono que tiene
// hoy el móvil ("" = el de siempre; null = aquí no se puede cambiar). `preguntar`: la persona volvió
// una vez al de siempre, así que ya no se le cambia sin preguntar.
export function iconoTras({ plataforma, antes, despues, actual, preguntar }) {
  const nada = { accion: "nada", icono: actual || "" };
  if (actual === null || actual === undefined) return nada;
  if (antes === despues) return nada;
  if (despues && !ICONOS_BO.includes(despues)) return nada;
  if (despues === actual) return nada;
  return { accion: ICONO_AUTOMATICO[plataforma] && !preguntar ? "cambiar" : "preguntar", icono: despues };
}
