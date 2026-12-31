/** @jsxImportSource gbh-i18n-kg */
// 🏋️ Sinclair, la cuarta tabla de Ranking (29-dic-2026): las mismas tarjetas que Racha, Peso y Juego.
// Por defecto nadie sale: se entra y se sale con la casilla de encima, y el listado cambia al momento.
import React, { useEffect, useRef, useState } from "react";
import { conmigo } from "./rankingSinclair.js";
import { regional } from "./i18n/capa.js";

const NUN = "'Nunito',sans-serif", DM = "'DM Sans',sans-serif";
const MEDALLA = { 1: "👑", 2: "🥈", 3: "🥉" };
const FRENO = ["sin_historial", "sexo", "nombre", "edad"];   // con estos no se puede aparecer en el ranking

export default function RankingSinclair({ id, ambito, sexoMio, lang, T, sfx, rpc, alCambiar, irProgreso, fila }) {
  const en = lang === "en";
  const [r, setR] = useState(null);                  // null = cargando
  const [sexo, setSexo] = useState(sexoMio === "F" ? "F" : "M");
  const [fallo, setFallo] = useState(false);
  const firme = useRef(null);                        // lo último que confirmó el servidor
  const cola = useRef(Promise.resolve());            // si se marca y desmarca deprisa, manda la última
  const intento = useRef(0);                         // casilla
  const turno = useRef(0);                           // cargas
  const ultima = useRef(null);
  const cargar = async (callado) => {
    const n = ++turno.current;
    if (!callado) { setR(null); setFallo(false); }
    const x = await rpc("gbh_haltero_ranking", { p_profile: id, p_ambito: ambito });
    if (n !== turno.current) return;
    if (x?.ok) { firme.current = x; setR(x); } else if (!callado) setR({ error: true });
  };
  ultima.current = cargar;
  useEffect(() => { cargar(); return () => { turno.current++; }; }, [ambito, id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const marcar = (dentro) => {
    sfx && sfx("tap"); setFallo(false);
    setR((x) => conmigo(x, dentro));
    if (dentro && r.mio) setSexo(r.mio.sexo);
    const n = ++intento.current, t = ++turno.current;
    cola.current = cola.current.then(async () => {
      if (n !== intento.current) return;
      const x = await rpc("gbh_haltero_ajustes", { p_profile: id, p_activo: true, p_ranking: dentro, p_mayor: false });
      if (x?.ok) { firme.current = conmigo(firme.current, dentro); alCambiar && alCambiar(); }
      if (n !== intento.current) return;
      if (!x?.ok) { setFallo(true); if (t === turno.current) { setR(firme.current); return; } }
      await ultima.current(true);                    // si entre medias cambió de Global a Mi gimnasio, carga lo que se ve ahora
    });
  };

  const num = (n, dec) => Number(n).toLocaleString(regional(en), { minimumFractionDigits: dec, maximumFractionDigits: 2 });
  const letra = { fontSize: 13, color: T.t2, fontFamily: DM, lineHeight: 1.45 };
  const hueco = { background: "transparent", border: `2px solid ${T.g1}`, borderRadius: 14, padding: "12px 18px", color: T.t1, fontWeight: 900, fontSize: 14, fontFamily: NUN, cursor: "pointer" };
  const progreso = <button onClick={irProgreso} data-ir-haltero style={{ ...hueco, width: "100%", marginTop: 18 }}>🏋️ {en ? "Your progress" : "Tu progreso"}</button>;
  if (!r) return <div style={{ ...letra, textAlign: "center", padding: "40px 0" }}>{en ? "Loading…" : "Cargando…"}</div>;
  if (r.error) return <div role="alert" style={{ textAlign: "center", padding: "24px 0" }}>
    <div style={{ ...letra, marginBottom: 12 }}>{en ? "No connection. Try again in a while." : "Sin conexión. Prueba dentro de un rato."}</div>
    <button onClick={() => cargar()} style={hueco}>{en ? "Try again" : "Reintentar"}</button></div>;

  const cerrada = !r.dentro && FRENO.includes(r.motivo);
  const nota = {
    sin_historial: en ? "Import your Excel in “Your progress” to join." : "Importa tu Excel en «Tu progreso» para aparecer.",
    sexo: en ? "Complete your sex in your profile to join." : "Completa tu sexo en el perfil para aparecer.",
    edad: en ? "Complete your age in your profile to join." : "Completa tu edad en el perfil para aparecer.",
    nombre: en ? "The name in your profile doesn’t match the one in the Excel." : "El nombre de tu perfil no coincide con el del Excel.",
    sin_marca: en ? "You have no valid total this year yet." : "Este año aún no tienes un total válido.",
  }[r.motivo] || (en ? "The rest will see your name, your total and your Sinclair." : "Los demás verán tu nombre, tu total y tu Sinclair.");
  const filas = (r.filas || []).filter((f) => f.sexo === sexo).sort((a, b) => a.pos - b.pos);
  const campeones = (r.campeones || []).filter((c) => c.sexo === sexo);
  const pinta = (f, i, fuera) => fila({
    clave: `${sexo}-${f.yo ? "yo" : `${f.pos}-${f.nombre}`}`, i, yo: !!f.yo, primero: f.pos === 1 && !fuera, puesto: fuera ? "+10" : MEDALLA[f.pos] || f.pos, medalla: !fuera && f.pos <= 3,
    nombre: f.nombre, xp: f.xp, bo_color: f.bo_color, bo_equipados: f.bo_equipados, dato: num(f.sinclair, 2), pie: `${num(f.total, 0)} kg` });

  return (
    <div data-ranking-sinclair>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>{[["M", en ? "Men" : "Hombres"], ["F", en ? "Women" : "Mujeres"]].map(([k, t]) => (
        <button key={k} aria-pressed={sexo === k} onClick={() => { sfx && sfx("tap"); setSexo(k); }} style={{ flex: 1, padding: "9px 4px", borderRadius: 12, border: `1.5px solid ${sexo === k ? T.g2 : T.bW}`,
          background: sexo === k ? T.g3 : "transparent", color: sexo === k ? T.t1 : T.t2, fontWeight: 900, fontSize: 13, fontFamily: NUN, cursor: "pointer" }}>{t}</button>))}</div>
      <label data-casilla-sinclair style={{ display: "flex", alignItems: "center", gap: 12, background: T.bgWood, border: `2px solid ${r.dentro ? T.au1 : T.bW}`, borderRadius: 18, padding: "11px 14px", marginBottom: 12, cursor: cerrada ? "default" : "pointer" }}>
        <input type="checkbox" checked={!!r.dentro} disabled={cerrada} onChange={(e) => marcar(e.target.checked)} style={{ width: 24, height: 24, accentColor: T.g2, flexShrink: 0, margin: 0 }} />
        <span style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 14, fontWeight: 900, color: cerrada ? T.t2 : T.t1, fontFamily: NUN }}>{en ? "Show me in the ranking" : "Aparecer en el ranking"}</span>
          <span style={{ ...letra, display: "block", fontSize: 12 }}>{nota}</span></span>
      </label>
      {fallo && <div role="alert" style={{ ...letra, color: "#FF8A8A", textAlign: "center", marginBottom: 12 }}>{en ? "No connection. Nothing has changed; try again in a while." : "Sin conexión. No ha cambiado nada; prueba dentro de un rato."}</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        {filas.map((f, i) => pinta(f, i))}
        {r.yo && r.yo.sexo === sexo && <><div style={{ textAlign: "center", padding: "6px 0", color: T.t2, fontSize: 18, letterSpacing: 6 }}>···</div>{pinta(r.yo, 0, true)}</>}
      </div>
      {!filas.length && <div style={{ ...letra, fontSize: 14, textAlign: "center", padding: "26px 20px", background: T.bgWood, borderRadius: 22, border: `2px solid ${T.bW}` }}>{en ? "Nobody here yet this year." : "Este año todavía no hay nadie."}</div>}
      <div style={{ ...letra, fontSize: 12, textAlign: "center", marginTop: 12 }}>{en ? "It starts from zero every 1 January. Only totals with both lifts valid count." : "Empieza de cero cada 1 de enero. Solo cuentan los totales con los dos movimientos válidos."}</div>
      {campeones.length > 0 && <div style={{ marginTop: 16 }}><div style={{ ...letra, fontWeight: 800, marginBottom: 4 }}>{en ? "Champions of other years" : "Campeones de otros años"}</div>
        {campeones.map((c) => <div key={c.anio} style={{ ...letra, fontSize: 14, color: T.t1 }}>🏆 {c.anio} · {c.nombre} · {num(c.sinclair, 2)}</div>)}</div>}
      {progreso}
    </div>
  );
}
