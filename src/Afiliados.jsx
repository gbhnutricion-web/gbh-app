import React, { useState } from "react";
import { CORREO_GBH, correoAmpliar, cuentasPanel, enlaceSocios } from "./gimnasios.js";
import { cadena } from "./i18n/capa.js";
import Plazas from "./Plazas.jsx";

// 🏋️ Afiliados · panel del dueño de un gimnasio (MAESTRO-2026-1944). Solo para quien está en
// gbh_gimnasio_duenos. Aquí solo recuentos; en el ranking del gimnasio sí sale el nombre de pila, nunca el peso.
export default function Afiliados({ panel, lang, T, sfx, api, ponPrecio, recargar, nativo, vuelta }) {
  const en = lang === "en";
  const [copiado, setCopiado] = useState(false);
  const c = cuentasPanel(panel);
  const url = enlaceSocios(panel.enlace);
  const caja = { background: T.bgCard, border: `2px solid ${T.bG}`, borderRadius: 20, padding: 20, marginBottom: 14 };
  const nota = { color: T.t2, fontSize: 14, lineHeight: 1.45, margin: "8px 0 0" };
  const boton = { display: "block", width: "100%", boxSizing: "border-box", textAlign: "center", textDecoration: "none", padding: "14px 16px",
    borderRadius: 14, border: "none", background: T.cta1, color: T.bg, fontWeight: 900, fontSize: 16, fontFamily: "'Nunito',sans-serif", cursor: "pointer" };
  const compartir = async () => {
    sfx && sfx("tap");
    const text = cadena(en ? `${panel.gimnasio} invites you to GBH Nutrition (Growth Builds Habits), your weekly meal plan: ${url}\nIf you sign up in the app, enter this code: ${panel.enlace}`
      : `${panel.gimnasio} te invita a GBH Nutrición, tu programación semanal de comidas: ${url}\nSi te registras en la app, escribe este código: ${panel.enlace}`);
    try { if (navigator.share) { await navigator.share({ text }); return; } }
    catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); setCopiado(true); setTimeout(() => setCopiado(false), 2200); } catch { /* el enlace está a la vista */ }
  };
  return (
    <div style={{ color: T.t1, fontFamily: "'Nunito',sans-serif", padding: "4px 0 24px" }}>
      <h2 style={{ fontSize: 24, fontWeight: 900, margin: "0 0 14px" }}>{"🏋\uFE0F"} {panel.gimnasio}</h2>

      {panel.plazas && <Plazas panel={panel} en={en} T={T} api={api} ponPrecio={ponPrecio} recargar={recargar} nativo={nativo} vuelta={vuelta} caja={caja} nota={nota} boton={boton} />}

      <div style={caja}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontWeight: 800 }}>{en ? "Members signed up" : "Socios dados de alta"}</span>
          <span style={{ fontSize: 26, fontWeight: 900, whiteSpace: "nowrap" }}>{c.altas} <span style={{ fontSize: 16, color: T.t2 }}>/ {c.objetivo}</span></span>
        </div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={c.objetivo} aria-valuenow={Math.min(c.altas, c.objetivo)}
          aria-label={en ? "Members signed up" : "Socios dados de alta"}
          style={{ height: 18, borderRadius: 9, background: T.bg, overflow: "hidden", marginTop: 10 }}>
          <div style={{ height: "100%", width: `${c.pct}%`, borderRadius: 9, background: c.faltan ? T.g2 : T.au1, transition: "width 0.5s" }} />
        </div>
        <p style={nota}>{c.faltan
          ? (en ? `${c.faltan} to go to reach your goal of ${c.objetivo}.` : `${c.faltan === 1 ? "Te falta 1" : `Te faltan ${c.faltan}`} para llegar a ${c.objetivo}.`)
          : (en ? "You’ve reached your goal." : "Has llegado a tu objetivo.")}</p>
        {!c.faltan && <a href={correoAmpliar(panel, en, cadena)} style={{ ...boton, marginTop: 14 }}>{en ? "Get more sign-ups" : "Ampliar inscripciones"}</a>}
        {!c.faltan && <p style={nota}>{en ? "Or write to us at " : "O escríbenos a "}<span style={{ userSelect: "all", wordBreak: "break-all" }}>{CORREO_GBH}</span></p>}
      </div>

      <div style={caja}>
        <div style={{ fontWeight: 800 }}>{en ? "Your income" : "Tus ingresos"}</div>
        <div style={{ fontSize: 34, fontWeight: 900, color: T.au1 }}>{c.ingresos} <span style={{ fontSize: 16, color: T.t2 }}>{en ? "a month" : "al mes"}</span></div>
        <p style={nota}>{en ? `${c.dePago} subscribed × ${c.comision}.${c.dePago < c.objetivo ? ` With ${c.objetivo} subscribed it would be ${c.ingresosObjetivo} a month.` : ""}`
          : `${c.dePago} ${c.dePago === 1 ? "suscrito" : "suscritos"} × ${c.comision}.${c.dePago < c.objetivo ? ` Con ${c.objetivo} suscritos serían ${c.ingresosObjetivo} al mes.` : ""}`}</p>
        <p style={nota}>{en ? "Members count once they pay for the Standard plan, not during the trial. Anyone who was already with GBH counts as a member but adds no income." : "Un socio suma cuando paga la suscripción Estándar, no durante la prueba. Quien ya era cliente de GBH cuenta como socio, pero no genera ingresos."}</p>
      </div>

      <div style={caja}>
        <div style={{ fontWeight: 800 }}>{panel.plazas ? (en ? "Or invite without buying places" : "O invita sin comprar plazas") : (en ? "Invite your members" : "Invita a tus socios")}</div>
        <p style={{ ...nota, color: T.t1, fontSize: 13, wordBreak: "break-all", userSelect: "all" }}>{url}</p>
        <p style={nota}>{en ? "Code to enter in the app" : "Código para escribir en la app"}</p>
        <p style={{ fontSize: 22, fontWeight: 900, letterSpacing: "0.04em", margin: "2px 0 0", userSelect: "all" }}>{panel.enlace}</p>
        <button onClick={compartir} style={{ ...boton, marginTop: 14, ...(c.faltan ? {} : { background: "none", border: `2px solid ${T.au1}`, color: T.au1 }) }}>
          {copiado ? (en ? "Copied" : "Copiado") : (en ? "Share link and code" : "Compartir enlace y código")}</button>
        <p style={nota}>{en ? "In Progress › Ranking › My gym you see your members’ first name, streak and game points. Never their weight or what they log." : "En Progreso › Ranking › Mi gimnasio ves el nombre de pila, la racha y los puntos de juego de tus socios. Nunca su peso ni lo que registran."}</p>
      </div>
    </div>
  );
}
