// 🏋️ Halterofilia, dentro de Progreso (29-dic-2026). Solo la ve quien la enciende en Tú → Ajustes.
// Las marcas no se escriben: entran únicamente con el Excel que se descarga de la ficha en Tarima
// (fedehalter.org). El servidor funde cada importación con lo guardado (gbh_haltero_importar) y no duplica.
import React, { useEffect, useRef, useState } from "react";
import { AmbitoRanking, SinGimnasio, SinRedGimnasio } from "./RankingGimnasio.jsx";
import { regional } from "./i18n/capa.js";

const Grafica = React.lazy(() => import("./GraficaHaltero.jsx"));
const TARIMA = "https://fedehalter.org/tarima/buscar";
const XLSX = ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const NUN = "'Nunito',sans-serif", DM = "'DM Sans',sans-serif";

export const porque = (motivo, en) => ({
  no_es: en ? "This isn’t the Excel from the federation. Download it from your profile on Tarima and try again." : "Este no es el Excel de la federación. Descárgalo de tu ficha en Tarima y vuelve a probar.",
  editado: en ? "This Excel has been opened and saved with another program. Download it again and import it without opening it." : "Este Excel se ha abierto y guardado con otro programa. Descárgalo de nuevo e impórtalo sin abrirlo.",
  columnas: en ? "Some columns are missing. When you export, leave all 10 ticked." : "Faltan columnas. Al exportar, deja marcadas las 10.",
  vacio: en ? "This Excel has no competitions." : "Este Excel no trae ninguna competición.",
  fichero: en ? "We couldn’t read this Excel. Download it again from your profile on Tarima." : "No hemos podido leer este Excel. Descárgalo otra vez de tu ficha en Tarima.",
  otro_deportista: en ? "This Excel belongs to another athlete. Your history hasn’t changed." : "Este Excel es de otro deportista. Tu historial no ha cambiado.",
  antiguo: en ? "You’ve already imported a newer Excel. Download today’s to update." : "Ya importaste un Excel más reciente. Descarga el de hoy para actualizar.",
  sin_sexo: en ? "Complete your sex in your profile first: Sinclair is calculated differently for men and women." : "Completa antes tu sexo en el perfil: el Sinclair se calcula distinto en hombres y mujeres.",
  sexo_no_cuadra: en ? "The Sinclair in this Excel doesn’t match the sex in your profile. Check your profile." : "El Sinclair de este Excel no encaja con el sexo de tu perfil. Revisa tu perfil.",
  en_otra_cuenta: en ? "This history is already in another account." : "Este historial ya está en otra cuenta.",
}[motivo] || (en ? "No connection. Nothing has changed; try again in a while." : "Sin conexión. No ha cambiado nada; prueba dentro de un rato."));

export const mejores = (filas, anio) => {
  const de = anio ? filas.filter((f) => f.anio === anio) : filas;
  const max = (k) => de.reduce((m, f) => (f[k] > (m ?? 0) ? f[k] : m), null);
  return { arrancada: max("arrancada"), dosTiempos: max("dosTiempos"), total: max("total"), sinclair: max("sinclair") };
};

const estilos = (T) => ({
  caja: { background: T.bgWood, border: `2px solid ${T.bW}`, borderRadius: 22, padding: "16px 16px", marginBottom: 14 },
  titulo: { fontSize: 16, fontWeight: 900, color: T.t1, fontFamily: NUN, marginBottom: 10 },
  letra: { fontSize: 14, color: T.t2, fontFamily: DM, lineHeight: 1.5 },
  boton: { width: "100%", background: `linear-gradient(135deg,${T.g1},${T.g2})`, border: "none", borderRadius: 14, padding: "13px 16px", color: T.t1, fontWeight: 900, fontSize: 15, fontFamily: NUN, cursor: "pointer" },
  hueco: { width: "100%", background: "transparent", border: `2px solid ${T.g1}`, borderRadius: 14, padding: "11px 16px", color: T.t1, fontWeight: 900, fontSize: 14, fontFamily: NUN, cursor: "pointer" },
  enlace: { background: "none", border: "none", padding: "10px 4px", color: T.t2, fontSize: 13, fontWeight: 700, fontFamily: DM, textDecoration: "underline", cursor: "pointer" },
});
const chip = (T, a) => ({ flex: 1, padding: "9px 4px", borderRadius: 11, border: `1.5px solid ${a ? T.g2 : T.bW}`, background: a ? T.g3 : "transparent", color: a ? T.t1 : T.t2, fontWeight: 900, fontSize: 12.5, fontFamily: NUN, cursor: "pointer" });

