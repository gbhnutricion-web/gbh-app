// La pregunta del icono de la app: el que hay, el que se propone y dos botones. Sale al cerrar el editor de Bo
// (Android, o iPhone si ya volvió una vez al de siempre) y desde la galería de conjuntos para volver al de siempre.
import React, { useState } from "react";
import { T, alpha } from "./App.jsx";
import { Atras } from "./atras.js";
import { tx } from "./textosJuegoEn.js";
import { cambiarIcono, dibujoIcono, esAndroid } from "./iconoApp.js";

const CSS = `.icbo{animation:icbof .2s ease-out}.icbo .hoja{animation:icboh .32s cubic-bezier(.2,.9,.3,1.15)}.icbo .nuevo{animation:icbon .55s .12s cubic-bezier(.3,1.6,.5,1) both}
@keyframes icbof{from{opacity:0}}@keyframes icboh{from{opacity:0;transform:translateY(40px)}}@keyframes icbon{from{opacity:0;transform:scale(.5) rotate(-10deg)}}
.icbo button:active{transform:translateY(2px)}.icbo button:focus-visible{outline:3px solid #E0B94B;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.icbo,.icbo .hoja,.icbo .nuevo{animation:none}}`;
const boton = (fondo, sombra, color) => ({ width: "100%", minHeight: 52, padding: "12px 16px", border: "none", borderRadius: 16, background: fondo,
  color, boxShadow: `0 4px 0 ${sombra}`, fontFamily: "inherit", fontWeight: 900, fontSize: 17, cursor: "pointer" });

export default function IconoBo({ icono, actual, nombre, onCerrar }) {
  const [paso, setPaso] = useState("pregunta");
  const [espera, setEspera] = useState(false);
  const android = esAndroid();
  const fin = paso !== "pregunta";
  const cerrar = () => onCerrar(paso === "listo");
  const si = async () => {
    if (espera) return;
    setEspera(true);
    const bien = await cambiarIcono(icono);
    if (bien && !android) return onCerrar(true); // el iPhone ya lo anuncia él
    setPaso(bien ? "listo" : "fallo");
  };
  const titulo = paso === "listo" ? tx("¡Hecho!") : paso === "fallo" ? tx("No se ha podido cambiar. Tu icono sigue como estaba.")
    : icono ? tx("¿Ponemos a {n} así también en el icono de la app?", { n: nombre }) : tx("¿Volvemos al icono de siempre?");
  return (
    <div className="icbo" role="dialog" aria-modal="true" aria-label={tx("Icono de la app")}
      style={{ position: "fixed", inset: 0, zIndex: 9500, display: "flex", alignItems: "flex-end", justifyContent: "center",
        background: "rgba(3,9,4,.74)", padding: "16px 14px calc(18px + env(safe-area-inset-bottom))" }}>
      <style>{CSS}</style>
      <Atras cerrar={cerrar}/>
      <div className="hoja" style={{ width: "100%", maxWidth: 400, maxHeight: "100%", overflowY: "auto", boxSizing: "border-box", borderRadius: 28, padding: "26px 20px 22px", textAlign: "center",
        color: T.cr, background: "radial-gradient(120% 80% at 50% 0%,#1d5a33 0%,#123a20 45%,#0a2112 100%)", border: `1px solid ${alpha(T.au2, .35)}`, boxShadow: "0 24px 60px rgba(0,0,0,.55)" }}>
        <div aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginBottom: 20 }}>
          {!fin && <img src={dibujoIcono(actual)} alt="" width="58" height="58" style={{ borderRadius: "23%", opacity: .7 }}/>}
          {!fin && <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.au2} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>}
          <img className="nuevo" src={dibujoIcono(paso === "fallo" ? actual : icono)} alt="" width="128" height="128"
            style={{ borderRadius: "23%", boxShadow: `0 12px 28px rgba(0,0,0,.5),0 0 0 3px ${alpha(T.au2, .55)}` }}/>
        </div>
        <div aria-live="polite" style={{ fontWeight: 900, fontSize: 21, lineHeight: 1.25, textWrap: "balance" }}>{titulo}</div>
        {android && paso !== "fallo" && <div style={{ marginTop: 12, fontSize: 15, lineHeight: 1.45, color: alpha(T.cr, .86) }}>
          <div style={{ fontWeight: 800 }}>{tx("El icono cambiará en cuanto salgas de la app.")}</div>
          <div style={{ marginTop: 8 }}>{tx("En algunos móviles el acceso directo se quita de la pantalla de inicio. Si te pasa, vuelve a ponerlo desde la lista de aplicaciones.")}</div>
        </div>}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 22 }}>
          {fin ? <button onClick={cerrar} style={boton(`linear-gradient(180deg,${T.au2},${T.au1})`, T.au3, T.bg)}>{tx("Entendido")}</button> : <>
            <button onClick={si} disabled={espera} style={boton(`linear-gradient(180deg,${T.au2},${T.au1})`, T.au3, T.bg)}>{tx("Sí, cámbialo")}</button>
            <button onClick={cerrar} style={boton("rgba(255,255,255,.13)", "rgba(255,255,255,.07)", T.cr)}>{tx("Ahora no")}</button></>}
        </div>
      </div>
    </div>
  );
}
