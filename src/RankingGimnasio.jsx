import React, { useState } from "react";
import CodigoGimnasio from "./CodigoGimnasio.jsx";
import { textoInvitarGimnasio } from "./gimnasios.js";
import { cadena } from "./i18n/capa.js";

// 🏋️ Ranking por gimnasio (24-dic-2026). Las tablas son las mismas del ranking global (App.jsx); aquí viven
// las dos pestañas de arriba y lo que se ve cuando no hay tabla que enseñar.
export function AmbitoRanking({ ambito, elegir, lang, T }) {
  const en = lang === "en";
  return (
    <div role="tablist" style={{ display: "flex", gap: 20, justifyContent: "center", marginBottom: 14, borderBottom: `1.5px solid ${T.bW}` }}>
      {[["global", "🌍 Global"], ["gym", `🏋\uFE0F ${en ? "My gym" : "Mi gimnasio"}`]].map(([k, txt]) => (
        <button key={k} role="tab" aria-selected={ambito === k} onClick={() => elegir(k)} style={{
          background: "none", border: "none", cursor: "pointer", padding: "10px 8px", marginBottom: -1.5, whiteSpace: "nowrap",
          borderBottom: `3px solid ${ambito === k ? T.au1 : "transparent"}`, color: ambito === k ? T.wh : T.t2,
          fontWeight: ambito === k ? 900 : 700, fontSize: 15, fontFamily: "'Nunito',sans-serif" }}>{txt}</button>
      ))}
    </div>
  );
}

const caja = (T) => ({ textAlign: "center", padding: "24px 20px", background: T.bgWood, borderRadius: 22, border: `2px solid ${T.bW}` });
const letra = (T) => ({ fontSize: 14, color: T.t2, fontFamily: "'DM Sans',sans-serif", lineHeight: 1.5 });
const boton = (T) => ({ background: `linear-gradient(135deg,${T.g1},${T.g2})`, border: "none", borderRadius: 14, padding: "12px 20px", color: T.t1,
  fontWeight: 900, fontSize: 14, fontFamily: "'Nunito',sans-serif", cursor: "pointer", marginTop: 14 });

export function SinGimnasio({ id, lang, T, rpc, leer, guardar, alUnirse }) {
  const en = lang === "en";
  const [copiado, setCopiado] = useState(false);
  const texto = cadena(textoInvitarGimnasio(en));
  const invitar = async () => {
    try { if (navigator.share) { await navigator.share({ text: texto }); return; } }
    catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2200); } catch { /* sin portapapeles */ }
  };
  return (
    <div style={caja(T)}>
      <div style={{ fontSize: 34, marginBottom: 6 }}>{"🏋\uFE0F"}</div>
      <div style={{ fontSize: 16, fontWeight: 900, color: T.t1, marginBottom: 8 }}>
        {en ? "You’re not in any gym yet" : "Actualmente no estás afiliado a ningún gimnasio"}</div>
      <div style={letra(T)}>{en
        ? "Ask the owner of your gym for the membership code, or invite your gym to join the app, to get your own ranking with the people signed up there."
        : "Pídele al dueño de tu gimnasio que te pase el código de afiliación, o invita a tu gimnasio a que se inscriba en la aplicación, para tener un ranking personalizado con las personas inscritas."}</div>
      <div style={{ textAlign: "left", marginTop: 10 }}>
        <CodigoGimnasio id={id} lang={lang} T={T} rpc={rpc} leer={leer} guardar={guardar} alUnirse={alUnirse} />
      </div>
      <button onClick={invitar} style={boton(T)}>{copiado ? (en ? "Copied" : "Copiado") : (en ? "Invite my gym" : "Invitar a mi gimnasio")}</button>
    </div>
  );
}

export function SinRedGimnasio({ lang, T, reintentar }) {
  const en = lang === "en";
  return (
    <div style={caja(T)} role="alert">
      <div style={letra(T)}>{en ? "We couldn’t load your gym’s ranking." : "No hemos podido cargar el ranking de tu gimnasio."}</div>
      <button onClick={reintentar} style={boton(T)}>{en ? "Try again" : "Reintentar"}</button>
    </div>
  );
}

// Con una sola persona la tabla no dice nada: se explica cómo se llena.
export function PocosEnGimnasio({ lang, T, dueno }) {
  const en = lang === "en";
  return (
    <div style={{ ...letra(T), textAlign: "center", margin: "14px 8px 0" }}>{dueno
      ? (en ? "No members have joined yet. Share your link from Members." : "Todavía no se ha apuntado ningún socio. Comparte tu enlace desde Afiliados.")
      : (en ? "You’re the first one from your gym. Tell the others to ask for the code there." : "De momento solo estás tú. Diles a tus compañeros que pidan el código en el gimnasio.")}</div>
  );
}
