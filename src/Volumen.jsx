// Volumen: la profundidad de la app (26-dic-2026). Sin librerías: transformaciones CSS y,
// para Bo, un lienzo pequeño. Regla de la casa: en reposo no cuesta nada — solo se dibuja
// mientras hay un dedo encima o durante la vuelta que se da una vez y se para.
import React, { useEffect, useRef } from "react";

const GROSOR = 8;          // píxeles del dibujo de 32×32
const CAPAS = 18;
const VUELTA = Math.PI * 2;

// El dibujo que ya está en pantalla, pasado a 32×32: así no hay un segundo Bo que mantener.
// De él salen también la espalda (sin cara: solo lana) y el lado
// (un solo color por fila, para que de canto no se vean rayas), con y sin la oreja.
// `sinRopa` son los tramos [x, y, ancho, color] de Bo sin accesorios: de ahí sale la lana
// que tapa la cara; tomada del dibujo vestido, un gorro o una flor se estiraban en rayas.
function copiarDibujo(svg, sinRopa) {
  const N = 32, nuevo = () => { const l = document.createElement("canvas"); l.width = l.height = N; return l; };
  const frente = nuevo(), f = frente.getContext("2d", { willReadFrequently: true });
  svg.querySelectorAll("rect").forEach(r => {
    f.fillStyle = r.getAttribute("fill");
    f.fillRect(+r.getAttribute("x"), +r.getAttribute("y"), +r.getAttribute("width"), 1);
  });
  const b = nuevo().getContext("2d", { willReadFrequently: true });
  sinRopa.forEach(([x, y, w, color]) => { b.fillStyle = color; b.fillRect(x, y, w, 1); });
  const px = f.getImageData(0, 0, N, N).data, pelo = b.getImageData(0, 0, N, N).data;
  const hacer = (color, luz) => {
    const l = nuevo(), g = l.getContext("2d"), im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) {
      let borde = 0;
      while (borde < N - 1 && !px[(y * N + borde) * 4 + 3]) borde++;
      for (let x = 0; x < N; x++) {
        const k = (y * N + x) * 4;
        if (!px[k + 3]) continue;
        let o = color(x, y, borde) * 4, de = px;
        if (o < 0) { o = -o; de = pelo; }
        for (let c = 0; c < 3; c++) im.data[k + c] = de[o + c] * luz;
        im.data[k + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return l;
  };
  // Donde está la cara, la lana de encima (fila 9), la de en medio y la de debajo (fila 26).
  // En negativo: se lee de Bo sin ropa.
  const cara = y => y > 10 && y < 27;
  const lana = (x, y) => -(y < 18 ? 9 * N + x : y < 22 ? 9 * N + Math.max(x, 20) : 26 * N + x);
  const fila = (x, y, borde) => cara(y) ? lana(8, y) : y * N + Math.min(borde + 2, 15);
  return {
    frente,
    espalda: hacer((x, y) => cara(y) && x > 5 && x < 26 ? lana(x, y) : y * N + x, 0.95),
    lado: hacer(fila, 0.8),
    oreja: hacer((x, y, borde) => y > 13 && y < 22 ? y * N + 3 : fila(x, y, borde), 0.8),
  };
}

function pintar(lienzo, { frente, espalda, lado, oreja }, giro) {
  const g = lienzo.getContext("2d"), W = lienzo.width, H = lienzo.height;
  const cos = Math.cos(giro), sen = Math.sin(giro), fondo = GROSOR * H / 32;
  g.clearRect(0, 0, W, H);
  g.imageSmoothingEnabled = false;
  const paso = fondo / (CAPAS - 1);
  // Píxeles enteros: con medios píxeles se veían rayas entre capa y capa.
  const ancho = Math.max(Math.round(Math.abs(cos) * H), Math.ceil(paso) + 2);
  const canto = Math.abs(cos) < 0.12;                    // de lado del todo: una sola columna
  for (let i = 0; i < CAPAS; i++) {                       // de la capa más lejana a la más cercana
    const z = (cos >= 0 ? -fondo / 2 + i * paso : fondo / 2 - i * paso);
    const x = Math.round(W / 2 + z * sen);
    g.save();
    g.translate(x, 0);
    g.scale(cos >= 0 ? 1 : -1, 1);
    const cara = i === CAPAS - 1 && !canto;
    g.drawImage(cara ? (cos > 0 ? frente : espalda) : i > 4 && i < CAPAS - 5 ? oreja : lado, canto ? 11 : 0, 0, canto ? 1 : 32, 32, -Math.round(ancho / 2), 0, ancho, H);
    g.restore();
  }
}

const HOY = () => new Date().toDateString();
const CLAVE = "gbh:bo_gira";

/* Envuelve a la oveja: arrastrar en horizontal la gira; al soltar, sigue el impulso y vuelve
   de frente. El toque y el desplazamiento vertical de la página quedan como estaban.
   `saluda`: da una vuelta sola una vez al día hasta que la persona la gira con el dedo. */
export function GiraBo({ size = 200, sinRopa, quieto = false, saluda = false, children }) {
  const caja = useRef(null), dibujo = useRef(null), lienzo = useRef(null), e = useRef({}).current;

  const empezar = () => {
    const svg = dibujo.current && dibujo.current.querySelector("svg");
    if (!svg || !lienzo.current) return false;
    e.copia = copiarDibujo(svg, sinRopa());
    const d = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.current.width = Math.round(size * 1.2 * d);
    lienzo.current.height = Math.round(size * d);
    lienzo.current.style.display = "block";
    svg.style.visibility = "hidden";
    e.svg = svg;
    return true;
  };
  const terminar = () => {
    cancelAnimationFrame(e.raf); e.raf = 0; e.giro = 0; e.vel = 0;
    if (e.svg) e.svg.style.visibility = "";
    if (lienzo.current) { lienzo.current.style.display = "none"; lienzo.current.width = lienzo.current.height = 0; }
    e.svg = e.copia = null;
  };
  const dibujar = () => { if (e.copia && lienzo.current) pintar(lienzo.current, e.copia, e.giro); };

  // Del giro actual al frente más cercano según el impulso, frenando.
  const volver = (destino, ms) => {
    const desde = e.giro, t0 = performance.now();
    const paso = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / ms)), k = 1 - Math.pow(1 - p, 3);
      e.giro = desde + (destino - desde) * k;
      if (p >= 1) return terminar();
      dibujar();
      e.raf = requestAnimationFrame(paso);
    };
    cancelAnimationFrame(e.raf);
    e.raf = requestAnimationFrame(paso);
  };

  useEffect(() => {
    let t = 0;
    if (saluda && !quieto) {
      let visto = ""; try { visto = localStorage.getItem(CLAVE) || ""; } catch { /* sin memoria */ }
      if (visto !== "ya" && visto !== HOY()) t = setTimeout(() => {
        const c = caja.current; if (!c || e.svg || document.hidden) return;
        // Solo si se ve: con un aviso encima, se guarda para la próxima.
        const r = c.getBoundingClientRect(), arriba = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!arriba || !c.contains(arriba) || !empezar()) return;
        try { localStorage.setItem(CLAVE, HOY()); } catch { /* sin memoria */ }
        e.giro = 0; dibujar(); volver(VUELTA, 1100);
      }, 1600);
    }
    return () => { clearTimeout(t); terminar(); };
  }, []);

  const bajar = (ev) => {
    e.arrastrado = false;
    if (ev.button) return;
    e.id = ev.pointerId; e.x0 = e.x = ev.clientX; e.y0 = ev.clientY; e.t = ev.timeStamp;
  };
  const mover = (ev) => {
    if (e.id !== ev.pointerId) return;
    if (!e.arrastrado) {
      const dx = Math.abs(ev.clientX - e.x0);
      if (dx < 9 || dx < Math.abs(ev.clientY - e.y0)) return;
      cancelAnimationFrame(e.raf); e.raf = 0;
      if (!e.svg) { if (!empezar()) return; e.giro = 0; }
      e.arrastrado = true; e.vel = 0; e.x = ev.clientX; e.t = ev.timeStamp;
      try { caja.current.setPointerCapture(ev.pointerId); } catch { /* sigue sin captura */ }
      try { localStorage.setItem(CLAVE, "ya"); } catch { /* sin memoria */ }
      dibujar();
      return;
    }
    const d = (ev.clientX - e.x) * 0.016, dt = Math.max(1, ev.timeStamp - e.t);
    e.giro += d; e.vel = 0.6 * (d / dt) + 0.4 * e.vel; e.x = ev.clientX; e.t = ev.timeStamp;
    if (!e.raf) e.raf = requestAnimationFrame(() => { e.raf = 0; dibujar(); });   // un dibujo por fotograma
  };
  const soltar = (ev) => {
    if (e.id !== ev.pointerId) return;
    e.id = null;
    if (!e.arrastrado || !e.svg) return;
    if (quieto) return terminar();
    const impulso = ev.timeStamp - e.t > 80 ? 0 : Math.max(-9, Math.min(9, e.vel * 380));
    const destino = Math.round((e.giro + impulso) / VUELTA) * VUELTA;
    volver(destino, 420 + Math.min(900, Math.abs(destino - e.giro) * 130));
  };

  return (
    <div ref={caja} className="sin-sel" onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}
      onClickCapture={ev => { if (e.arrastrado) { ev.stopPropagation(); e.arrastrado = false; } }}
      style={{ position: "relative", width: size, height: size, touchAction: "pan-y", cursor: "grab" }}>
      <div ref={dibujo}>{children}</div>
      <canvas ref={lienzo} aria-hidden="true" width={0} height={0}
        style={{ display: "none", position: "absolute", top: 0, left: "-10%", width: "120%", height: "100%", pointerEvents: "none" }} />
    </div>
  );
}

