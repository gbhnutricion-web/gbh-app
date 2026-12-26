// Escenas de celebración con el Bo de cada paciente (26-dic-2026).
// Cada una dura unos segundos, se salta con un toque y avisa al acabar (onFin).
// El sonido lo lanza quien la abre, dentro del gesto (en iPhone, si no, no suena).
import React, { useEffect, useRef, useState } from "react";
import { REDUCED_MOTION, Sheep, T, alpha, diasSemana } from "./App.jsx";
import { Atras } from "./atras.js";
import { Cofre3D } from "./Volumen.jsx";
import { gestoDiaPerfecto, reaccionRacha } from "./reaccionesBo.js";

export const FONDO_ESCENA = "radial-gradient(ellipse at 50% 38%, #1f5a35 0%, #113320 48%, #08170d 100%)";
const NUNITO = "'Nunito',sans-serif";

/* Avanza de fase en los segundos dados; con movimiento reducido empieza ya en la última. */
function usarFases(tiempos, fin, onFin) {
  const quieta = REDUCED_MOTION();
  const [fase, setFase] = useState(quieta ? tiempos.length : 0);
  const acaba = useRef(onFin); acaba.current = onFin;
  useEffect(() => {
    const ts = quieta ? [] : tiempos.map((s, i) => setTimeout(() => setFase(i + 1), s * 1000));
    if (fin) ts.push(setTimeout(() => acaba.current(), fin * 1000));
    return () => ts.forEach(clearTimeout);
  }, []);
  return [fase, quieta];
}

