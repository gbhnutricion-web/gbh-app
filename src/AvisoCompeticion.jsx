/** @jsxImportSource gbh-i18n-kg */
// 🏆 El aviso de la competición al abrir Inicio (29-dic-2026): a dos semanas propone la Descarga y al día siguiente, volver.
// Qué toca lo decide competicion.js; aquí nada cambia sin su «sí», y lo que cambia lo escribe gbh_compe_responder.
import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Sheep, T, alpha, GBH_WHATSAPP } from "./App.jsx";
import { Atras } from "./atras.js";
import { fechaLarga, kilos } from "./ProximaCompeticion.jsx";

/** Qué dice cada aviso. si/no: {t: rótulo, a: acción}. Acciones de la base: si · no · volver · semana · cerrar. Las demás solo navegan. */
export function guion(a, en) {
  const kg = (n) => `${kilos(n, en)} kg`, activar = a.modo === "activar";
  const cuanto = a.dias === 14 ? (en ? "Two weeks to your competition!" : "¡Quedan 2 semanas para competir!") : (en ? `${a.dias} days to your competition!` : `¡Quedan ${a.dias} días para competir!`);
  const pesos = [[en ? "Your weight" : "Tu peso", a.peso == null ? "—" : kg(a.peso)], [en ? "Your limit" : "Tu límite", kg(a.limite)]];
  const nutri = { t: en ? "Message my nutritionist" : "Escribir a mi nutricionista", a: "nutricionista" };
  const vale = { t: en ? "Got it" : "Entendido", a: "no" };
  if (a.tipo === "pesate") return { gesto: "bascula", titulo: cuanto, datos: null, pregunta: en ? "Step on the scale first" : "Primero, pésate", nota: en ? "With today’s weight we’ll tell you whether you’ll make your category." : "Con tu peso de hoy te diremos si llegas a tu categoría.",
    si: { t: en ? "Log my weight" : "Registrar mi peso", a: "peso" }, no: { t: en ? "Later" : "Más tarde", a: "luego" }, cerrar: "luego" };
  if (a.tipo === "enpeso") return { gesto: "flexiona", titulo: en ? "You’re already at your weight!" : "¡Ya estás en tu peso!", datos: pesos, pregunta: en ? "Stick with your usual plan" : "Sigue con tu programación de siempre",
    nota: en ? "You don’t need to lose any more. That way you’ll arrive with all your energy." : "No necesitas bajar más. Así llegas con toda la energía.",
    si: { t: en ? "Keep my plan" : "Seguir con la mía", a: "no" }, no: activar ? { t: en ? "I’d rather have the Weigh-in plan" : "Prefiero la Descarga", a: "si" } : null, cerrar: "no" };
  if (a.tipo === "lejos") return { gesto: "sorpresa", titulo: en ? "This category is a long way off" : "Esta categoría te queda lejos", datos: [[en ? "To lose" : "Te sobran", kg(a.sobran)], [en ? "Healthy maximum" : "Máximo sano", kg(a.maxHasta)]],
    pregunta: en ? "Shall we change category?" : "¿Cambiamos de categoría?", nota: en ? "Losing it faster would cost you strength. Don’t skip meals or stop drinking to make weight." : "Bajar más rápido te quitaría fuerza. No te saltes comidas ni dejes de beber para dar el peso.",
    si: { t: en ? "Change category" : "Cambiar de categoría", a: "categoria" }, no: a.modo === "plan" ? { t: en ? "Keep this one" : "Seguir con esta", a: "no" } : nutri, cerrar: "no" };
  if (a.tipo === "descarga") {
    if (activar) return { gesto: "bascula", titulo: cuanto, datos: pesos, pregunta: en ? "Switch to your Weigh-in plan?" : "¿Pasamos a tu programación de Descarga?",
      nota: en ? "Light dishes with no added salt, with your same calories. Afterwards we’ll suggest going back to yours." : "Platos ligeros y sin sal añadida, con tus mismas calorías. Al terminar te propondremos volver a la tuya.",
      si: { t: en ? "Yes, turn it on" : "Sí, activar Descarga", a: "si" }, no: { t: en ? "No, keep mine" : "No, seguir con la mía", a: "no" }, cerrar: "no" };
    if (a.modo === "nutricionista") return { gesto: "bascula", titulo: cuanto, datos: pesos, pregunta: en ? "Shall we prepare it with your nutritionist?" : "¿Lo preparamos con tu nutricionista?",
      nota: en ? "Your plan won’t change until it’s been reviewed." : "Tu programación no cambia hasta que se revise.", si: nutri, no: { t: en ? "Not now" : "Ahora no", a: "no" }, cerrar: "no" };
    return { gesto: "bascula", titulo: cuanto, datos: pesos, pregunta: en ? "You’ll make it at a healthy pace" : "Llegas a un ritmo sano",
      nota: a.modo === "plan" ? (en ? "The Weigh-in plan, light and with no added salt, is included in the Standard plan." : "La Descarga, ligera y sin sal añadida, va incluida en el plan Estándar.")
        : (en ? "Keep your usual diet and weigh yourself often." : "Sigue con tu tipo de dieta y pésate a menudo."), si: vale, no: null, cerrar: "no" };
  }
  if (a.tipo === "adelantada") return { gesto: "sorpresa", titulo: en ? "Your competition is further away" : "Tu competición queda más lejos", datos: [[en ? "Days left" : "Quedan", en ? `${a.dias} days` : `${a.dias} días`], [en ? "Weigh-in plan" : "Descarga", fechaLarga(a.descargaDesde, en)]],
    pregunta: en ? "Go back to your usual plan until then?" : "¿Volvemos a tu programación hasta entonces?", nota: en ? "The Weigh-in plan is only for the last two weeks." : "La Descarga es solo para las dos últimas semanas.",
    si: { t: en ? "Yes, back to mine" : "Sí, volver a la mía", a: "volver" }, no: { t: en ? "One more week" : "Seguir una semana más", a: "semana" }, cerrar: "luego" };
  const fin = { gesto: "celebra", titulo: en ? "Competition done!" : "¡Competición hecha!", datos: a.limite == null || a.ultimo == null ? null : [[en ? "Last weigh-in" : "Último pesaje", kg(a.ultimo)], pesos[1]],
    nota: en ? "When the federation publishes your result, import the new Excel and you’ll see it in your results." : "Cuando la federación publique tu resultado, importa el Excel nuevo y lo verás en tus marcas." };
  return a.tipo === "volver"
    ? { ...fin, pregunta: en ? "Go back to your usual plan?" : "¿Volvemos a tu programación de siempre?", si: { t: en ? "Yes, back to mine" : "Sí, volver a la mía", a: "volver" }, no: { t: en ? "One more week" : "Seguir una semana más", a: "semana" }, cerrar: "luego" }
    : { ...fin, pregunta: null, si: { t: en ? "Great" : "Genial", a: "cerrar" }, no: null, cerrar: "cerrar" };
}