const abs = (o) => ({ position: "absolute", ...o });

/* Cofre de verdad: caja y tapa con sus caras. `metal` es el color del rango. */
export function Cofre3D({ metal, abierto }) {
  const A = 132, P = 88, H = 62, L = 30;                 // ancho, fondo, alto de la caja y de la tapa
  const cara = (w, h, tf, sombra, extra) => (
    <div style={abs({ width: w, height: h, left: "50%", top: "50%", marginLeft: -w / 2, marginTop: -h / 2, transform: tf,
      boxSizing: "border-box", border: `7px solid ${metal}`, borderRadius: 4,
      background: "repeating-linear-gradient(90deg,#8A5527 0 20px,#74451D 20px 22px)", ...extra })}>
      <i style={abs({ inset: -7, background: `rgba(0,0,0,${sombra})`, borderRadius: 4 })} />
    </div>
  );
  return (
    <div style={{ perspective: 700, width: 220, height: 190, position: "relative" }}>
      <div className={abierto ? "cofre-luz" : ""} style={abs({ inset: -50, opacity: 0,
        background: "radial-gradient(circle,rgba(255,232,150,0.95) 0%,rgba(255,200,60,0.4) 32%,transparent 66%)" })} />
      <div style={abs({ left: "50%", top: "62%", width: 0, height: 0, transformStyle: "preserve-3d", transform: "rotateX(-24deg) rotateY(-30deg)" })}>
        {cara(A, H, `translateZ(${-P / 2}px)`, 0.6)}
        {cara(A, P, `translateY(${H / 2 - 1}px) rotateX(90deg)`, 0.7)}
        {cara(P, H, `translateX(${-A / 2}px) rotateY(-90deg)`, 0.5)}
        {/* El brillo de dentro */}
        <div style={abs({ width: A - 12, height: P - 12, left: -(A - 12) / 2, top: -(P - 12) / 2, transform: `translateY(${-H / 2 + 14}px) rotateX(90deg)`,
          background: "radial-gradient(circle,#FFF6C8,#FFC83D 70%)" })} />
        {cara(P, H, `translateX(${A / 2}px) rotateY(90deg)`, 0.34)}
        {cara(A, H, `translateZ(${P / 2}px)`, 0)}
        <div style={abs({ left: 0, top: -H / 2, width: 0, height: 0, transformStyle: "preserve-3d", transformOrigin: `0 0 ${-P / 2}px`,
          transform: `rotateX(${abierto ? 112 : 0}deg)`, transition: "transform 0.55s cubic-bezier(0.34,1.4,0.64,1)" })}>
          {cara(A, L, `translateY(${-L / 2}px) translateZ(${-P / 2}px)`, 0.5)}
          {cara(P, L, `translateY(${-L / 2}px) translateX(${-A / 2}px) rotateY(-90deg)`, 0.45)}
          {cara(P, L, `translateY(${-L / 2}px) translateX(${A / 2}px) rotateY(90deg)`, 0.3)}
          {cara(A, P, `translateY(${-L}px) rotateX(90deg)`, 0, { filter: "brightness(1.15)" })}
          {cara(A, L, `translateY(${-L / 2}px) translateZ(${P / 2}px)`, 0)}
          <div style={abs({ width: 24, height: 28, left: -12, top: -14, transform: `translateZ(${P / 2 + 3}px)`, borderRadius: 6,
            background: metal, boxShadow: "inset 0 0 0 3px rgba(0,0,0,0.3)" })} />
        </div>
      </div>
    </div>
  );
}

