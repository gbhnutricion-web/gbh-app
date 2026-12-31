// ─── Renovar el objetivo (24-dic-2026) ─── cuándo toca y por qué: src/objetivoCaduco.js
// Una pregunta por pantalla y solo lo que la app no sabe: con el peso, la meta y los entrenos ya
// sabidos, del aviso se pasa directo a «de X a Y kcal». Nada se guarda hasta que pulsa el botón final.
import React from "react";
import { createPortal } from "react-dom";
import { T, alpha, Sheep, BotonesEntrenos, calcularObjetivo } from "./App.jsx";
import { AGE_LABELS, entrenosACategoria, textoEntrenos } from "./calculoKcal.js";
import { metaNoVale, pasoSiguiente, pesoMinimoSano } from "./objetivoCaduco.js";
import { esAmericano, leerPeso, uPeso } from "./unidades.js";
import { Atras } from "./atras.js";
import { EligePlazo } from "./EligePlazo.jsx";
import { llegaEnPlazo, pidePlazo, plazoValido, textoPlazo, PLAZO_ANTIGUO } from "./plazoObjetivo.js";

const miles = (n, en) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, en ? "," : ".");
const kg = (n, en) => { const s = String(Math.round(n * 10) / 10); return en ? s : s.replace(".", ","); };
const aNum = (s) => { const n = parseFloat(String(s ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };

/** Cuánto hace, en palabras: «3 meses», «5 semanas». */
export function textoTiempo(dias, lang) {
  const en = lang === "en";
  if (dias >= 58) { const m = Math.round(dias / 30.4); return en ? `${m} months` : `${m} meses`; }
  if (dias >= 14) { const s = Math.round(dias / 7); return en ? `${s} weeks` : `${s} semanas`; }
  return en ? "a few days" : "unos días";
}

/** Título, explicación y botón de cada motivo. */
export function textosCaduco(d, lang) {
  const en = lang === "en", hace = textoTiempo(d.dias, lang), pc = kg(d.pesoCalculo, en);
  const meta = d.metaPerfil ?? d.metaCalculo;
  if (d.motivo === "meta_lograda") return en
    ? { icono: "🏆", titulo: "You've reached your goal!", cuerpo: `From ${pc} to ${kg(d.peso, en)} kg. Your calories are still set for changing weight, so let's decide what comes next.`, boton: "Set a new goal", mantener: "Stay at this weight" }
    : { icono: "🏆", titulo: "¡Has llegado a tu meta!", cuerpo: `De ${pc} a ${kg(d.peso, en)} kg. Tus calorías siguen siendo las de cambiar de peso: toca decidir qué viene ahora.`, boton: "Ponerme otra meta", mantener: "Mantener este peso" };
  if (d.motivo === "meta_cambiada") return en
    ? { icono: "🎯", titulo: "You've changed your goal", cuerpo: `Now it's ${kg(d.metaPerfil, en)} kg, but your calories are still ${d.metaCalculo == null ? "from before you had one" : `set for ${kg(d.metaCalculo, en)} kg`}. Let's update them.`, boton: "Update my calories" }
    : { icono: "🎯", titulo: "Has cambiado tu meta", cuerpo: `Ahora es ${kg(d.metaPerfil, en)} kg, pero tus calorías siguen ${d.metaCalculo == null ? "siendo las de antes de tenerla" : `hechas para ${kg(d.metaCalculo, en)} kg`}. Vamos a ponerlas al día.`, boton: "Actualizar mis calorías" };
  if (d.motivo === "peso_movido") return en
    ? { icono: "⚖️", titulo: "Your calories are out of date", cuerpo: `We worked them out ${hace} ago, when you were ${pc} kg. Now you're ${kg(d.peso, en)}, and your body needs something different.`, boton: "Update my calories" }
    : { icono: "⚖️", titulo: "Tus calorías se han quedado atrás", cuerpo: `Las calculamos hace ${hace}, cuando pesabas ${pc} kg. Ahora pesas ${kg(d.peso, en)} y tu cuerpo necesita otra cantidad.`, boton: "Actualizar mis calorías" };
  const cola = d.mantiene || meta == null
    ? (en ? "A quick check and they'll fit you again." : "Un repaso rápido y vuelven a ser las tuyas.")
    : d.plazo && d.dias < d.plazo
    ? (en ? `Your plan takes ${textoPlazo(d.plazo, lang)}: a quick check and we carry on.` : `Tu plan es de ${textoPlazo(d.plazo, lang)}: un repaso rápido y seguimos.`)
    : (en ? `The plan was for ${textoPlazo(d.plazo, lang)}, so it's time for the next one.` : `Era un plan de ${textoPlazo(d.plazo, lang)}, así que toca empezar el siguiente.`);
  return en
    ? { icono: "🌱", titulo: "Time to renew your goal", cuerpo: `You set your calories ${hace} ago, at ${pc} kg. ${cola}`, boton: "Renew my goal" }
    : { icono: "🌱", titulo: "Toca renovar tu objetivo", cuerpo: `Tus calorías son de hace ${hace}, cuando pesabas ${pc} kg. ${cola}`, boton: "Renovar mi objetivo" };
}

/**
 *   datos  lo que devuelve objetivoCaduco() · perfil  el completo · entSabido  entrenos guardados, si los hay
 *   onListo(r)  r = {res, perfil} para guardarObjetivo. El peso escrito aquí puede ser a ojo: no va al historial
 *   onNo()  «ahora no» · onCalculadora()  falta algo que se rellena allí (edad, altura)
 *   directo  viene de una tarjeta que ya lo explica: empieza en la primera pregunta
 */
export function RenovarObjetivo({ datos, perfil, entSabido, lang, bo, directo, onListo, onNo, onCalculadora }) {
  const en = lang === "en", tx = textosCaduco(datos, lang);
  const [peso, setPeso] = React.useState(datos.peso);
  const [meta, setMeta] = React.useState(datos.motivo === "meta_lograda" ? null : datos.metaPerfil ?? datos.metaCalculo);
  const [metaNueva, setMetaNueva] = React.useState(datos.motivo === "meta_cambiada");
  const [ent, setEnt] = React.useState(entSabido ?? "");
  // A mitad de su plazo se respeta lo que le queda; con meta nueva o plazo cumplido, se pregunta.
  const [plazo, setPlazo] = React.useState(datos.motivo === "meta_cambiada" || datos.motivo === "meta_lograda" ? "" : datos.resto ?? "");
  const [paso, setPaso] = React.useState(() => {
    const p = directo ? pasoSiguiente({ perfil, peso, meta, ent, plazo, desde: metaNueva ? null : datos.pesoCalculo }) : "aviso";
    return p === "calculadora" || (p === "resultado" && !calcular(ent, meta, peso, plazo)) ? "aviso" : p;
  });
  const [caja, setCaja] = React.useState("");
  const [error, setError] = React.useState("");
  const nacido = React.useRef(Date.now()), hecho = React.useRef(false), tit = React.useRef(null);
  React.useEffect(() => { if (paso !== "aviso") tit.current?.focus?.({ preventScroll: true }); }, [paso]);

  function calcular(e, m, p, pl) {
    return calcularObjetivo({ sex: perfil.sex, height: String(perfil.height_cm), age: String(AGE_LABELS.indexOf(perfil.age_range)), ent: e, goal: String(m), currentW: p, plazo: pl }, lang);
  }
  // El primer dato que falte, con lo que acaba de contestar.
  const avanzar = (o = {}) => {
    const v = { peso, meta, ent, plazo, nueva: metaNueva, ...o };
    const p = pasoSiguiente({ perfil, peso: v.peso, meta: v.meta, ent: v.ent, plazo: v.plazo, desde: v.nueva ? null : datos.pesoCalculo });
    if (p === "calculadora" || (p === "resultado" && !calcular(v.ent, v.meta, v.peso, v.plazo))) { onCalculadora(); return; }
    setError(""); setCaja(""); setPaso(p);
  };
  const una = (f) => () => { if (hecho.current || Date.now() - nacido.current < 600) return; hecho.current = true; f(); };
  const guardarPeso = () => {
    const w = aNum(leerPeso(caja));
    if (!(w >= 30 && w <= 250)) { setError(esAmericano() ? (en ? "Write your weight in pounds, for example 160" : "Escribe tu peso en libras, por ejemplo 160") : en ? "Write your weight in kilos, for example 72.5" : "Escribe tu peso en kilos, por ejemplo 72,5"); return; }
    const p = Math.round(w * 10) / 10; setPeso(p); avanzar({ peso: p });
  };
  const ponerMeta = (g) => { const m = Math.round(g * 10) / 10; setMeta(m); setMetaNueva(true); setPlazo(""); avanzar({ meta: m, plazo: "", nueva: true }); };
  const guardarMeta = () => {
    const g = aNum(leerPeso(caja)), no = metaNoVale(g, perfil, peso), min = pesoMinimoSano(perfil.height_cm);
    if (no) { setError(no === "bajo" ? (en ? `For your height, a healthy weight starts at ${kg(min, en)} kg` : `Para tu altura, un peso sano empieza en ${kg(min, en)} kg`)
      : (esAmericano() ? (en ? "Write your goal in pounds, for example 155" : "Escribe tu meta en libras, por ejemplo 155") : en ? "Write your goal in kilos, for example 70" : "Escribe tu meta en kilos, por ejemplo 70")); return; }
    ponerMeta(g);
  };

  const r = paso === "resultado" ? calcular(ent, meta, peso, plazo) : null;
  const antes = datos.kcal, despues = r?.res.target, igual = despues === antes;
  const mantener = meta != null && peso != null && Math.abs(meta - peso) <= 0.1;
  // Con el tope o el suelo de calorías, a esa meta no se llega en su plazo: no se promete.
  const enPlazo = r && llegaEnPlazo({ peso, meta, tdee: r.res.tdee, target: r.res.target, dias: plazo });
  const repaso = textoPlazo(Math.min(plazoValido(plazo) || PLAZO_ANTIGUO, PLAZO_ANTIGUO), lang);

  const h2 = { margin: "12px 0 8px", fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 23, lineHeight: 1.2, color: T.wh, textWrap: "balance", outline: "none" };
  const parrafo = { margin: "0 0 20px", fontFamily: "'DM Sans',sans-serif", fontSize: 15.5, lineHeight: 1.5, color: T.t2, textWrap: "pretty" };
  const boton = { width: "100%", minHeight: 54, borderRadius: 16, fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 17, cursor: "pointer", padding: "10px 14px" };
  const primario = { ...boton, border: "none", background: T.g1, color: "#06140A" };
  const secundario = { ...boton, border: `2px solid ${alpha(T.wh, 0.3)}`, background: "transparent", color: T.wh, marginTop: 10 };
  const discreto = { ...boton, minHeight: 46, border: "none", background: "transparent", color: T.t2, fontSize: 15, marginTop: 6 };
  const dato = { flex: "1 1 0", minWidth: 0, minHeight: 58, borderRadius: 14, border: `1.5px solid ${alpha(T.wh, 0.18)}`, background: alpha(T.wh, 0.05), color: T.wh, cursor: "pointer", padding: "6px 4px", fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 14.5, lineHeight: 1.25 };
  const cajaKg = (guardar, etiqueta) => (
    <form onSubmit={(e) => { e.preventDefault(); guardar(); }} noValidate>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 14 }}>
        <input autoFocus inputMode="decimal" aria-label={etiqueta} aria-invalid={!!error} value={caja} maxLength={6} onChange={(e) => { setCaja(e.target.value.replace(/[^\d.,]/g, "")); setError(""); }}
          style={{ width: 130, boxSizing: "border-box", textAlign: "center", background: alpha(T.wh, 0.08), border: `2px solid ${error ? "#FFB4A8" : T.g1}`, borderRadius: 14, padding: "10px 8px", color: T.wh, fontSize: 28, fontWeight: 900, fontFamily: "'Nunito',sans-serif" }} />
        <span style={{ fontSize: 18, fontWeight: 900, color: T.t2, fontFamily: "'Nunito',sans-serif" }}>{uPeso()}</span>
      </div>
      {error && <p role="alert" style={{ ...parrafo, fontSize: 14, margin: "0 0 14px", color: "#FFB4A8" }}>{error}</p>}
      <button type="submit" style={primario}>{en ? "Continue" : "Seguir"}</button>
    </form>
  );
  const volver = { ent: "ent", meta: "meta", peso: "peso", plazo: "plazo" };
  const cambiar = (p) => () => { setError(""); setCaja(""); setPaso(volver[p]); };

  const salir = <button type="button" onClick={una(onNo)} style={discreto}>{en ? "Not now" : "Ahora no"}</button>;

  let cuerpo;
  if (paso === "aviso") cuerpo = <>
    {bo ? <div style={{ position: "relative", width: 132, margin: "0 auto" }}>
      <Sheep estado="feliz" equipados={bo.equipados} color={bo.color} size={132} gesto={datos.motivo === "meta_lograda" ? "trofeo,baila" : "piensa,puno"} />
      <span aria-hidden="true" style={{ position: "absolute", right: -14, bottom: 4, width: 46, height: 46, borderRadius: 23, background: T.wh, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, lineHeight: 1 }}>{tx.icono}</span>
    </div> : <div aria-hidden="true" style={{ fontSize: 48, lineHeight: 1 }}>{tx.icono}</div>}
    <h2 id="renovar-titulo" style={h2}>{tx.titulo}</h2>
    <p style={parrafo}>{tx.cuerpo}</p>
    <button type="button" onClick={() => { if (Date.now() - nacido.current >= 600) avanzar(); }} style={primario}>{tx.boton}</button>
    {tx.mantener && <button type="button" onClick={() => { if (Date.now() - nacido.current >= 600) ponerMeta(peso); }} style={secundario}>{tx.mantener}</button>}
    <button type="button" onClick={una(onNo)} style={tx.mantener ? discreto : secundario}>{en ? "Not now" : "Ahora no"}</button>
  </>;
  else if (paso === "peso") cuerpo = <>
    <h2 id="renovar-titulo" ref={tit} tabIndex={-1} style={{ ...h2, marginTop: 0 }}>{en ? "How much do you weigh now?" : "¿Cuánto pesas ahora?"}</h2>
    <p style={parrafo}>{en ? "If you have no scale nearby, your best guess will do." : "Si no tienes báscula a mano, vale lo que creas que pesas."}</p>
    {cajaKg(guardarPeso, (en ? "Your weight now, in " : "Tu peso ahora, en ") + uPeso())}
    {salir}
  </>;
  else if (paso === "meta") cuerpo = <>
    <h2 id="renovar-titulo" ref={tit} tabIndex={-1} style={{ ...h2, marginTop: 0 }}>{en ? "What weight do you want to reach?" : "¿A qué peso quieres llegar?"}</h2>
    <p style={parrafo}>{en ? `You're ${kg(peso, en)} kg now.` : `Ahora pesas ${kg(peso, en)} kg.`}</p>
    {cajaKg(guardarMeta, (en ? "Your goal weight, in " : "Tu peso objetivo, en ") + uPeso())}
    <button type="button" onClick={() => ponerMeta(peso)} style={secundario}>{en ? "Stay at this weight" : "Mantener este peso"}</button>
    {salir}
  </>;
  else if (paso === "ent") cuerpo = <>
    <h2 id="renovar-titulo" ref={tit} tabIndex={-1} style={{ ...h2, margin: "0 0 16px" }}>{en ? "How many times a week do you work out?" : "¿Cuántas veces entrenas a la semana?"}</h2>
    <BotonesEntrenos valor={ent} lang={lang} onElegir={(v) => { setEnt(v); avanzar({ ent: v }); }} />
    {salir}
  </>;
  else if (paso === "plazo") cuerpo = <>
    <h2 id="renovar-titulo" ref={tit} tabIndex={-1} style={{ ...h2, marginTop: 0 }}>{en ? "How long do you want to take?" : "¿En cuánto tiempo?"}</h2>
    <p style={{ ...parrafo, margin: "0 0 14px" }}>{en ? `From ${kg(peso, en)} to ${kg(meta, en)} kg.` : `De ${kg(peso, en)} a ${kg(meta, en)} kg.`}</p>
    <EligePlazo peso={peso} meta={meta} dias={plazo} tdee={calcular(ent, meta, peso)?.res.tdee} sexo={perfil.sex} lang={lang}
      onElegir={setPlazo} onMeta={(m) => { setMeta(m); setMetaNueva(true); }} />
    <button type="button" disabled={!plazoValido(plazo)} onClick={() => avanzar()} style={{ ...primario, marginTop: 14, ...(plazoValido(plazo) ? {} : { opacity: 0.4, cursor: "not-allowed" }) }}>{en ? "Continue" : "Seguir"}</button>
    {salir}
  </>;
  else cuerpo = r ? <>
    {bo ? <Sheep estado="feliz" equipados={bo.equipados} color={bo.color} size={120} gesto={igual ? "guino" : "celebra,baila"} />
      : <div aria-hidden="true" style={{ fontSize: 44, lineHeight: 1 }}>{igual ? "👌" : "✨"}</div>}
    <h2 id="renovar-titulo" ref={tit} tabIndex={-1} style={h2}>{igual ? (en ? "Your calories are still right" : "Tus calorías siguen siendo las buenas") : (en ? "Your new calories" : "Tus nuevas calorías")}</h2>
    <div data-kcal-nuevas={despues} style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 46, lineHeight: 1.1, color: T.g2 }}>{miles(despues, en)} <span style={{ fontSize: 18, color: T.t2 }}>kcal</span></div>
    <p style={{ ...parrafo, margin: "6px 0 16px" }}>
      {!igual && <>{en ? `Until now: ${miles(antes, en)} kcal.` : `Hasta ahora: ${miles(antes, en)} kcal.`}<br /></>}
      {mantener ? (en ? `To stay at ${kg(meta, en)} kg.` : `Para mantenerte en ${kg(meta, en)} kg.`)
        : enPlazo ? (en ? `To reach ${kg(meta, en)} kg in ${textoPlazo(plazo, lang)}.` : `Para llegar a ${kg(meta, en)} kg en ${textoPlazo(plazo, lang)}.`)
        : (en ? `On your way to ${kg(meta, en)} kg, step by step: in ${repaso} we'll go over it.` : `Camino de ${kg(meta, en)} kg, paso a paso: en ${repaso} lo repasamos.`)}
    </p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
      <button type="button" aria-label={en ? "Change my weight" : "Cambiar mi peso"} onClick={cambiar("peso")} style={dato}><span aria-hidden="true">⚖️</span><br />{kg(peso, en)} kg</button>
      <button type="button" aria-label={en ? "Change my goal" : "Cambiar mi meta"} onClick={cambiar("meta")} style={dato}><span aria-hidden="true">🎯</span><br />{kg(meta, en)} kg</button>
      <button type="button" aria-label={en ? "Change my workouts" : "Cambiar mis entrenos"} onClick={cambiar("ent")} style={dato}><span aria-hidden="true">🏃</span><br />{textoEntrenos({ ent, act: entrenosACategoria(ent) }, lang).replace(/\/(sem|wk)$/, "")}</button>
      {pidePlazo(peso, meta) && <button type="button" aria-label={en ? "Change the time" : "Cambiar el plazo"} onClick={cambiar("plazo")} style={dato}><span aria-hidden="true">📅</span><br />{textoPlazo(plazo, lang)}</button>}
    </div>
    <p style={{ ...parrafo, fontSize: 13.5, margin: "0 0 16px" }}>{en ? "Tap any of them to change it." : "Toca cualquiera para cambiarlo."}</p>
    <button type="button" data-guardar-objetivo="" onClick={una(() => onListo(r))} style={primario}>{igual ? (en ? "Perfect" : "Perfecto") : (en ? "Use these calories" : "Usar estas calorías")}</button>
    {!igual && <button type="button" onClick={una(onNo)} style={discreto}>{en ? "Leave it as it was" : "Dejarlo como estaba"}</button>}
  </> : null;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="renovar-titulo" data-renovar={datos.motivo} data-paso={paso}
      style={{ position: "fixed", inset: 0, zIndex: 3000, background: "rgba(6,20,9,0.93)", display: "flex", overflowY: "auto",
        padding: "calc(20px + env(safe-area-inset-top,0px)) 20px calc(20px + env(safe-area-inset-bottom,0px))", boxSizing: "border-box" }}><Atras cerrar={una(onNo)}/>
      <div style={{ margin: "auto", width: "100%", maxWidth: 360, boxSizing: "border-box", textAlign: "center", background: "linear-gradient(180deg,#1d3a14,#142a0e)",
        border: `2px solid ${T.g1}`, borderRadius: 24, padding: "22px 20px 18px" }}>{cuerpo}</div>
    </div>, document.body);
}
