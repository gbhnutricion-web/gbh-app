// El «atrás» del móvil (24-dic-2026, auditoría de uso). Antes, con una ventana o un apartado abierto,
// el botón atrás de Android sacaba de la app. Ahora cierra lo que esté encima, de uno en uno:
// ventana → apartado de la pestaña → pestaña Inicio → y solo entonces se sale.
//
// Cada cosa que se puede cerrar pinta <Atras cerrar={…}/> DENTRO de lo suyo: mientras se ve, está en la
// pila; al desaparecer, sale sola. `cerrar` es la misma función de su botón ✕, así que las que preguntan
// antes de salir (una partida pagada) siguen preguntando.
//
// El historial del navegador lleva UNA entrada por capa abierta y guarda su profundidad en
// history.state. Una por capa y no una sola para todo: Chrome se salta al ir atrás las entradas que se
// añaden sin que el usuario haya tocado nada, y con una por capa cada entrada nace de un toque suyo.
import React from "react";

export const NIVEL_PESTANA = 0, NIVEL_VISTA = 1, NIVEL_DETALLE = 2, NIVEL_VENTANA = 3;

export function crearPila({ historial, escuchar, luego }) {
  let capas = [], serie = 0, hay = 0, esperando = false, citado = false, oyendo = false, vuelta = 0;
  const leer = () => { const n = Number(historial.state && historial.state.gbhAtras); return n > 0 ? n : 0; };
  const deArriba = () => capas.slice().sort((a, b) => b.nivel - a.nivel || b.id - a.id)[0];

  function cuadrar() {
    citado = false;
    if (esperando) return;
    const quiere = capas.length;
    if (quiere > hay) {
      while (hay < quiere) { hay++; historial.pushState({ ...(historial.state || {}), gbhAtras: hay }, ""); }
    } else if (quiere < hay) {
      esperando = true;
      const mia = ++vuelta;
      historial.go(quiere - hay);
      // Si el navegador no contesta, no nos quedamos sordos para siempre.
      luego(() => { if (esperando && mia === vuelta) { esperando = false; hay = leer(); if (hay !== capas.length) citar(); } }, 800);
    }
  }
  function citar() { if (!citado) { citado = true; luego(cuadrar, 0); } }

  function alVolver() {
    const antes = hay;
    hay = leer();
    if (esperando) { esperando = false; if (hay !== capas.length) citar(); return; }   // la vuelta la pedimos nosotros
    if (hay < antes && capas.length) {
      const c = deArriba();
      try { c.cerrar(); } catch (e) { console.warn("atras", e); }
    }
    citar();   // si la capa no se ha cerrado (bloqueante, o «no, sigo»), se repone su entrada
  }

  return {
    alta(cerrar, nivel = NIVEL_VENTANA) {
      if (!oyendo) { oyendo = true; hay = leer(); escuchar(alVolver); }
      const c = { id: ++serie, cerrar, nivel };
      capas.push(c); citar();
      return () => { capas = capas.filter(x => x !== c); citar(); };
    },
    cuantas: () => capas.length,
  };
}

const pila = typeof window === "undefined" ? null : crearPila({
  historial: window.history,
  escuchar: (f) => {
    // El sitio de cada pantalla lo recuerda usarSitio; si el navegador también lo intenta, se pelean.
    try { window.history.scrollRestoration = "manual"; } catch (e) { /* navegador antiguo */ }
    window.addEventListener("popstate", f);
  },
  luego: (f, ms) => setTimeout(f, ms),
});

// ¿Hay alguna ventana o vista abierta por encima de Inicio? (la valoración no sale sobre nada)
export const hayVentanaAbierta = () => !!pila && pila.cuantas() > 0;

export function Atras({ cerrar, nivel = NIVEL_VENTANA }) {
  const ref = React.useRef(cerrar);
  ref.current = cerrar;
  React.useEffect(() => pila ? pila.alta(() => ref.current && ref.current(), nivel) : undefined, [nivel]);
  return null;
}

// ── El sitio de cada pantalla ──────────────────────────────────────────────────────────────────────
// Las pantallas se llaman como carpetas: "main/receta/completo/carnes". Entrar en una pantalla la enseña
// desde arriba; volver a la que la contiene la deja donde estaba. Devuelve a qué altura hay que ponerse.
export function sitioAlCambiar(memoria, de, a, y) {
  memoria[de] = y;
  return de.startsWith(a + "/") ? (memoria[a] || 0) : 0;
}

export function usarSitio(clave) {
  const m = React.useRef({ clave, memoria: {}, y: 0 });
  React.useEffect(() => {
    const f = () => { m.current.y = window.scrollY; };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  React.useLayoutEffect(() => {
    const s = m.current;
    if (s.clave === clave) return;
    const y = sitioAlCambiar(s.memoria, s.clave, clave, s.y);
    s.clave = clave; s.y = y;
    window.scrollTo(0, y);
  }, [clave]);
}