/** Mensaje de WhatsApp ya escrito, sin nada que no haya puesto él. */
export const waCompeticion = (a, en) => `https://wa.me/${GBH_WHATSAPP}?text=${encodeURIComponent(en
  ? `Hi! I compete on ${fechaLarga(a.fecha, en)} in the ${kilos(a.limite, en)} kg category. Can we prepare it?`
  : `¡Hola! Compito el ${fechaLarga(a.fecha, en)} en la categoría de ${kilos(a.limite, en)} kg. ¿Lo preparamos?`)}`;

export default function AvisoCompeticion({ aviso, lang, bo, rpc, id, onFin }) {
  const en = lang === "en", g = guion(aviso, en), [guardando, setGuardando] = useState(false), [error, setError] = useState(false), ocupado = useRef(false);
  // onFin(accion, cambio): cambio = la dieta es otra y hay que rehacer la programación
  const pulsar = async (accion) => {
    if (ocupado.current) return;
    if (["peso", "luego", "categoria"].includes(accion)) return onFin(accion, false);
    if (accion === "nutricionista") window.open(waCompeticion(aviso, en), "_blank", "noopener");
    ocupado.current = true; setGuardando(true); setError(false);
    const r = await rpc("gbh_compe_responder", { p_profile: id, p_accion: accion === "nutricionista" ? "no" : accion });
    ocupado.current = false; setGuardando(false);
    // Un «no» que no llega no retiene a nadie: se le volverá a preguntar otro día.
    if (r?.ok || !["si", "volver", "semana"].includes(accion)) return onFin(accion, !!r?.cambio);
    setError(true);
  };
  const boton = (b, lleno) => b && <button key={b.a} disabled={guardando} onClick={() => pulsar(b.a)} style={{ width: "100%", minHeight: 54, borderRadius: 16, fontSize: 16, fontWeight: 900, fontFamily: "'Nunito',sans-serif", cursor: "pointer", padding: "8px 14px", marginTop: 10, opacity: guardando ? 0.6 : 1,
    ...(lleno ? { background: T.g1, color: "#06140A", border: "none" } : { background: "transparent", color: T.wh, border: `2px solid ${alpha(T.wh, 0.3)}` }) }}>{b.t}</button>;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="compe-titulo" data-compe-aviso={aviso.tipo} style={{ position: "fixed", inset: 0, zIndex: 3000, background: "rgba(6,20,9,0.93)", overflowY: "auto", display: "flex", padding: "calc(env(safe-area-inset-top,0px) + 20px) 20px calc(env(safe-area-inset-bottom,0px) + 20px)" }}>
      <Atras cerrar={() => pulsar(g.cerrar)} />
      <div style={{ margin: "auto", width: "100%", maxWidth: 360, textAlign: "center", color: T.wh }}>
        <Sheep estado="feliz" equipados={bo?.equipados} color={bo?.color} size={124} gesto={g.gesto} />
        <h2 id="compe-titulo" style={{ fontSize: 23, fontWeight: 900, fontFamily: "'Nunito',sans-serif", margin: "10px 0 14px" }}>{g.titulo}</h2>
        {g.datos && <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>{g.datos.map(([k, t]) => (
          <div key={k} style={{ flex: 1, minWidth: 0, background: alpha(T.wh, 0.06), border: `2px solid ${alpha(T.wh, 0.12)}`, borderRadius: 16, padding: "12px 8px" }}>
            <div style={{ fontSize: 13, color: T.t2, fontFamily: "'DM Sans',sans-serif" }}>{k}</div><div style={{ fontSize: 21, fontWeight: 900, fontFamily: "'Nunito',sans-serif" }}>{t}</div></div>))}</div>}
        {g.pregunta && <div style={{ fontSize: 18, fontWeight: 900, fontFamily: "'Nunito',sans-serif", marginBottom: 6 }}>{g.pregunta}</div>}
        <div style={{ fontSize: 14, lineHeight: 1.5, color: T.t2, fontFamily: "'DM Sans',sans-serif", marginBottom: 8 }}>{g.nota}</div>
        {error && <div role="alert" style={{ fontSize: 14, fontWeight: 700, color: "#FFB4A8", margin: "8px 0" }}>{en ? "It couldn’t be saved. Check your connection and try again." : "No se ha podido guardar. Revisa la conexión y vuelve a pulsar."}</div>}
        {boton(g.si, true)}{boton(g.no, false)}
      </div>
    </div>, document.body);
}