/* Moneda con canto: da una vuelta al aparecer y se queda quieta de frente. */
export function Moneda3D({ size = 132, quieta = false, children }) {
  const G = 12, N = 7;
  const disco = (z, fondo, extra) => (
    <div key={z} style={abs({ inset: 0, borderRadius: "50%", background: fondo, transform: `translateZ(${z}px)`, ...extra })} />
  );
  return (
    <div style={{ perspective: 800, width: size, height: size }}>
      <div className={quieta ? "" : "moneda-gira"} style={{ position: "relative", width: size, height: size, transformStyle: "preserve-3d" }}>
        <div style={abs({ left: (size - G) / 2, top: 0, width: G, height: size, background: "#A87414", transform: "rotateY(90deg)" })} />
        {Array.from({ length: N }, (_, i) => disco(-G / 2 + i * G / (N - 1), i % 2 ? "#A87414" : "#C08A1C"))}
        {disco(-G / 2 - 0.6, "radial-gradient(circle,#E9B93A 58%,#FFDF7A 60% 66%,#D9A324 68%)")}
        <div style={abs({ inset: 0, borderRadius: "50%", transform: `translateZ(${G / 2 + 0.6}px)`, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden",
          background: "linear-gradient(135deg,rgba(255,255,255,0.45),transparent 42%),radial-gradient(circle,#F2C445 58%,#FFE48A 60% 66%,#DDA728 68%)",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.46, lineHeight: 1 })}>{children}</div>
      </div>
    </div>
  );
}