/* Número que sube contando hasta `hasta` cuando `ya` se cumple. */
export function Cuenta({ hasta, ya = true, dur = 650 }) {
  const quieta = REDUCED_MOTION();
  const [v, setV] = useState(quieta ? hasta : 0);
  useEffect(() => {
    if (!ya || quieta) return;
    let id, t0 = 0;
    const paso = (t) => {
      t0 = t0 || t;
      const p = Math.min(1, (t - t0) / dur);
      setV(Math.round(hasta * (1 - (1 - p) ** 3)));
      if (p < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [ya, hasta]);
  return v;
}

function Pantalla({ onFin, children, lang }) {
  const nace = useRef(Date.now());
  return (
    <div className="centro-col" role="status" onClick={() => { if (Date.now() - nace.current > 500) onFin(); }}
      style={{ position: "fixed", inset: 0, zIndex: 10000, background: FONDO_ESCENA, display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: "center", padding: "20px 22px", overflow: "hidden", cursor: "pointer", textAlign: "center", fontFamily: NUNITO,
        animation: REDUCED_MOTION() ? "none" : "escEntra 0.25s ease both" }}>
      <Atras cerrar={onFin} />
      <style>{`
        @keyframes escEntra{from{opacity:0}to{opacity:1}}
        @keyframes escSalta{0%{transform:scale(0.3) translateY(14px);opacity:0}60%{transform:scale(1.22) translateY(-5px);opacity:1}100%{transform:scale(1)}}
        @keyframes escSube{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}
        @keyframes escPrende{0%{transform:scale(0.72,0.55)}45%{transform:scale(1.1,1.25)}70%{transform:scale(0.97,0.95)}100%{transform:scale(1)}}
        @keyframes escVive{from{transform:scale(1,1) skewX(-1.6deg)}to{transform:scale(0.97,1.05) skewX(1.6deg)}}
      `}</style>
      {children}
      <div style={{ position: "absolute", bottom: "calc(" + (window.innerHeight < 620 ? 6 : 18) + "px + env(safe-area-inset-bottom, 0px))", fontSize: 12.5, fontWeight: 800, color: "rgba(255,255,255,0.42)" }}>
        {lang === "en" ? "Tap to continue" : "Toca para seguir"}
      </div>
    </div>
  );
}

const FUERA = "M100 6C108 42 150 62 162 112C176 172 146 226 100 226C54 226 24 176 36 120C42 92 58 82 62 54C74 62 82 74 84 88C98 66 104 36 100 6Z";
const DENTRO = "M102 96C108 122 134 134 134 170C134 202 120 218 100 218C78 218 64 202 66 176C68 156 80 150 82 134C90 140 94 146 95 154C102 138 105 118 102 96Z";
function Llama({ color, prendida, viva, w }) {
  const [a, b, c] = prendida ? color : ["#38513F", "#46604D", "#547059"];
  return (
    <svg viewBox="0 0 200 232" width={w} height={w * 1.16} aria-hidden="true" style={{ display: "block", overflow: "visible", transformOrigin: "50% 100%",
      animation: prendida && viva ? "escPrende 0.6s ease both" : "none" }}>
      <g style={{ transformOrigin: "100px 226px", animation: prendida && viva ? "escVive 0.55s ease-in-out infinite alternate" : "none" }}>
        <path d={FUERA} fill={a} />
        <path d={FUERA} fill={b} transform="translate(20 46) scale(0.8)" />
        <path d={DENTRO} fill={c} opacity="0.92" />
      </g>
    </svg>
  );
}

export function RachaEscena({ n, marcaHoy, logs, profile, bo, nombre, lang, onFin }) {
  const r = useRef(reaccionRacha(n)).current;
  const dias = useRef(diasSemana(logs, profile)).current;
  const [fase, quieta] = usarFases([0.7, 1.5], r.gesto === "apoteosis" ? 6.4 : 5.4, onFin);
  const en = lang === "en", prendida = fase >= 1;
  const lado = Math.min(190, window.innerHeight * 0.27);
  const texto = (en ? r.en : r.es).replace("{b}", nombre || "Bo").replace("{n}", n);
  return (
    <Pantalla onFin={onFin} lang={lang}>
      <div style={{ position: "relative", width: lado * 1.75, height: lado * 1.62, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: lado * 0.12, display: "flex", justifyContent: "center" }}>
          <Llama color={r.llama} prendida={prendida} viva={!quieta} w={lado * 1.32} />
        </div>
        <div style={{ position: "relative" }}>
          <Sheep estado="feliz" color={bo.color} equipados={bo.equipados} size={Math.round(lado * 0.86)} gesto={`espera,${r.gesto}`} />
        </div>
      </div>
      <div key={prendida ? "ya" : "antes"} style={{ fontSize: Math.min(104, lado * 0.56), fontWeight: 900, lineHeight: 1, marginTop: 14,
        color: prendida ? r.llama[1] : "#6F8A76", textShadow: "0 5px 0 rgba(0,0,0,0.35)",
        animation: prendida && !quieta ? "escSalta 0.55s cubic-bezier(0.34,1.4,0.64,1) both" : "none" }}>{prendida ? n : Math.max(0, n - 1)}</div>
      <div style={{ fontSize: 22, fontWeight: 900, color: prendida ? r.llama[1] : "#6F8A76", marginTop: 2 }}>
        {en ? "day streak" : ((prendida ? n : n - 1) === 1 ? "día de racha" : "días de racha")}
      </div>
      <div style={{ width: "100%", maxWidth: 340, marginTop: 18, padding: "13px 12px 12px", borderRadius: 18, border: "2px solid rgba(255,255,255,0.13)",
        background: "rgba(4,16,9,0.45)", boxSizing: "border-box" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {dias.map((d) => {
            const hecho = (d.esHoy && marcaHoy) ? fase >= 2 : d.reg;
            return (
              <div key={d.k} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 900, color: d.esHoy ? r.llama[1] : "rgba(255,255,255,0.5)" }}>{en ? "MTWTFSS"[dias.indexOf(d)] : d.lbl}</span>
                <div style={{ width: "100%", maxWidth: 34, aspectRatio: "1", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 15, boxSizing: "border-box", background: hecho ? r.llama[1] : "rgba(255,255,255,0.09)",
                  boxShadow: d.esHoy && !hecho ? `inset 0 0 0 2px ${alpha(r.llama[1], 0.7)}` : "none",
                  animation: d.esHoy && marcaHoy && hecho && !quieta ? "escSalta 0.5s ease both" : "none" }}>
                  {d.escudo ? "🛡️" : hecho ? (
                    <svg viewBox="0 0 24 24" width="62%" aria-hidden="true"><path d="M5 12.6l4.6 4.6L19 7.6" fill="none" stroke="#10301b" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  ) : d.pausa ? "🏖️" : ""}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 11, fontSize: 15.5, fontWeight: 800, color: T.t1, lineHeight: 1.35, opacity: prendida ? 1 : 0, transition: "opacity .3s" }}>{texto}</div>
      </div>
    </Pantalla>
  );
}

export function MisionEscena({ bo, lang, onFin }) {
  const [fase, quieta] = usarFases([0.5, 1.6], 5, onFin);
  const en = lang === "en";
  const lado = Math.min(170, window.innerHeight * 0.24);
  return (
    <Pantalla onFin={onFin} lang={lang}>
      <Sheep estado="feliz" color={bo.color} equipados={bo.equipados} size={Math.round(lado)} gesto={`espera,${gestoDiaPerfecto()}`} />
      <div style={{ fontSize: 32, fontWeight: 900, color: T.moneda, marginTop: 12, textShadow: "0 4px 0 rgba(0,0,0,0.3)" }}>{en ? "Perfect day!" : "¡Día perfecto!"}</div>
      <div style={{ fontSize: 15.5, fontWeight: 800, color: T.t1, marginTop: 4 }}>{en ? "All 4 missions done" : "Las 4 misiones, hechas"}</div>
      <div style={{ display: "flex", gap: 6, width: "100%", maxWidth: 260, marginTop: 14 }}>
        {[0, 1, 2, 3].map(i => (
          <div key={i} style={{ flex: 1, height: 14, borderRadius: 8, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
            <div style={{ height: "100%", borderRadius: 8, background: T.moneda, transformOrigin: "0 50%", transition: quieta ? "none" : "transform 0.45s ease-out",
              transform: `scaleX(${i < 3 || fase >= 1 ? 1 : 0})` }} />
          </div>
        ))}
      </div>
      <div style={{ height: 176, marginTop: 4, transform: "scale(0.86)", animation: "none" }}>
        <div style={{ animation: fase === 1 ? "chestShake 0.4s ease-in-out infinite" : "none" }}><Cofre3D metal="#F2B632" abierto={fase >= 2} /></div>
      </div>
      <div style={{ height: 44, display: "flex", gap: 18, alignItems: "center", fontSize: 30, fontWeight: 900 }}>
        {fase >= 2 && [["💎", 10, T.moneda], ["⚡", 20, T.xp]].map(([ic, v, c]) => (
          <span key={ic} style={{ color: c, animation: quieta ? "none" : "escSalta 0.5s ease both" }}>+<Cuenta hasta={v} /> {ic}</span>
        ))}
      </div>
    </Pantalla>
  );
}
