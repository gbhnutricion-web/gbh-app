// ─── Aviso de desvío de peso (Estándar) al preparar la programación — 24-dic-2026 ───
// La cuenta está en ajustePeso.js; aquí solo se leen los datos, se pregunta y se guarda la respuesta.
// Si la lectura falla o tarda, no se pregunta: el aviso nunca impide preparar la semana.
import React from "react";
import { createPortal } from "react-dom";
import { Sheep, sbDirect, T, alpha } from "./App.jsx";
import { avisoPeso, textoDesvio } from "./ajustePeso.js";
import { objetivoCaduco } from "./objetivoCaduco.js";
import { Atras } from "./atras.js";

const TOPE_LECTURA_MS = 5000;
const TOPE_NO_MS = 4000;
const conTope = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
const filas = (r) => { if (!r?.ok || !Array.isArray(r.data)) throw new Error("lectura"); return r.data; };

/** Lo que hay que mirar hoy: {aviso, caduco, perfil}; cada uno null si no toca. `metaNueva`: la que acaba de poner. */
export async function leerObjetivo(profileId, metaNueva) {
  const nada = { aviso: null, caduco: null, perfil: null };
  try {
    const q = `profile_id=eq.${profileId}`;
    const r = await conTope(Promise.all([
      sbDirect("GET", `profiles?id=eq.${profileId}&select=plan,target_kcal,goal_weight,sex,height_cm,age_range,activity,ciclo_retencion&limit=1`),
      sbDirect("GET", `calorie_targets?${q}&select=calculated_at,plazo_dias,current_weight,goal_weight,tdee,target_kcal,sex,height_cm,age_range,activity&order=calculated_at.desc&limit=1`),
      sbDirect("GET", `weight_logs?${q}&select=log_date,weight_kg&order=log_date.desc&limit=40`),
      sbDirect("GET", `ajustes_kcal_estandar?${q}&select=creado_at,tipo,respuesta,kcal_base,kcal_antes,kcal_despues&order=creado_at.desc&limit=40`),
      sbDirect("GET", `patient_config?${q}&select=tipo_dieta&limit=1`),
    ]), TOPE_LECTURA_MS);
    if (!r) return nada;
    const [perfiles, calculos, pesajes, ajustes, config] = r.map(filas);
    const p = perfiles[0], calculo = calculos[0];
    if (!p || p.plan === "premium") return nada;
    // Lo que falte en el perfil, de su último cálculo.
    const perfil = { ...p, goal_weight: metaNueva ?? p.goal_weight };
    for (const k of ["sex", "height_cm", "age_range", "activity"]) perfil[k] = p[k] ?? calculo?.[k] ?? null;
    const d = { perfil, calculo, pesajes, ajustes }, // En la Descarga el peso se mueve a propósito: no se le proponen otras kcal hasta que vuelva a la suya.
      a = p.plan === "standard" && config[0]?.tipo_dieta !== "Descarga" ? avisoPeso(d) : null;
    return { aviso: a?.preguntar ? a : null, caduco: objetivoCaduco(d), perfil };
  } catch { return nada; }
}

/** Guarda la respuesta. Con el «sí», la base cambia las kcal a la vez. true si ha entrado. */
export async function responderAviso(a, respuesta) {
  const p = sbDirect("POST", "rpc/gbh_responder_ajuste", {
    p_tipo: a.tipo, p_respuesta: respuesta, p_real: a.real, p_esperado: a.esperado,
    p_base: a.base, p_antes: a.antes, p_despues: a.despues,
  });
  // Un «no» sin cobertura no retiene al paciente: como mucho se le volverá a preguntar.
  const r = await conTope(p, respuesta === "si" ? 15000 : TOPE_NO_MS);
  return !!(r?.ok && r.data?.ok);
}

const miles = (n, en) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, en ? "," : ".");

export function textosAviso(a, lang) {
  const en = lang === "en", d = textoDesvio(a.desviacion, lang), x = miles(Math.abs(a.despues - a.antes), en);
  const encima = a.desviacion > 0, mas = a.despues > a.antes;
  if (a.tipo === "vuelta") return en ? {
    icono: "🎯", titulo: "You're back on track!", dato: null,
    pregunta: `Shall we go back to your usual calories (${x} ${mas ? "more" : "less"} a day)?`,
    nota: "Your weight is where it should be again, so the change is no longer needed.",
    si: "Yes, go back", no: "No, keep them as they are",
  } : {
    icono: "🎯", titulo: "¡Has recuperado tu peso esperado!", dato: null,
    pregunta: `¿Volvemos a tus calorías de siempre (${x} ${mas ? "más" : "menos"} al día)?`,
    nota: "Tu peso vuelve a estar donde toca, así que el cambio ya no hace falta.",
    si: "Sí, volver", no: "No, dejarlas como están",
  };
  return en ? {
    icono: "⚖️", titulo: `You're ${d} ${encima ? "above" : "below"} your expected weight`, dato: true,
    pregunta: `Shall we ${mas ? "add" : "cut"} ${x} calories a day?`,
    nota: "Your new weekly plan will be made with them. Your body needs time to adapt, so we won't ask again for 3 weeks.",
    si: "Yes, change them", no: "No, keep them as they are",
  } : {
    icono: "⚖️", titulo: `Vas ${d} por ${encima ? "encima" : "debajo"} de tu peso esperado`, dato: true,
    pregunta: `¿${mas ? "Subimos" : "Bajamos"} ${x} calorías al día?`,
    nota: "Tu nueva programación se hará con ellas. Tu cuerpo necesita tiempo para adaptarse: no te volveremos a preguntar en 3 semanas.",
    si: "Sí, quiero cambiarlas", no: "No, dejarlas como están",
  };
}

