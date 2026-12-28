// ═══ ⬆️ AVISO DE VERSIÓN NUEVA en las apps de tienda (PEND-2026-387, preparado el 18-oct-2026) ═══════════
// Solo pinta: la decisión es de src/avisoVersion.js. App.jsx lo monta encima de la barra de pestañas con la
// plataforma del contenedor ('ios' · 'android' · 'web'); en la web devuelve null sin leer nada. No bloquea:
// se cierra con ✕ y vuelve en la siguiente apertura mientras la versión del paquete siga por debajo de la mínima.
import React, { useEffect, useState } from "react";
import { comprobarAviso, RUTA_MINIMA } from "./avisoVersion";

// Alemán y francés: desde el inglés, en src/i18n/de.js y fr.js.
const TXT = {
  es: { tit: "Hay una versión nueva de la app", boton: "Actualizar", cerrar: "Cerrar",
        ios: "Actualízala en la App Store para tener las novedades y que tus cambios se guarden bien.",
        android: "Actualízala en Google Play para tener las novedades y que tus cambios se guarden bien." },
  en: { tit: "A new version of the app is available", boton: "Update", cerrar: "Close",
        ios: "Update it in the App Store to get what's new and keep your changes saved correctly.",
        android: "Update it in Google Play to get what's new and keep your changes saved correctly." },
};

export async function leerSwDelPaquete() {
  const r = await fetch("/sw.js", { cache: "no-store" });
  return r && r.ok ? r.text() : "";
}

export function AvisoVersion({ plataforma, sbReq, lang, T, leerSw = leerSwDelPaquete }) {
  const [aviso, setAviso] = useState(null);
  const [cerrado, setCerrado] = useState(false);
  useEffect(() => {
    let vivo = true;
    comprobarAviso({ plataforma, leerSw, leerFila: () => sbReq("GET", RUTA_MINIMA) })
      .then((a) => { if (vivo) setAviso(a); })
      .catch(() => {});
    return () => { vivo = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plataforma]);
  if (!aviso || cerrado) return null;
  const x = TXT[lang === "en" ? "en" : "es"];
  const cuerpo = aviso.texto || x[aviso.plataforma];
  return (
    <div role="status" style={{
      position: "fixed", left: 12, right: 12, bottom: "calc(86px + env(safe-area-inset-bottom, 0px))", zIndex: 101, maxWidth: 396, margin: "0 auto",
      background: T.bgCard, border: `2px solid ${T.au1}`, borderRadius: 18, padding: "12px 12px 12px 14px",
      boxShadow: "0 6px 0 rgba(0,0,0,0.35)", display: "flex", alignItems: "center", gap: 10,
    }}>
      <div aria-hidden="true" style={{ fontSize: 26, flexShrink: 0 }}>⬆️</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 900, fontSize: 14, color: T.t1, fontFamily: "'Nunito',sans-serif", lineHeight: 1.25 }}>{x.tit}</div>
        <div style={{ fontSize: 12, color: T.t2, fontFamily: "'DM Sans',sans-serif", lineHeight: 1.4, marginTop: 2 }}>{cuerpo}</div>
      </div>
      <button onClick={() => window.open(aviso.enlace, "_blank", "noopener")} style={{
        background: `linear-gradient(135deg,${T.au1},${T.au2})`, border: "none", borderRadius: 14, padding: "10px 12px",
        color: "#1A1000", fontWeight: 900, fontSize: 13, cursor: "pointer", flexShrink: 0, fontFamily: "'Nunito',sans-serif",
        boxShadow: `0 4px 0 ${T.au3}`,
      }}>{x.boton}</button>
      <button aria-label={x.cerrar} onClick={() => setCerrado(true)} style={{
        background: "transparent", border: "none", color: T.t2, fontSize: 18, cursor: "pointer", padding: "4px 2px", flexShrink: 0,
      }}>✕</button>
    </div>
  );
}
