/** @jsxImportSource gbh-i18n-kg */
// 🏋️ Halterofilia, dentro de Progreso (29-dic-2026). Solo la ve quien la enciende en Tú → Ajustes.
// Las marcas no se escriben: entran únicamente con el Excel que se descarga de la ficha en Tarima
// (fedehalter.org). El servidor funde cada importación con lo guardado (gbh_haltero_importar) y no duplica.
import React, { useEffect, useRef, useState } from "react";
import { regional } from "./i18n/capa.js";
import ProximaCompeticion from "./ProximaCompeticion.jsx";
import Federaciones, { FEDERACIONES, LogoFederacion } from "./Federaciones.jsx";
import { federacionesDelHuso } from "./federacionPorHuso.js";
import BuscaMarcas, { porqueFed } from "./BuscaMarcas.jsx";
import { Bandera, nombrePais } from "./Desplegable.jsx";
import { Atras, NIVEL_DETALLE } from "./atras.js";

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

export default function Halterofilia({ id, datos, recargar, pesoHoy, lang, T, sfx, rpc, marcasFed, editarCompe, onEditado, onCambioDieta }) {
  const en = lang === "en", E = estilos(T), anio = new Date().getFullYear();
  const entrada = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  const [parte, setParte] = useState("importar");   // importar | marcas | evolucion | historial
  const [aviso, setAviso] = useState(null);          // { mal, texto }
  useEffect(() => { if (editarCompe) setParte("marcas"); }, [editarCompe]);   // viene de «Cambiar de categoría»
  const [ver, setVer] = useState("marcas");
  const [todas, setTodas] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [tocada, setTocada] = useState(null);        // la que se acaba de tocar, mientras se guarda
  const [eligiendo, setEligiendo] = useState(false);  // los logos solo salen sin federación o al tocar «Cambiar de federación»
  const filas = datos?.filas || [];
  // Sin federación guardada se propone la de su país. No se guarda sola: se guarda al traer marcas o al elegir.
  const guardada = tocada || datos?.federacion || null;
  const propias = datos && !guardada && !filas.length ? federacionesDelHuso(FEDERACIONES) : [];
  const propuesta = propias.length === 1 ? propias[0].id : null;
  const fed = guardada || propuesta, laFed = FEDERACIONES.find((f) => f.id === fed);
  // Las que se buscan por nombre: el servidor dice cuáles están abiertas para esta cuenta. null = aún no lo sabemos.
  const [abiertas, setAbiertas] = useState(null);
  const porNombre = !!laFed && !laFed.lista, abierta = porNombre && !!abiertas?.includes(fed);
  useEffect(() => {
    if (!porNombre || abiertas) return;
    let vivo = true;
    marcasFed("estado", {}).then((r) => { if (vivo) setAbiertas(r?.federaciones || []); });
    return () => { vivo = false; };
  }, [porNombre]);
  const ponFed = async (f) => {
    if (ocupado) return;
    setEligiendo(false);
    if (f === guardada) return;
    sfx && sfx("tap"); setTocada(f); setAviso(null); setBorrando(false);
    const r = await rpc("gbh_haltero_federacion", { p_profile: id, p_fed: f });
    if (r?.ok) await recargar(); else setAviso({ mal: true, texto: porque("red", en) });
    setTocada((t) => (t === f ? null : t));          // guardada, ya viene en `datos`; sin conexión, vuelve la que había
  };
  // Se guarda ANTES de traer nada: unas marcas sin federación se leerían como españolas.
  const conFed = async (ruta, cuerpo) => {
    if (ruta === "importar" && propuesta) { const r = await rpc("gbh_haltero_federacion", { p_profile: id, p_fed: propuesta }); if (!r?.ok) return { ok: false, motivo: "red" }; }
    return marcasFed(ruta, cuerpo);
  };
  const num = (n, k) => (n == null ? "—" : Number(n).toLocaleString(regional(en), k === "sinclair" ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 2 }));

  const cuenta = (r) => (r.nuevas + r.actualizadas === 0
    ? (en ? "You were already up to date: no new competitions." : "Ya estabas al día: ninguna competición nueva.")
    : (en ? `New: ${r.nuevas} · Updated: ${r.actualizadas} · Unchanged: ${r.iguales}` : `Nuevas: ${r.nuevas} · Actualizadas: ${r.actualizadas} · Sin cambios: ${r.iguales}`));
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
        setAviso({ texto: cuenta(r) });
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

  const pie = (<>
        {filas.length > 0 && <>
          <div style={{ ...E.letra, fontSize: 12.5, marginTop: 12, textAlign: "center" }}>
            {datos.exportado && <>{laFed?.lista ? (en ? "Excel from" : "Excel del") : (en ? "Updated on" : "Actualizado el")} {new Date(datos.exportado).toLocaleDateString(regional(en), { day: "numeric", month: "long", year: "numeric" })}</>}</div>
          <div style={{ textAlign: "center" }}>{borrando
            ? <><div style={{ ...E.letra, color: T.t1, margin: "10px 0" }}>{en ? "Delete your whole lifting history from the app?" : "¿Borrar de la app todo tu historial de halterofilia?"}</div>
              <div style={{ display: "flex", gap: 8 }}><button onClick={() => setBorrando(false)} style={E.hueco}>{en ? "Keep it" : "Conservarlo"}</button><button disabled={ocupado} onClick={borrar} style={{ ...E.hueco, borderColor: T.red }}>{en ? "Delete" : "Borrar"}</button></div></>
            : <button onClick={() => setBorrando(true)} style={E.enlace}>{en ? "Delete my history" : "Borrar mi historial"}</button>}</div>
        </>}
  </>);

  if (!datos) return <div style={{ ...E.letra, textAlign: "center", padding: 30 }}>{en ? "Loading…" : "Cargando…"}</div>;
  if (datos.error) return (
    <div style={{ ...E.caja, textAlign: "center" }} role="alert">
      <div style={{ ...E.letra, marginBottom: 12 }}>{en ? "We couldn’t load your lifting history." : "No hemos podido cargar tu historial de halterofilia."}</div>
      <button onClick={recargar} style={E.hueco}>{en ? "Try again" : "Reintentar"}</button>
    </div>
  );

  const hoy = mejores(filas, anio), siempre = mejores(filas);
  const nombres = { arrancada: en ? "Snatch" : "Arrancada", dosTiempos: en ? "Clean & jerk" : "Dos tiempos", total: "Total", sinclair: "Sinclair", peso: en ? "Bodyweight" : "Peso corporal" };
  const serie = { marcas: ["arrancada", "dosTiempos"], total: ["total"], sinclair: ["sinclair"] }[ver];
  const puntos = filas.slice().reverse().map((f, i) => ({ ...f, i, sinclair: f.total == null ? null : f.sinclair })); // con un solo movimiento válido, la federación da un Sinclair a medias
  const lista = todas ? filas : filas.slice(0, 6);
  const pasos = [en ? "Search for your name on the federation’s website and open your profile." : "Busca tu nombre en la web de la federación y abre tu ficha.",
    en ? "Tap Export, choose Excel and leave all 10 columns ticked." : "Toca Exportar, elige Excel y deja marcadas las 10 columnas.",
    en ? "Come back and import the file without opening it." : "Vuelve aquí e importa el archivo sin abrirlo."];
  const pestanas = [["importar", en ? "Import" : "Importar"], ["marcas", en ? "Results" : "Marcas"], ["evolucion", en ? "Progress" : "Evolución"], ["historial", en ? "History" : "Historial"]];
  return (
    <div data-haltero={parte}>
      <div role="tablist" style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 14 }}>
        {pestanas.map(([k, t]) => <button key={k} role="tab" aria-selected={parte === k} onClick={() => { sfx && sfx("tap"); setParte(k); setEligiendo(false); }} style={{ ...chip(T, parte === k), flex: "1 1 auto", padding: "10px 6px" }}>{t}</button>)}
      </div>

      {parte === "importar" && <div style={E.caja}>
        {(!laFed || eligiendo) && <Federaciones elegida={fed} alElegir={ponFed} en={en} T={T} propias={eligiendo ? [] : propias} />}
        {laFed && eligiendo && <div style={{ textAlign: "center" }}><Atras nivel={NIVEL_DETALLE} cerrar={() => setEligiendo(false)} />
          <button onClick={() => { sfx && sfx("tap"); setEligiendo(false); }} style={E.enlace}>{en ? "Keep the one I have" : "Dejar la que tengo"}</button></div>}
        {laFed && !eligiendo && <div data-mi-federacion={fed}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <LogoFederacion f={laFed} />
            <div style={{ flex: 1, minWidth: 0 }}>
              {propuesta && <div data-segun-pais style={{ ...E.letra, fontSize: 12.5, lineHeight: 1.3 }}>{en ? "Based on your country" : "Según tu país"}</div>}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Bandera code={fed.slice(0, 2)} w={26} /><span style={{ ...E.titulo, marginBottom: 0 }}>{nombrePais(fed.slice(0, 2), en, laFed.pais)}</span></div>
              <div translate="no" style={{ ...E.letra, fontSize: 12.5, lineHeight: 1.3, marginTop: 3, overflowWrap: "anywhere" }}>{laFed.nombre}</div>
              <button data-cambiar-federacion onClick={() => { sfx && sfx("tap"); setAviso(null); setBorrando(false); setEligiendo(true); }} style={{ ...E.enlace, minHeight: 44, padding: 0 }}>{en ? "Change federation" : "Cambiar de federación"}</button>
            </div>
          </div>
          {porNombre && <div data-nota-logos style={{ ...E.letra, fontSize: 12.5, lineHeight: 1.4, marginBottom: 12 }}>{en ? "Logos only identify each federation: there is no sponsorship or collaboration." : "Los logos solo identifican a cada federación: no hay patrocinio ni colaboración."}</div>}
        </div>}
        {porNombre && !eligiendo && !abiertas && <div style={{ ...E.letra, textAlign: "center" }}>{en ? "Loading…" : "Cargando…"}</div>}
        {abierta && !eligiendo && <BuscaMarcas key={fed} fed={fed} deportista={datos.deportista} pedir={conFed} ponAviso={setAviso} porque={(m) => porqueFed(m, en) || porque(m, en)} num={num} en={en} T={T} E={E} sfx={sfx}
          alTraer={async (r) => { await recargar(); sfx && sfx("coin"); setAviso({ texto: cuenta(r) }); }} />}
        {porNombre && !eligiendo && abiertas && !abierta && <div data-fed-espera>
          <div style={{ ...E.letra, color: T.t1, marginBottom: 8 }}>{en ? "Not available yet: we’re waiting for news from this federation." : "Todavía no está disponible: estamos a la espera de noticias de esta federación."}</div>
          <div style={{ ...E.letra, marginBottom: 14 }}>{en ? "Meanwhile, you can add your next competition and Bo will help you make weight." : "Mientras tanto, puedes apuntar tu próxima competición y Bo te ayuda a llegar al peso."}</div>
          <button onClick={() => { sfx && sfx("tap"); setParte("marcas"); }} style={E.boton}>{en ? "Add my next competition" : "Apuntar mi próxima competición"}</button>
        </div>}
        {aviso && !laFed?.lista && <div role="status" style={{ ...E.letra, marginTop: 10, textAlign: "center", fontWeight: 700, color: aviso.mal ? "#FF8A8A" : T.g2 }}>{aviso.texto}</div>}
        {porNombre && !eligiendo && pie}
        {laFed?.lista && !eligiendo && <>
        <div style={E.titulo}>{en ? "Bring your official results" : "Trae tus marcas oficiales"}</div>
        {pasos.map((t, i) => (
          <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 12 }}>
            <span style={{ flexShrink: 0, width: 26, height: 26, borderRadius: 13, background: T.g3, color: T.t1, fontWeight: 900, fontSize: 14, fontFamily: NUN, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
            <span style={{ ...E.letra, color: T.t1, paddingTop: 2 }}>{t}</span>
          </div>))}
        {/* Condición de la RFEH para usar su logo (30-dic-2026): decir de dónde salen los datos y que no hay patrocinio ni colaboración. */}
        <div data-nota-fed style={{ ...E.letra, fontSize: 12.5, lineHeight: 1.4, marginBottom: 14 }}>{en ? "Data taken from the public section of the website of the Spanish Weightlifting Federation (RFEH). This app is not sponsored by the RFEH and is not a collaboration with it." : "Datos extraídos de la web de la Real Federación Española de Halterofilia (RFEH) a través de su parte pública. Esta app no está patrocinada por la RFEH ni es una colaboración con ella."}</div>
        {irTarima}{elegir}
        {pie}
        </>}
      </div>}

      {parte === "marcas" && <ProximaCompeticion id={id} rpc={rpc} lang={lang} T={T} E={E} sfx={sfx} ultima={filas[0]} editarYa={editarCompe} onEditado={onEditado} onCambioDieta={onCambioDieta} />}
      {parte !== "importar" && !filas.length && <div style={{ ...E.caja, textAlign: "center" }}>
        <div style={{ ...E.letra, marginBottom: 12 }}>{!laFed ? (en ? "Choose your federation to bring your results." : "Elige tu federación para traer tus marcas.") : laFed.lista ? (en ? "Import your Excel to see it here." : "Importa tu Excel para verlo aquí.") : abierta ? (en ? "Bring your official results to see them here." : "Trae tus marcas oficiales para verlas aquí.") : (en ? "You’ll see it here when your federation is available." : "Lo verás aquí cuando tu federación esté disponible.")}</div>
        <button onClick={() => { sfx && sfx("tap"); setParte("importar"); setEligiendo(!laFed?.lista && !abierta); }} style={porNombre && !abierta ? E.hueco : E.boton}>{laFed?.lista ? (en ? "Import Excel" : "Importar Excel") : abierta ? (en ? "Search my results" : "Buscar mis marcas") : (en ? "See federations" : "Ver federaciones")}</button>
      </div>}

      {parte === "marcas" && filas.length > 0 && <>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
          {["arrancada", "dosTiempos", "total", "sinclair"].map((k) => (
            <div key={k} data-marca={k} style={{ background: T.bgWood, border: `2px solid ${T.bW}`, borderRadius: 18, padding: "12px 14px" }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: T.t2, fontFamily: DM }}>{nombres[k]}</div>
              <div style={{ fontSize: 25, fontWeight: 900, color: T.au2, fontFamily: NUN, lineHeight: 1.25 }}>{num(siempre[k], k)}{k !== "sinclair" && siempre[k] != null && <span style={{ fontSize: 14 }}> kg</span>}</div>
              <div style={{ fontSize: 12.5, color: T.t1, fontFamily: DM }}><span style={{ color: T.t2 }}>{anio}:</span> <b>{num(hoy[k], k)}</b></div>
            </div>))}
        </div>
      </>}

      {parte === "evolucion" && filas.length > 0 && <>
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
      </>}

      {parte === "historial" && filas.length > 0 && <>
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
      </>}
    </div>
  );
}