export default function Halterofilia({ id, datos, recargar, pesoHoy, lang, T, sfx, rpc, leer, guardar }) {
  const en = lang === "en", E = estilos(T), anio = new Date().getFullYear();
  const entrada = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null);          // { mal, texto }
  const [ver, setVer] = useState("marcas");
  const [todas, setTodas] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const filas = datos?.filas || [];
  const num = (n, k) => (n == null ? "—" : Number(n).toLocaleString(regional(en), k === "sinclair" ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 2 }));

  const importar = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";                             // deja volver a elegir el mismo fichero
    if (!f || ocupado) return;
    setOcupado(true); setAviso(null);
    let motivo = "no_es";
    try {
      if (f.size > 2e6) throw Object.assign(new Error(), { motivo });
      const { leerTarima } = await import("./excelTarima.js");
      const h = leerTarima(new Uint8Array(await f.arrayBuffer()));
      const r = await rpc("gbh_haltero_importar", { p_profile: id, p_deportista: h.deportista, p_exportado: h.exportado, p_filas: h.filas });
      motivo = r ? r.motivo : "red";
      if (r?.ok) {
        await recargar();
        sfx && sfx("coin");
        setAviso({ texto: r.nuevas + r.actualizadas === 0
          ? (en ? "You were already up to date: no new competitions." : "Ya estabas al día: ninguna competición nueva.")
          : (en ? `New: ${r.nuevas} · Updated: ${r.actualizadas} · Unchanged: ${r.iguales}` : `Nuevas: ${r.nuevas} · Actualizadas: ${r.actualizadas} · Sin cambios: ${r.iguales}`) });
        setOcupado(false);
        return;
      }
    } catch (err) { motivo = err.motivo || "red"; }
    setAviso({ mal: true, texto: porque(motivo, en) });
    setOcupado(false);
  };
  const borrar = async () => {
    setOcupado(true);
    const r = await rpc("gbh_haltero_borrar", { p_profile: id });
    if (r?.ok) { await recargar(); setAviso(null); } else setAviso({ mal: true, texto: porque("red", en) });
    setBorrando(false); setOcupado(false);
  };

  const elegir = (
    <>
      <input ref={entrada} type="file" accept={XLSX} onChange={importar} style={{ display: "none" }} data-haltero-excel />
      <button disabled={ocupado} onClick={() => { sfx && sfx("tap"); entrada.current?.click(); }} style={{ ...E.boton, opacity: ocupado ? 0.6 : 1 }}>
        {ocupado ? (en ? "Reading…" : "Leyendo…") : filas.length ? (en ? "Update with a new Excel" : "Actualizar con un Excel nuevo") : (en ? "Import Excel" : "Importar Excel")}</button>
      {aviso && <div role="status" style={{ ...E.letra, marginTop: 10, textAlign: "center", fontWeight: 700, color: aviso.mal ? "#FF8A8A" : T.g2 }}>{aviso.texto}</div>}
    </>
  );
  const irTarima = <button onClick={() => window.open(TARIMA, "_blank", "noopener")} style={{ ...E.hueco, marginBottom: 10 }}>{en ? "Open the federation’s website" : "Abrir la web de la federación"}</button>;

  if (!datos) return <div style={{ ...E.letra, textAlign: "center", padding: 30 }}>{en ? "Loading…" : "Cargando…"}</div>;
  if (datos.error) return (
    <div style={{ ...E.caja, textAlign: "center" }} role="alert">
      <div style={{ ...E.letra, marginBottom: 12 }}>{en ? "We couldn’t load your lifting history." : "No hemos podido cargar tu historial de halterofilia."}</div>
      <button onClick={recargar} style={E.hueco}>{en ? "Try again" : "Reintentar"}</button>
    </div>
  );

  if (!filas.length) return (
    <div data-haltero="vacio">
      <div style={E.caja}>
        <div style={E.titulo}>{en ? "Bring your official results" : "Trae tus marcas oficiales"}</div>
        {[en ? "Search for your name on the federation’s website and open your profile." : "Busca tu nombre en la web de la federación y abre tu ficha.",
          en ? "Tap Export, choose Excel and leave all 10 columns ticked." : "Toca Exportar, elige Excel y deja marcadas las 10 columnas.",
          en ? "Come back and import the file without opening it." : "Vuelve aquí e importa el archivo sin abrirlo."].map((t, i) => (
          <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 12 }}>
            <span style={{ flexShrink: 0, width: 26, height: 26, borderRadius: 13, background: T.g3, color: T.t1, fontWeight: 900, fontSize: 14, fontFamily: NUN, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
            <span style={{ ...E.letra, color: T.t1, paddingTop: 2 }}>{t}</span>
          </div>))}
        {irTarima}{elegir}
      </div>
    </div>
  );

  const hoy = mejores(filas, anio), siempre = mejores(filas);
  const nombres = { arrancada: en ? "Snatch" : "Arrancada", dosTiempos: en ? "Clean & jerk" : "Dos tiempos", total: "Total", sinclair: "Sinclair", peso: en ? "Bodyweight" : "Peso corporal" };
  const serie = { marcas: ["arrancada", "dosTiempos"], total: ["total"], sinclair: ["sinclair"] }[ver];
  const puntos = filas.slice().reverse().map((f, i) => ({ ...f, i, sinclair: f.total == null ? null : f.sinclair })); // con un solo movimiento válido, la federación da un Sinclair a medias
  const lista = todas ? filas : filas.slice(0, 6);
  return (
    <div data-haltero="historial">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        {["arrancada", "dosTiempos", "total", "sinclair"].map((k) => (
          <div key={k} data-marca={k} style={{ background: T.bgWood, border: `2px solid ${T.bW}`, borderRadius: 18, padding: "12px 14px" }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: T.t2, fontFamily: DM }}>{nombres[k]}</div>
            <div style={{ fontSize: 25, fontWeight: 900, color: T.au2, fontFamily: NUN, lineHeight: 1.25 }}>{num(siempre[k], k)}{k !== "sinclair" && siempre[k] != null && <span style={{ fontSize: 14 }}> kg</span>}</div>
            <div style={{ fontSize: 12.5, color: T.t1, fontFamily: DM }}><span style={{ color: T.t2 }}>{anio}:</span> <b>{num(hoy[k], k)}</b></div>
          </div>))}
      </div>

      <div style={E.caja}>
        <div style={E.titulo}>{en ? "Your progress" : "Tu evolución"}</div>
        <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
          {[["marcas", en ? "Lifts" : "Movimientos"], ["total", "Total"], ["sinclair", "Sinclair"]].map(([k, t]) => (
            <button key={k} aria-pressed={ver === k} onClick={() => { sfx && sfx("tap"); setVer(k); }} style={chip(T, ver === k)}>{t}</button>))}
        </div>
        {ver === "marcas" && <div style={{ display: "flex", gap: 14, fontSize: 12, fontWeight: 700, color: T.t2, fontFamily: DM }}>
          <span><span style={{ color: T.blue }}>●</span> {nombres.arrancada}</span><span><span style={{ color: T.au2 }}>●</span> {nombres.dosTiempos}</span></div>}
        <React.Suspense fallback={<div style={{ height: 320 }} />}>
          <Grafica datos={puntos} series={serie} nombres={nombres} num={num} pesoHoy={pesoHoy} T={T} />
        </React.Suspense>
        {pesoHoy ? <div style={{ fontSize: 12, color: T.t2, fontFamily: DM, marginTop: 4 }}>- - {en ? "Your weight in the app today" : "Tu peso hoy en la app"}: <b style={{ color: T.t1 }}>{num(pesoHoy)} kg</b></div> : null}
      </div>

      <div style={E.caja}>
        <div style={E.titulo}>{en ? "Competitions" : "Competiciones"} ({filas.length})</div>
        {lista.map((f, i) => (
          <div key={i} data-competicion style={{ padding: "10px 0", borderTop: i ? `1px solid ${T.bW}` : "none" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: T.t1, fontFamily: NUN, overflowWrap: "anywhere" }}>{f.competicion}</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: T.au2, fontFamily: NUN, flexShrink: 0 }}>{f.puesto ? (en ? `#${f.puesto} · ` : `${f.puesto}.º · `) : ""}{f.anio}</span>
            </div>
            <div style={{ fontSize: 13, color: T.t1, fontFamily: DM, marginTop: 3 }}>{num(f.arrancada)} + {num(f.dosTiempos)} = <b>{num(f.total)}</b>{f.sinclair != null && <span style={{ color: T.t2 }}> · Sinclair {num(f.sinclair, "sinclair")}</span>}</div>
            <div style={{ fontSize: 12, color: T.t2, fontFamily: DM, marginTop: 2 }}>{[f.cat, f.peso != null && `${num(f.peso)} kg`, f.club].filter(Boolean).join(" · ")}</div>
          </div>))}
        {filas.length > 6 && <button onClick={() => setTodas(!todas)} style={{ ...E.hueco, marginTop: 8 }}>{todas ? (en ? "See fewer" : "Ver menos") : (en ? "See all" : "Ver todas")}</button>}
      </div>

      <RankingSinclair id={id} datos={datos} recargar={recargar} num={num} E={E} {...{ en, lang, T, sfx, rpc, leer, guardar }} />

      <div style={E.caja}>
        {irTarima}{elegir}
        <div style={{ ...E.letra, fontSize: 12.5, marginTop: 12, textAlign: "center" }}>{en ? "Source: Spanish Weightlifting Federation" : "Fuente: Real Federación Española de Halterofilia"}
          {datos.exportado && <><br />{en ? "Excel from" : "Excel del"} {new Date(datos.exportado).toLocaleDateString(regional(en), { day: "numeric", month: "long", year: "numeric" })}</>}</div>
        <div style={{ textAlign: "center" }}>{borrando
          ? <><div style={{ ...E.letra, color: T.t1, margin: "10px 0" }}>{en ? "Delete your whole lifting history from the app?" : "¿Borrar de la app todo tu historial de halterofilia?"}</div>
            <div style={{ display: "flex", gap: 8 }}><button onClick={() => setBorrando(false)} style={E.hueco}>{en ? "Keep it" : "Conservarlo"}</button><button disabled={ocupado} onClick={borrar} style={{ ...E.hueco, borderColor: T.red }}>{en ? "Delete" : "Borrar"}</button></div></>
          : <button onClick={() => setBorrando(true)} style={E.enlace}>{en ? "Delete my history" : "Borrar mi historial"}</button>}</div>
      </div>
    </div>
  );
}

