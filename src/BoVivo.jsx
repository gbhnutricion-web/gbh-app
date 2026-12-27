// Bo, la bolita de lana (26-dic-2026): dibujo vectorial con muelles, sin librerías.
// El motor (boBola.js) se genera desde el dibujo original; aquí solo se conecta con React.
//   · tamaños pequeños, `quieto` o movimiento reducido: un dibujo fijo, sin gasto
//   · fuera de la pantalla, o debajo de un juego abierto: en pausa
//   · `girable`: se le da vueltas con el dedo (y si son muchas, se marea)
//   · `gesto`: lo hace al aparecer y lo repite; "a,b" los encadena; `toque`: un gesto en cada toque
import React, { useEffect, useRef } from "react";
import { GESTOS_BO, crearBo } from "./boBola.js";

const HOY = () => new Date().toDateString();
const CLAVE = "gbh:bo_gira";
const AL_TOCAR = ["tocado", "saluda", "guino", "baila", "corazon", "pesas", "sorpresa", "come"];
const leer = () => { try { return localStorage.getItem(CLAVE) || ""; } catch { return ""; } };
const guardar = (v) => { try { localStorage.setItem(CLAVE, v); } catch { /* sin memoria */ } };

// Los juegos avisan al abrirse y al cerrarse: así no se gasta en un Bo tapado.
let jugando = 0;
export function pausaBos() {
  jugando++; window.dispatchEvent(new Event("gbh:bos"));
  return () => { jugando--; window.dispatchEvent(new Event("gbh:bos")); };
}

export function BoVivo({ estado = "feliz", equipados = [], lana, size = 200, quieto = false, girable = false, saluda = false, gesto = "", toque = false, giro = null }) {
  const caja = useRef(null), svg = useRef(null), e = useRef({ n: 0 }).current;
  const fijo = quieto || (size < 80 && !gesto);
  const ropa = equipados.join(",");

  useEffect(() => {
    const bo = e.bo = crearBo(svg.current, { estado, quieto: fijo, color: lana, ropa: equipados });
    e.lana = lana; e.ropa = ropa; e.estado = estado;
    if (fijo) return () => { bo.para(); e.bo = null; };
    let visto = true;
    const decide = () => (visto && !jugando ? bo.sigue() : bo.para());
    const ojo = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(l => { visto = l[l.length - 1].isIntersecting; decide(); }) : null;
    window.addEventListener("gbh:bos", decide);
    if (ojo) ojo.observe(caja.current);
    let t = 0;
    if (saluda && !gesto) t = setTimeout(() => {
      // Solo si se ve: con un aviso encima, se guarda para la próxima.
      const c = caja.current; if (!c || e.arrastrado || document.hidden) return;
      const r = c.getBoundingClientRect(), arriba = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const visto = leer();
      if (!arriba || !c.contains(arriba)) return;
      if (visto === "ya" || visto === HOY()) return bo.gesto("saluda");
      guardar(HOY());
      bo.impulso(8.5); t = setTimeout(() => bo.gesto("saluda"), 1500);     // enseña que se le puede dar la vuelta
    }, 1600);
    return () => { clearTimeout(t); window.removeEventListener("gbh:bos", decide); if (ojo) ojo.disconnect(); bo.para(); e.bo = null; };
  }, [fijo]);

  // Los gestos de una escena, uno detrás de otro; el último se repite dos veces más.
  useEffect(() => {
    if (!gesto || fijo) return;
    const lista = gesto.split(",");
    let i = 0, t = 0;
    const sigue = () => {
      if (!e.bo) return;
      const g = lista[Math.min(i, lista.length - 1)];
      e.bo.gesto(g);
      if (++i < lista.length + 2) t = setTimeout(sigue, (GESTOS_BO[g]?.t || 3) * 1000 + 350);
    };
    t = setTimeout(sigue, 200);
    return () => clearTimeout(t);
  }, [gesto, fijo]);

  useEffect(() => { if (e.bo && e.estado !== estado) { e.estado = estado; e.bo.estado(estado); } }, [estado]);
  useEffect(() => { if (e.bo && e.lana !== lana) { e.lana = lana; e.bo.color(lana); if (girable && !fijo) e.bo.gesto("tocado"); } }, [lana]);
  useEffect(() => { if (e.bo && e.ropa !== ropa) { e.ropa = ropa; e.bo.ropa(equipados); if (girable && !fijo) e.bo.gesto("guino"); } }, [ropa]);
  useEffect(() => { if (toque && e.bo && !fijo) e.bo.gesto(AL_TOCAR[e.n++ % AL_TOCAR.length]); }, [toque]);

  // Flechas de giro del editor: {n, v}, un empujón por cada n.
  useEffect(() => { if (!giro || !e.bo) return; if (fijo) e.bo.gira(giro.v / 7, .1); else e.bo.impulso(giro.v); }, [giro && giro.n]);

  const bajar = (ev) => {
    e.arrastrado = false;
    if (ev.button) return;
    e.id = ev.pointerId; e.x0 = e.x = ev.clientX; e.y0 = ev.clientY; e.t = ev.timeStamp;
  };
  const mover = (ev) => {
    if (e.id !== ev.pointerId || !e.bo) return;
    if (!e.arrastrado) {
      const dx = Math.abs(ev.clientX - e.x0);
      if (dx < 9 || dx < Math.abs(ev.clientY - e.y0)) return;          // la página se sigue desplazando
      e.arrastrado = true; e.x = ev.clientX; e.t = ev.timeStamp;
      try { caja.current.setPointerCapture(ev.pointerId); } catch { /* sigue sin captura */ }
      guardar("ya");
      e.bo.agarra();
      return;
    }
    e.bo.gira((ev.clientX - e.x) * 0.016, Math.max(1, ev.timeStamp - e.t) / 1000);
    e.x = ev.clientX; e.t = ev.timeStamp;
  };
  const soltar = (ev) => {
    if (e.id !== ev.pointerId) return;
    e.id = null;
    if (e.arrastrado && e.bo) { if (ev.timeStamp - e.t > 80) e.bo.agarra(); e.bo.suelta(); }
  };
  const dedo = girable ? {
    onPointerDown: bajar, onPointerMove: mover, onPointerUp: soltar, onPointerCancel: soltar,
    onClickCapture: ev => { if (e.arrastrado) { ev.stopPropagation(); e.arrastrado = false; } },
  } : {};

  // El dibujo deja aire para gorros y brazos: se pinta un 24 % mayor que su hueco.
  return (
    <div ref={caja} className={girable ? "sin-sel" : undefined} {...dedo}
      style={{ position: "relative", width: size, height: size, margin: "0 auto", ...(girable ? { touchAction: "pan-y", cursor: "grab" } : {}) }}>
      <svg ref={svg} aria-hidden="true" style={{ position: "absolute", left: "-12%", bottom: "-6%", width: "124%", height: "122%", overflow: "visible", pointerEvents: "none" }} />
    </div>
  );
}
