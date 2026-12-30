/** @jsxImportSource gbh-i18n-kg */
// 🏆 «Mi próxima competición» en Progreso → Haltero → Marcas (29-dic-2026). La ficha, la cuenta atrás y la gráfica.
// Las reglas viven en competicion.js y en la base (gbh_compe_*); aquí solo se pinta y se pulsa.
import React, { useCallback, useEffect, useState } from "react";
import { regional } from "./i18n/capa.js";
import { estadoCompeticion, trazaCompeticion, categoriaVigente, sumaDias, VENTANA } from "./competicion.js";

const NUN = "'Nunito',sans-serif", DM = "'DM Sans',sans-serif";
const NARANJA = "#FF8C3C", ORO = "#C9A227", VERDE = "#4DC97A";
export const fechaLarga = (f, en, conAnio) => new Date(`${f}T12:00:00`).toLocaleDateString(regional(en), { day: "numeric", month: "long", ...(conAnio ? { year: "numeric" } : {}) });
const fechaCorta = (f, en) => new Date(`${f}T12:00:00`).toLocaleDateString(regional(en), { day: "numeric", month: "short" }).replace(".", "");
export const kilos = (n, en) => Number(n).toLocaleString(regional(en), { maximumFractionDigits: 1 });

function Grafica({ e, hoy, en, T }) {
  const g = trazaCompeticion(e, hoy);
  if (!g) return null;
  const rot = { fontFamily: DM, fontSize: 11, fontWeight: 700 }, [a, b] = g.descarga, medio = Math.min(262, (a + b) / 2);
  return (
    <svg viewBox="0 0 300 128" role="img" aria-label={en ? "Your weight and your limit" : "Tu peso y tu límite"} style={{ width: "100%", height: "auto", display: "block", margin: "12px 0 4px" }}>
      <rect x={a} y={8} width={Math.max(4, b - a)} height={100} fill={ORO} opacity={0.16} rx={6} />
      <text x={medio} y={19} textAnchor="middle" fill={T.au2} {...rot}>{en ? "Weigh-in" : "Descarga"}</text>
      <line x1={8} x2={290} y1={g.limite} y2={g.limite} stroke={NARANJA} strokeWidth={2} strokeDasharray="5 5" />
      <text x={10} y={g.limite + 14} fill={NARANJA} {...rot}>{en ? "Limit" : "Límite"} {kilos(e.limite, en)} kg</text>
      {g.proyecta && <line x1={g.hoy[0]} y1={g.hoy[1]} x2={g.fin} y2={g.limite} stroke={VERDE} strokeWidth={2.5} strokeDasharray="2 6" strokeLinecap="round" />}
      <polyline points={g.puntos.map((p) => p.join(",")).join(" ")} fill="none" stroke={VERDE} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={g.hoy[0]} cy={g.hoy[1]} r={5} fill={VERDE} />
      <circle cx={g.fin} cy={g.limite} r={6} fill={T.au2} />
      {b - a > 60 && <text x={a} y={123} textAnchor="middle" fill={T.t2} {...rot}>{fechaCorta(e.descargaDesde, en)}</text>}
      <text x={g.fin} y={123} textAnchor="middle" fill={T.t2} {...rot}>{fechaCorta(e.fecha, en)}</text>
    </svg>
  );
}