function RankingSinclair({ id, datos, recargar, num, E, en, lang, T, sfx, rpc, leer, guardar }) {
  const [ambito, setAmbito] = useState("global");
  const [sexo, setSexo] = useState(datos.sexo === "F" ? "F" : "M");
  const [r, setR] = useState(null);                  // null = cargando
  const [mayor, setMayor] = useState(false);
  const [error, setError] = useState(false);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let vivo = true;
    setR(null);
    rpc("gbh_haltero_ranking", { p_profile: id, p_ambito: ambito }).then((x) => { if (vivo) setR(x?.ok ? x : { error: true }); });
    return () => { vivo = false; };
  }, [ambito, vez, datos]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ajustar = async (dentro) => {
    setError(false);
    const x = await rpc("gbh_haltero_ajustes", { p_profile: id, p_activo: true, p_ranking: dentro, p_mayor: dentro && mayor });
    if (x?.ok) { sfx && sfx("tap"); await recargar(); } else setError(true);
  };
  const filas = (r?.filas || []).filter((f) => f.sexo === sexo);
  const fuera = r?.yo && r.yo.sexo === sexo && !filas.some((f) => f.yo) ? [{ ...r.yo, yo: true, pos: "+10" }] : [];
  const campeones = (r?.campeones || []).filter((c) => c.sexo === sexo);
  const linea = (f, i) => (
    <div key={i} data-puesto={f.pos} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 12, marginBottom: 6, background: f.yo ? T.g3 : "rgba(255,255,255,0.05)" }}>
      <span style={{ width: 30, fontSize: 15, fontWeight: 900, color: T.au2, fontFamily: NUN }}>{{ 1: "🥇", 2: "🥈", 3: "🥉" }[f.pos] || f.pos}</span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 800, color: T.t1, fontFamily: NUN, overflowWrap: "anywhere" }}>{f.nombre}</span>
      <span style={{ textAlign: "right", fontFamily: DM }}><b style={{ fontSize: 15, color: T.t1 }}>{num(f.sinclair, "sinclair")}</b><span style={{ display: "block", fontSize: 11.5, color: T.t2 }}>{num(f.total)} kg</span></span>
    </div>
  );
  return (
    <div style={E.caja} data-haltero-ranking>
      <div style={E.titulo}>{en ? "Sinclair ranking" : "Ranking Sinclair"} {r?.anio || ""}</div>
      <AmbitoRanking ambito={ambito} elegir={(a) => { sfx && sfx("tap"); setAmbito(a); }} lang={lang} T={T} />
      {!r ? <div style={{ ...E.letra, textAlign: "center", padding: 16 }}>{en ? "Loading…" : "Cargando…"}</div>
        : r.error ? (ambito === "gym" ? <SinRedGimnasio lang={lang} T={T} reintentar={() => setVez(vez + 1)} />
          : <button onClick={() => setVez(vez + 1)} style={E.hueco}>{en ? "Try again" : "Reintentar"}</button>)
        : ambito === "gym" && !r.gimnasio ? <SinGimnasio id={id} lang={lang} T={T} rpc={rpc} leer={leer} guardar={guardar} alUnirse={() => setVez(vez + 1)} />
        : <>
          {ambito === "gym" && <div style={{ textAlign: "center", fontSize: 15, fontWeight: 900, color: T.t1, marginBottom: 10, fontFamily: NUN, overflowWrap: "anywhere" }}>{r.gimnasio}</div>}
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>{[["M", en ? "Men" : "Hombres"], ["F", en ? "Women" : "Mujeres"]].map(([k, t]) => (
            <button key={k} aria-pressed={sexo === k} onClick={() => { sfx && sfx("tap"); setSexo(k); }} style={chip(T, sexo === k)}>{t}</button>))}</div>
          {filas.length + fuera.length ? [...filas, ...fuera].map(linea) : <div style={{ ...E.letra, textAlign: "center", padding: "8px 0 4px" }}>{en ? "Nobody here yet this year." : "Este año todavía no hay nadie."}</div>}
          {campeones.length > 0 && <div style={{ marginTop: 12 }}><div style={{ ...E.letra, fontWeight: 800, marginBottom: 4 }}>{en ? "Champions of other years" : "Campeones de otros años"}</div>
            {campeones.map((c) => <div key={c.anio} style={{ ...E.letra, color: T.t1 }}>🏆 {c.anio} · {c.nombre} · {num(c.sinclair, "sinclair")}</div>)}</div>}
        </>}
      <div style={{ borderTop: `1px solid ${T.bW}`, marginTop: 12, paddingTop: 12 }}>
        {datos.ranking ? <>
          {!datos.nombre_ok && <div style={{ ...E.letra, color: T.au2, marginBottom: 6 }}>{en ? "You don’t show up yet: the name in your profile doesn’t match the one in the Excel." : "Todavía no sales: el nombre de tu perfil no coincide con el del Excel."}</div>}
          <div style={{ ...E.letra, fontSize: 13 }}>{en ? "It starts from zero every 1 January. Only totals with both lifts valid count." : "Empieza de cero cada 1 de enero. Solo cuentan los totales con los dos movimientos válidos."}</div>
          <button onClick={() => ajustar(false)} style={{ ...E.enlace, paddingLeft: 0 }}>{en ? "Leave the ranking" : "Salir del ranking"}</button>
        </> : <>
          <div style={{ ...E.letra, marginBottom: 10 }}>{en ? "If you join, the rest will see your name, your total and your Sinclair. You can leave whenever you like." : "Si entras, los demás verán tu nombre, tu total y tu Sinclair. Puedes salir cuando quieras."}</div>
          <label style={{ display: "flex", alignItems: "center", gap: 10, ...E.letra, color: T.t1, marginBottom: 12, cursor: "pointer" }}>
            <input type="checkbox" checked={mayor} onChange={(e) => setMayor(e.target.checked)} style={{ width: 22, height: 22, accentColor: T.g2, flexShrink: 0 }} />
            <span>{en ? "I’m 18 or over" : "Tengo 18 años o más"}</span></label>
          <button disabled={!mayor} onClick={() => ajustar(true)} style={{ ...E.boton, opacity: mayor ? 1 : 0.45 }}>{en ? "Join the ranking" : "Entrar en el ranking"}</button>
        </>}
        {error && <div role="alert" style={{ ...E.letra, color: "#FF8A8A", marginTop: 8 }}>{porque("red", en)}</div>}
      </div>
    </div>
  );
}