const DM = "'DM Sans',sans-serif";
const kg = (n, en) => { const s = n.toFixed(1); return `${en ? s : s.replace(".", ",")} kg`; };

/** onRespuesta("si"|"no") → promesa de true si se ha guardado. Al terminar, quien lo pinta lo quita. */
export function AvisoPeso({ aviso, lang, bo, onRespuesta }) {
  const en = lang === "en", L = textosAviso(aviso, lang);
  const [guardando, setGuardando] = React.useState(null);
  const [error, setError] = React.useState(false);
  const ocupado = React.useRef(false);
  const pulsar = async (r) => {
    if (ocupado.current) return;
    ocupado.current = true; setError(false); setGuardando(r);
    const ok = await onRespuesta(r);
    if (!ok) { ocupado.current = false; setGuardando(null); setError(true); }
  };
  const caja = { flex: 1, minWidth: 0, background: alpha(T.wh, 0.06), border: `1px solid ${alpha(T.wh, 0.12)}`, borderRadius: 16, padding: "12px 8px" };
  const boton = { width: "100%", minHeight: 54, borderRadius: 16, fontSize: 16, fontWeight: 900, fontFamily: "'Nunito',sans-serif", cursor: "pointer", opacity: guardando ? 0.6 : 1 };
  const cuerpo = (
    <div role="dialog" aria-modal="true" aria-labelledby="aviso-peso-titulo" style={{ position: "fixed", inset: 0, background: "rgba(6,20,9,0.93)", zIndex: 3000,
      overflowY: "auto", display: "flex", padding: "calc(env(safe-area-inset-top,0px) + 20px) 20px calc(env(safe-area-inset-bottom,0px) + 20px)" }}><Atras cerrar={() => pulsar("no")}/>
      <div style={{ margin: "auto", width: "100%", maxWidth: 360, textAlign: "center", color: T.wh }}>
        {bo ? <div style={{ marginBottom: 12 }}><Sheep estado="feliz" equipados={bo.equipados} color={bo.color} size={124} gesto={aviso.tipo === "vuelta" ? "aplaude,baila" : "bascula"} /></div>
          : <div aria-hidden="true" style={{ fontSize: 48, lineHeight: 1, marginBottom: 14 }}>{L.icono}</div>}
        <h2 id="aviso-peso-titulo" style={{ fontSize: 23, fontWeight: 900, lineHeight: 1.25, margin: "0 0 16px", fontFamily: "'Nunito',sans-serif", textWrap: "balance" }}>{L.titulo}</h2>
        {L.dato && (
          <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
            {[[en ? "Your weight" : "Tu peso", aviso.real], [en ? "Expected" : "Esperado", aviso.esperado]].map(([l, v]) => (
              <div key={l} style={caja}>
                <div style={{ fontSize: 13, color: T.t2, fontFamily: DM }}>{l}</div>
                <div style={{ fontSize: 21, fontWeight: 900, marginTop: 2 }}>{kg(v, en)}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.35, textWrap: "balance" }}>{L.pregunta}</div>
        <div style={{ fontSize: 16, fontWeight: 900, color: T.g2, margin: "8px 0 12px" }}>
          {en ? `From ${miles(aviso.antes, true)} to ${miles(aviso.despues, true)} kcal` : `De ${miles(aviso.antes)} a ${miles(aviso.despues)} kcal`}
        </div>
        <div style={{ fontSize: 14, color: T.t2, lineHeight: 1.55, fontFamily: DM, marginBottom: 20 }}>{L.nota}</div>
        {error && <div role="alert" style={{ fontSize: 14, fontWeight: 700, color: "#FFB4A8", lineHeight: 1.45, fontFamily: DM, marginBottom: 14 }}>
          {en ? "It couldn't be saved. Check your connection and try again." : "No se ha podido guardar. Revisa la conexión y vuelve a pulsar."}
        </div>}
        <button onClick={() => pulsar("si")} disabled={!!guardando} style={{ ...boton, background: T.g1, color: "#06140A", border: "none", marginBottom: 10 }}>
          {guardando === "si" ? (en ? "Saving…" : "Guardando…") : L.si}
        </button>
        <button onClick={() => pulsar("no")} disabled={!!guardando} style={{ ...boton, background: "transparent", color: T.wh, border: `2px solid ${alpha(T.wh, 0.3)}` }}>{L.no}</button>
      </div>
    </div>
  );
  // Dentro de la pestaña (.tab-in anima con transform) un position:fixed no ocupa la pantalla.
  return typeof document !== "undefined" && document.body ? createPortal(cuerpo, document.body) : cuerpo;
}
