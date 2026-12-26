// Volumen: la profundidad de la app (26-dic-2026). Sin librerías: transformaciones CSS.
// Bo no está aquí: es BoVivo.jsx.
import React from "react";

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
