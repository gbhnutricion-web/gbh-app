// El consejo de tu oveja, en pantalla (24-dic-2026). Qué consejo toca y cuándo: src/consejosBo.js.
// Al cerrarlo —con cualquiera de los dos botones— no vuelve a salir nunca.
import React from "react";
import { createPortal } from "react-dom";
import { T, alpha, Sheep, REDUCED_MOTION } from "./App.jsx";
import { Atras } from "./atras.js";
import { gestoConsejo } from "./reaccionesBo.js";

export function ConsejoBo({ consejo, bo, lang, onIr, onCerrar }) {
  const nacido = React.useRef(Date.now());
  const hecho = React.useRef(false);
  const en = lang === "en";
  // Sale sin que nadie lo pida: un dedo que ya iba a tocar otra cosa no puede cerrarlo sin leerlo.
  const una = (f) => () => { if (hecho.current || Date.now() - nacido.current < 600) return; hecho.current = true; f(); };
  const boton = { width: "100%", minHeight: 54, borderRadius: 16, fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 17, cursor: "pointer", padding: "10px 14px" };
  const primario = { ...boton, border: "none", background: T.g1, color: "#06140A" };
  const secundario = { ...boton, border: `2px solid ${alpha(T.wh, 0.3)}`, background: "transparent", color: T.wh, marginTop: 10 };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="consejo-bo-titulo" data-consejo-bo={consejo.id}
      style={{ position: "fixed", inset: 0, zIndex: 2500, background: "rgba(6,20,9,0.9)", display: "flex", overflowY: "auto",
        padding: "calc(20px + env(safe-area-inset-top,0px)) 20px calc(20px + env(safe-area-inset-bottom,0px))", boxSizing: "border-box" }}><Atras cerrar={onCerrar}/>
      <div style={{ margin: "auto", width: "100%", maxWidth: 350, boxSizing: "border-box", textAlign: "center", background: "linear-gradient(180deg,#1d3a14,#142a0e)",
        border: `2px solid ${T.g1}`, borderRadius: 24, padding: "22px 20px 20px", animation: REDUCED_MOTION() ? "none" : "scaleIn 0.3s" }}>
        <div style={{ position: "relative", width: 132, margin: "0 auto" }}>
          <Sheep estado="feliz" equipados={bo.equipados} color={bo.color} size={132} gesto={gestoConsejo(consejo.id)} />
          <span aria-hidden="true" style={{ position: "absolute", right: -14, bottom: 4, width: 46, height: 46, borderRadius: 23, background: T.wh, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, lineHeight: 1 }}>{consejo.icono}</span>
        </div>
        <h2 id="consejo-bo-titulo" style={{ margin: "14px 0 8px", fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 23, lineHeight: 1.2, color: T.wh, textWrap: "balance" }}>{consejo.titulo}</h2>
        <p style={{ margin: "0 0 20px", fontFamily: "'DM Sans',sans-serif", fontSize: 15.5, lineHeight: 1.5, color: T.t2, textWrap: "pretty" }}>{consejo.cuerpo}</p>
        {consejo.boton && <button type="button" onClick={una(() => onIr(consejo))} style={primario}>{consejo.boton}</button>}
        <button type="button" onClick={una(() => onCerrar(consejo))} style={consejo.boton ? secundario : primario}>{en ? "Got it" : "Entendido"}</button>
      </div>
    </div>, document.body);
}