export default function ProximaCompeticion({ id, rpc, lang, T, E, sfx, ultima, editarYa, onEditado, onCambioDieta }) {
  const en = lang === "en";
  const [v, setV] = useState(null);                 // respuesta de gbh_compe_ver | {error}
  const [form, setForm] = useState(null);           // {fecha, categoria, nombre}
  const [ocupado, setOcupado] = useState(false), [error, setError] = useState(""), [quitar, setQuitar] = useState(false);
  const leer = useCallback(async () => { const r = await rpc("gbh_compe_ver", { p_profile: id }); setV(r?.ok ? r : { error: true }); return r; }, [id, rpc]);
  useEffect(() => { leer(); }, [leer]);
  const c = v?.competicion && !v.competicion.cerrada ? v.competicion : null, e = estadoCompeticion(v);
  const abrir = () => { setError(""); setQuitar(false); setForm({ fecha: c?.fecha || "", categoria: categoriaVigente(c ? c.categoria : ultima?.cat, v?.categorias), nombre: c?.nombre || "" }); };
  useEffect(() => { if (editarYa && v?.activo) { abrir(); onEditado?.(); } }, [editarYa, v]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!v) return null;
  if (v.error) return (
    <div role="alert" style={{ ...E.caja, marginBottom: 14, textAlign: "center" }}>
      <div style={{ ...E.letra, marginBottom: 10 }}>{en ? "We couldn’t load your competition." : "No hemos podido cargar tu competición."}</div>
      <button onClick={leer} style={E.hueco}>{en ? "Try again" : "Reintentar"}</button>
    </div>);
  if (!v.activo) return null;

  // Una llamada a la base cada vez; sin respuesta no se da nada por hecho.
  const pide = async (fn, cuerpo) => {
    if (ocupado) return;
    sfx && sfx("tap"); setOcupado(true); setError("");
    const r = await rpc(fn, { p_profile: id, ...cuerpo });
    if (r?.ok) {
      setForm(null); setQuitar(false);
      if (r.cambio) { setOcupado(false); onCambioDieta?.(); return; }
      await leer();
    } else setError(r?.motivo === "fecha" ? (en ? "Choose a date from today up to a year from now." : "Elige una fecha desde hoy y dentro del próximo año.")
      : r?.motivo === "categoria" ? (en ? "That category is no longer in use. Choose another one." : "Esa categoría ya no está vigente. Elige otra.")
      : (en ? "It couldn’t be saved. Check your connection and try again." : "No se ha podido guardar. Revisa la conexión y vuelve a pulsar."));
    setOcupado(false);
  };
  const guardar = (form) => {
    if (!form.fecha) return setError(en ? "Choose the date." : "Elige la fecha.");
    pide("gbh_compe_guardar", { p_fecha: form.fecha, p_categoria: v.adulto ? form.categoria : null, p_nombre: form.nombre.trim() || null });
  };
  const responder = (accion) => pide("gbh_compe_responder", { p_accion: accion });

  const campo = { width: "100%", boxSizing: "border-box", minHeight: 48, borderRadius: 14, border: `2px solid ${T.bW}`, background: "rgba(0,0,0,0.25)", color: T.t1, fontSize: 16, fontFamily: DM, padding: "0 14px", colorScheme: "dark" };
  const rotulo = { display: "block", fontSize: 13, fontWeight: 800, color: T.t2, fontFamily: DM, margin: "12px 0 6px" };
  const fila = { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, ...E.letra, padding: "9px 0", borderTop: `1px solid ${T.bW}` };
  const dato = (k, t) => <div key={k} style={{ flex: 1, minWidth: 0, textAlign: "center", background: "rgba(255,255,255,0.05)", borderRadius: 14, padding: "10px 4px" }}>
    <div style={{ fontSize: 12.5, fontWeight: 700, color: T.t2, fontFamily: DM }}>{k}</div><div style={{ fontSize: 19, fontWeight: 900, color: T.t1, fontFamily: NUN }}>{t}</div></div>;
  const fallo = error && <div role="alert" style={{ ...E.letra, color: "#FFB4A8", fontWeight: 700, marginTop: 10, textAlign: "center" }}>{error}</div>;
  const caja = { ...E.caja, marginBottom: 14 }, apagado = { opacity: ocupado ? 0.6 : 1 };

  if (form || !c) {
    const f = form || { fecha: "", categoria: categoriaVigente(ultima?.cat, v.categorias), nombre: "" }, previa = categoriaVigente(ultima?.cat, v.categorias), pon = (k) => (ev) => setForm({ ...f, [k]: ev.target.value });
    return (
      <div data-compe="ficha" style={caja}>
        <div style={E.titulo}>🏆 {en ? "My next competition" : "Mi próxima competición"}</div>
        <label style={{ ...rotulo, marginTop: 0 }}>{en ? "Date" : "Fecha"}
          <input type="date" value={f.fecha} min={v.hoy} max={sumaDias(v.hoy, 400)} onChange={pon("fecha")} style={{ ...campo, marginTop: 6 }} /></label>
        {v.adulto && v.categorias && <div role="group" aria-label={en ? "Category" : "Categoría"} style={rotulo}>{en ? "Category" : "Categoría"}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginTop: 6 }}>
            {v.categorias.map((k) => { const si = f.categoria === k; return (
              <button key={k} type="button" aria-pressed={si} onClick={() => { sfx && sfx("tap"); setForm({ ...f, categoria: si ? null : k }); }}
                style={{ minHeight: 48, borderRadius: 14, border: `2px solid ${si ? VERDE : T.bW}`, background: si ? "rgba(77,201,122,0.22)" : "rgba(0,0,0,0.25)", color: T.t1, fontSize: 16, fontWeight: 800, fontFamily: NUN, padding: 0, cursor: "pointer" }}>{k[0] === "+" ? k : "−" + k}</button>); })}
          </div>
          {!c && ultima?.cat && f.categoria === previa && <span style={{ display: "block", marginTop: 6, fontWeight: 500 }}>{previa ? (en ? "The one from your last official competition" : "La de tu última competición oficial") : (en ? "The categories changed in August 2026: choose the new one." : "Las categorías cambiaron en agosto de 2026: elige la nueva.")}</span>}</div>}
        <label style={rotulo}>{en ? "Name (optional)" : "Nombre (opcional)"}
          <input type="text" maxLength={60} value={f.nombre} onChange={pon("nombre")} style={{ ...campo, marginTop: 6 }} /></label>
        <button disabled={ocupado} onClick={() => guardar(f)} style={{ ...E.boton, ...apagado, marginTop: 16 }}>{en ? "Save" : "Guardar"}</button>
        {fallo}
        {c && <div style={{ textAlign: "center" }}>{quitar
          ? <><div style={{ ...E.letra, color: T.t1, margin: "12px 0 10px" }}>{e?.activa ? (en ? "Remove it and go back to your usual plan?" : "¿Quitarla y volver a tu programación de siempre?") : (en ? "Remove this competition?" : "¿Quitar esta competición?")}</div>
            <div style={{ display: "flex", gap: 8 }}><button onClick={() => setQuitar(false)} style={E.hueco}>{en ? "Keep it" : "Conservarla"}</button>
              <button disabled={ocupado} onClick={() => pide("gbh_compe_borrar", {})} style={{ ...E.hueco, borderColor: "#FF8A8A", color: "#FF8A8A" }}>{en ? "Remove" : "Quitar"}</button></div></>
          : <><button onClick={() => { setForm(null); setError(""); }} style={E.enlace}>{en ? "Cancel" : "Cancelar"}</button>{"  "}<button onClick={() => setQuitar(true)} style={E.enlace}>{en ? "Remove competition" : "Quitar competición"}</button></>}</div>}
      </div>);
  }

  const semanas = e.dias >= 14 && e.dias % 7 === 0 ? e.dias / 7 : null;
  const cuantos = e.dias < 0 ? "✓" : e.dias === 0 ? "🏋️" : semanas ?? e.dias;
  const unidad = e.dias < 0 ? (en ? "Competition done" : "Competición hecha") : e.dias === 0 ? (en ? "It’s today!" : "¡Es hoy!") : semanas ? (en ? "weeks" : "semanas") : e.dias === 1 ? (en ? "day" : "día") : (en ? "days" : "días");
  const puedeActivar = !e.activa && e.adulto && e.limite != null && e.modo === "activar" && e.dias >= 3 && e.dias <= VENTANA && e.ritmo !== "lejos";
  const oficial = e.adulto && ultima?.peso != null;
  return (
    <div data-compe={e.activa ? "descarga" : "seguimiento"} style={caja}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div style={{ ...E.titulo, marginBottom: 0, minWidth: 0, overflowWrap: "anywhere" }}>🏆 {e.nombre || (en ? "My next competition" : "Mi próxima competición")}</div>
        <button onClick={() => { sfx && sfx("tap"); abrir(); }} style={{ ...E.enlace, marginTop: 0, flexShrink: 0, minHeight: 44 }}>{en ? "Edit" : "Editar"}</button>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "8px 0 4px" }}>
        <span style={{ fontSize: 46, lineHeight: 1, fontWeight: 900, color: T.au2, fontFamily: NUN }}>{cuantos}</span>
        <span><span style={{ display: "block", fontSize: 17, fontWeight: 900, color: T.t1, fontFamily: NUN }}>{unidad}</span>
          <span style={E.letra}><span>{fechaLarga(e.fecha, en)}</span>{e.limite != null && <> · <span>{en ? "up to" : "hasta"}</span> {kilos(e.limite, en)} kg</>}{c.categoria?.[0] === "+" && <> · <span>{c.categoria}</span> kg</>}</span></span>
      </div>
      {e.activa ? <div style={{ background: "rgba(201,162,39,0.14)", border: `2px solid ${ORO}`, borderRadius: 16, padding: "12px 14px", margin: "10px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 14, fontWeight: 900, fontFamily: NUN, color: T.t1 }}>
          <span>⚖️ {en ? "Weigh-in plan on" : "Descarga activada"}</span><span style={{ color: T.au2 }}>{en ? `Day ${e.dia} of ${e.total}` : `Día ${e.dia} de ${e.total}`}</span></div>
        <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,0.14)", marginTop: 9, overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: `${Math.min(100, (100 * e.dia) / e.total)}%`, background: ORO }} /></div>
      </div> : <Grafica e={e} hoy={v.hoy} en={en} T={T} />}
      {e.sobran != null && e.dias >= 0 && <div style={{ display: "flex", gap: 8, margin: "10px 0" }}>
        {dato(en ? "Today" : "Hoy", kilos(e.peso, en))}
        {e.sobran > 0 ? dato(en ? "To lose" : "Te sobran", `${kilos(e.sobran, en)} kg`) : dato(en ? "Margin" : "Margen", `${kilos(-e.sobran, en)} kg`)}
        {e.activa ? e.bajado > 0 && dato(en ? "Lost" : "Has bajado", `${kilos(e.bajado, en)} kg`) : e.sobran > 0 && e.dias > 7 && dato(en ? "Per week" : "Por semana", `${kilos(e.semana, en)} kg`)}
      </div>}
      {e.ritmo && e.dias >= 0 && <div role="status" style={{ fontSize: 15, fontWeight: 900, fontFamily: NUN, color: e.ritmo === "lejos" ? NARANJA : T.g2, margin: "4px 0 10px" }}>
        {e.ritmo === "enpeso" ? (en ? "✓ You’re already at your weight" : "✓ Ya estás en tu peso") : e.ritmo === "lejos" ? (en ? "Too far to lose it safely: consider the next category up" : "Demasiado lejos para bajarlo con salud: valora la categoría de arriba")
          : e.activa ? (en ? "✓ You’re on track" : "✓ Vas bien") : (en ? "✓ You’ll make it at a healthy pace" : "✓ Llegas a un ritmo sano")}</div>}
      {e.limite != null && e.peso == null && e.dias >= 0 && <div style={{ ...E.letra, margin: "4px 0 10px" }}>{en ? "Your next weigh-in will show whether you’ll make it." : "Con tu próximo pesaje sabrás si llegas."}</div>}
      {oficial && !e.activa && e.dias >= 0 && <div style={fila}><span><span>{en ? "Last official bodyweight" : "Último peso oficial"}</span> · {ultima.anio}</span><b style={{ color: T.t1 }}>{kilos(ultima.peso, en)} kg</b></div>}
      {!e.activa && e.limite != null && e.modo === "activar" && e.dias > VENTANA && <div style={fila}><span>{en ? "Weigh-in plan recommended" : "Descarga recomendada"}</span><b style={{ color: T.t1 }}>{fechaLarga(e.descargaDesde, en)}</b></div>}
      {e.activa && e.dias >= 0 && <div style={fila}><span>{en ? "Back to your usual plan" : "Vuelves a tu programación"}</span><b style={{ color: T.t1 }}>{fechaLarga(sumaDias(e.fecha, 1), en)}</b></div>}
      {puedeActivar && <button disabled={ocupado} onClick={() => responder("si")} style={{ ...E.hueco, ...apagado, marginTop: 10 }}>{en ? "Turn on the Weigh-in plan" : "Activar la Descarga"}</button>}
      {e.activa && <button disabled={ocupado} onClick={() => responder("volver")} style={{ ...(e.dias < 0 ? E.boton : E.hueco), ...apagado, marginTop: 10 }}>{e.dias < 0 ? (en ? "Back to my usual plan" : "Volver a la mía") : (en ? "Leave the Weigh-in plan" : "Dejar la Descarga")}</button>}
      {!e.activa && e.dias < 0 && <button disabled={ocupado} onClick={() => responder("cerrar")} style={{ ...E.boton, ...apagado, marginTop: 10 }}>{en ? "Add the next one" : "Añadir la siguiente"}</button>}
      {fallo}
    </div>);
}
