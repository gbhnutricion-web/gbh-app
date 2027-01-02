/** @jsxImportSource react */
// ═══ INFORME DE LA SEMANA (2-ene-2027) ═══
// Lo mismo que el correo del domingo, dentro de la app: de domingo a sábado, la última semana cerrada.
// Las cuentas salen de `motorInforme.js` y las frases de `informeFrases.js`, las dos iguales que en el servidor.
// Con el JSX de React y no con el de la app: los textos ya vienen en el idioma del paciente y los pesos
// en su unidad, y una segunda pasada los volvería a traducir.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Atras } from "./atras.js";
import { conIconos } from "./iconosJsx.js";
import { MIN_DIAS, META_PASOS, META_SUENO, TOMAS, leerInforme, ultimoSabado } from "./motorInforme.js";
import { conDatos, fechaCorta, fichas, mensajes, miles, pesoDicho, plural, porCiento, rachaDicha, textosDe } from "./informeFrases.js";

const TIT = "'Nunito',sans-serif", TXT = "'DM Sans',sans-serif";
const ORO = "#E0B94B", VERDE = "#2D9B5A", CLARO = "#4DC97A", SUAVE = "rgba(255,255,255,0.72)", LINEA = "rgba(255,255,255,0.10)";
const FUERTE = "#F4D37B";
const IC_TOMA = { Desayuno: "☀️", Almuerzo: "🍎", Comida: "🍽️", Merienda: "🥤", Cena: "🌙" };
// Cada estado, con signo además de color: se lee igual sin distinguir los colores.
// Son los tres botones de «Mi plan»; los registros viejos «menos» y «anadida» van como «cambiada».
const SIGNO = {
  seguida: ["✓", VERDE, "#fff"],
  fuera: ["≠", "#E9CF86", "#4A3908"], saltada: ["–", "rgba(255,255,255,0.20)", "#fff"], "": ["", "transparent", "#fff"],
};
const LEYENDA = ["seguida", "fuera", "saltada", ""];
const comoBoton = (e) => (e === "menos" || e === "anadida" ? "fuera" : e);
const limpio = (t) => t.replace(/\u00ad/g, "");

const Ico = ({ e, t = 20 }) => <span aria-hidden="true" {...conIconos("span", { children: e })} style={{ fontSize: t, lineHeight: 1, flexShrink: 0 }}/>;
const Caja = ({ children, style }) => (
  <section style={{ background: "rgba(255,255,255,0.045)", border: `1px solid ${LINEA}`, borderRadius: 18, padding: "14px 14px 15px", marginTop: 12, ...style }}>{children}</section>
);
const Rotulo = ({ children }) => <h3 style={{ margin: "0 0 11px", fontFamily: TIT, fontSize: 15.5, fontWeight: 900, color: ORO, lineHeight: 1.25 }}>{children}</h3>;

function Celda({ estado, texto, nombre }) {
  const [s, fondo, color] = SIGNO[estado] || SIGNO[""];
  return (
    <span role="cell" aria-label={nombre} style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 26, borderRadius: 8, background: fondo, color,
      border: estado === "" ? "1.5px solid rgba(255,255,255,0.22)" : "1.5px solid transparent", boxSizing: "border-box",
      fontFamily: TIT, fontSize: texto && texto.length > 2 ? "clamp(8px, 2.65vw, 10px)" : texto ? "clamp(9.5px, 3vw, 11.5px)" : "clamp(12px, 4vw, 15px)", fontWeight: 900, letterSpacing: texto && texto.length > 2 ? "-0.03em" : 0 }}>{texto || s}</span>
  );
}

// El nombre, con sitio para la palabra más larga de los nueve idiomas: partirla a mitad se lee mal.
const COLUMNAS = "clamp(80px, 26.5vw, 108px) repeat(7, minmax(0,1fr)) 24px";
function Fila({ icono, nombre, total, celdas }) {
  return (
    <div role="row" style={{ display: "grid", gridTemplateColumns: COLUMNAS, gap: 3, alignItems: "center", marginTop: 5 }}>
      <span role="rowheader" style={{ display: "flex", alignItems: "center", gap: 4, minWidth: 0, fontFamily: TXT, fontSize: "clamp(9.6px, 3.05vw, 11.5px)", lineHeight: 1.15, color: "#fff", hyphens: "manual", overflowWrap: "break-word" }}>
        <Ico e={icono} t={14}/><span style={{ minWidth: 0 }}>{nombre}</span></span>
      {celdas}
      <span style={{ fontFamily: TIT, fontSize: 12, fontWeight: 900, color: ORO, textAlign: "right", whiteSpace: "nowrap" }}>{total}</span>
    </div>
  );
}

function Cuadricula({ r, T }) {
  const hay = r.dias, hueco = (f) => <span key={f} role="cell"/>;
  const filaToma = (t, i) => {
    const fila = r.tomas.find((x) => x[0] === t);
    if (!fila) return null;
    return <Fila key={t} icono={IC_TOMA[t]} nombre={T.tomas[i]} total={`${fila[1]}/${fila[2]}`}
      celdas={hay.map((d) => t in d.tomas ? <Celda key={d.fecha} estado={comoBoton(d.tomas[t])} nombre={T.leyenda[LEYENDA.indexOf(comoBoton(d.tomas[t]) || "")]}/> : hueco(d.fecha))}/>;
  };
  const habito = (icono, nombre, ok, texto) => {
    if (!hay.some((d) => ok(d) || texto(d))) return null;
    return <Fila key={nombre} icono={icono} nombre={nombre} total={`${hay.filter(ok).length}/7`}
      celdas={hay.map((d) => <Celda key={d.fecha} estado={ok(d) ? "seguida" : ""} texto={texto(d)} nombre={texto(d) || (ok(d) ? "✓" : "–")}/>)}/>;
  };
  return (
    <div role="table" aria-label={T.vistazo}>
      <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: COLUMNAS, gap: 3, fontFamily: TIT, fontSize: 11.5, fontWeight: 900, color: SUAVE, textAlign: "center" }}>
        <span/>{hay.map((d, i) => <span key={d.fecha}>{T.dias[i]}</span>)}<span/>
      </div>
      {TOMAS.map(filaToma)}
      {r.tomas.length > 0 && <div style={{ borderTop: `1px solid ${LINEA}`, margin: "9px 0 8px" }}/>}
      {habito("💧", T.agua, (d) => d.agua, () => "")}
      {habito("👟", T.pasos, (d) => d.pasosOk, (d) => d.pasos ? (d.pasos < 1000 ? "<1k" : `${Math.floor(d.pasos / 1000)}k`) : "")}
      {habito("😴", T.sueno, (d) => d.suenoOk, (d) => d.suenoMin ? `${Math.floor(d.suenoMin / 60)}h` : "")}
      {habito("💊", T.supl, (d) => d.supl > 0, () => "")}
      {r.comidas && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 12px", marginTop: 12 }}>
          {LEYENDA.map((k, i) => (
            <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontFamily: TXT, fontSize: 11, color: SUAVE }}>
              <span aria-hidden="true" style={{ width: 17, height: 17, borderRadius: 5, boxSizing: "border-box", background: SIGNO[k][1], color: SIGNO[k][2], border: k ? "none" : "1.5px solid rgba(255,255,255,0.22)",
                display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: TIT, fontSize: 11, fontWeight: 900 }}>{SIGNO[k][0]}</span>{T.leyenda[i]}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function Barras({ titulo, nota, icono, dias, dato, meta, rotulo, iniciales }) {
  const tope = Math.max(...dias.map(dato), 1);
  return (
    <Caja>
      <Rotulo><Ico e={icono} t={18}/> {titulo}</Rotulo>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0,1fr))", gap: 5, alignItems: "end" }}>
        {dias.map((d, i) => { const v = dato(d); return (
          <div key={d.fecha} style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 0 }}>
            <span style={{ fontFamily: TIT, fontSize: 10.5, fontWeight: 800, color: "#fff", whiteSpace: "nowrap", height: 15 }}>{v ? rotulo(v) : ""}</span>
            <span style={{ width: "100%", maxWidth: 30, height: v ? Math.max(4, Math.floor(v / tope * 84)) : 3, borderRadius: v ? "7px 7px 3px 3px" : 2,
              background: !v ? "rgba(255,255,255,0.14)" : v >= meta ? `linear-gradient(180deg,${FUERTE},#C9A227)` : VERDE }}/>
            <span style={{ fontFamily: TIT, fontSize: 11.5, fontWeight: 900, color: SUAVE, marginTop: 5 }}>{iniciales[i]}</span>
          </div>); })}
      </div>
      <div style={{ fontFamily: TXT, fontSize: 11.5, color: SUAVE, marginTop: 9 }}>{nota}</div>
    </Caja>
  );
}

// El porcentaje, en un anillo que se llena. Sin animación: se lee al instante y con «reducir movimiento» igual.
function Anillo({ parte, children }) {
  const R = 44, L = 2 * Math.PI * R;
  return (
    <div style={{ position: "relative", width: 104, height: 104, flexShrink: 0 }}>
      <svg viewBox="0 0 104 104" width="104" height="104" aria-hidden="true">
        <circle cx="52" cy="52" r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="11"/>
        {parte > 0 && <circle cx="52" cy="52" r={R} fill="none" stroke={ORO} strokeWidth="11" strokeLinecap="round" strokeDasharray={`${Math.min(1, parte) * L} ${L}`} transform="rotate(-90 52 52)"/>}
      </svg>
      <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: TIT, fontSize: 26, fontWeight: 900, color: "#fff" }}>{children}</span>
    </div>
  );
}

function Cuerpo({ r, l, us, perfil, nivel }) {
  const T = textosDe(l), c = r.comidas, frases = mensajes(r, l).map(limpio), F = fichas(r, l, perfil.kcal_visible), P = pesoDicho(r, l, us), R = rachaDicha(r, l, perfil.streak, nivel);
  return (<>
    <Caja style={{ marginTop: 0, background: "linear-gradient(150deg,rgba(45,155,90,0.30),rgba(201,162,39,0.13))", border: "1px solid rgba(224,185,75,0.34)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
        <Anillo parte={c ? c.pct / 100 : r.registrados / 7}>{c ? porCiento(c.pct, l) : `${r.registrados}/7`}</Anillo>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: TIT, fontSize: 18, fontWeight: 900, color: "#fff", lineHeight: 1.2 }}>{limpio(c ? T.cumplido : T.dias_reg)}</div>
          {c && <div style={{ fontFamily: TXT, fontSize: 12.5, color: SUAVE, marginTop: 5, lineHeight: 1.4 }}>{conDatos(plural(T.con_registro, r.registrados, l), { n: r.registrados })}</div>}
        </div>
      </div>
      {frases.length > 0 && <div style={{ marginTop: 12, display: "grid", gap: 7 }}>
        {frases.map((f, i) => <div key={i} style={{ display: "flex", gap: 9, fontFamily: TXT, fontSize: 13.5, lineHeight: 1.45, color: "#fff" }}>
          <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: "50%", background: i ? CLARO : ORO, flexShrink: 0, marginTop: 7 }}/><span>{f}</span></div>)}
      </div>}
    </Caja>

    <Caja style={{ padding: "14px 10px 15px 11px" }}><Rotulo>{T.vistazo}</Rotulo><Cuadricula r={r} T={T}/></Caja>

    {F.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 10, marginTop: 12 }}>
      {F.map(([e, cifra, que, detalle], i) => (
        <div key={e} style={{ gridColumn: F.length % 2 && i === F.length - 1 ? "1 / -1" : "auto", background: "rgba(255,255,255,0.045)", border: `1px solid ${LINEA}`, borderRadius: 18, padding: "13px 13px 14px" }}>
          <Ico e={e} t={26}/>
          <div style={{ fontFamily: TIT, fontSize: 21, fontWeight: 900, color: "#fff", marginTop: 7, lineHeight: 1.15 }}>{cifra}</div>
          <div style={{ fontFamily: TXT, fontSize: 12.5, color: "#fff", marginTop: 3, lineHeight: 1.35 }}>{limpio(que)}</div>
          {detalle && <div style={{ fontFamily: TXT, fontSize: 11.5, color: SUAVE, marginTop: 4, lineHeight: 1.35 }}>{limpio(detalle)}</div>}
        </div>
      ))}
    </div>}

    {r.pasos.con >= 2 && <Barras titulo={T.g_pasos} nota={conDatos(T.g_pasos2, { m: miles(META_PASOS, l) })} icono="👟" dias={r.dias} dato={(d) => d.pasos} meta={META_PASOS} rotulo={(v) => miles(v, l)} iniciales={T.dias}/>}
    {r.sueno.con >= 2 && <Barras titulo={T.g_sueno} nota={T.g_sueno2} icono="😴" dias={r.dias} dato={(d) => d.suenoMin} meta={META_SUENO}
      rotulo={(v) => `${Math.floor(v / 60)}\u00a0h\u00a0${String(v % 60).padStart(2, "0")}`} iniciales={T.dias}/>}

    {P && <Caja>
      <Rotulo><Ico e="⚖️" t={18}/> {T.peso}</Rotulo>
      <div style={{ display: "flex", alignItems: "baseline", gap: 9, flexWrap: "wrap" }}>
        <span style={{ fontFamily: TIT, fontSize: 27, fontWeight: 900, color: "#fff" }}>{P[0]}</span>
        <span style={{ fontFamily: TXT, fontSize: 12.5, color: SUAVE }}>{P[1]}</span>
      </div>
      {P[2].map((f, i) => <div key={i} style={{ fontFamily: TXT, fontSize: 13, color: "#fff", lineHeight: 1.45, marginTop: 5 }}>{f}</div>)}
    </Caja>}

    {R.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 9, marginTop: 12, justifyContent: "center" }}>
      {R.map(([e, t]) => <span key={e} style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "rgba(224,185,75,0.13)", border: "1px solid rgba(224,185,75,0.4)", borderRadius: 999, padding: "8px 14px",
        fontFamily: TIT, fontSize: 13.5, fontWeight: 900, color: "#fff" }}><Ico e={e} t={18}/>{t}</span>)}
    </div>}
  </>);
}

/**
 * `datos`: el resumen ya leído (cuando sale solo el domingo); sin él, lo lee al abrirse.
 * `pedir(ruta)`: el GET de la app. `bo`: la imagen de la cara de Bo con su color y su ropa.
 */
export default function InformeSemanal({ perfil, datos, hoy, idioma, americano, nivel, bo, pedir, alVer, onClose }) {
  const l = idioma, T = textosDe(l), fin = ultimoSabado(hoy);
  const [r, setR] = useState(datos || null), [fallo, setFallo] = useState(false), [vez, setVez] = useState(0);
  useEffect(() => {
    if (r) return;
    let vivo = true;
    setFallo(false);
    leerInforme(pedir, perfil, hoy).catch(() => null).then((x) => { if (vivo) { if (x) setR(x); else setFallo(true); } });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vez]);
  const completo = !!r && r.registrados >= MIN_DIAS;
  useEffect(() => { if (completo) alVer?.(r.fin); }, [completo]);   // eslint-disable-line react-hooks/exhaustive-deps
  const f = (d) => fechaCorta(d, l, americano), ini = r ? r.ini : null;
  const centro = { textAlign: "center", padding: "34px 10px 30px", fontFamily: TXT, fontSize: 13.5, lineHeight: 1.55, color: SUAVE };
  const boton = { marginTop: 18, border: "none", borderRadius: 16, padding: "13px 24px", background: "linear-gradient(180deg,#35B068,#1A6B3C)", boxShadow: "0 4px 0 #0D3D20", color: "#fff", fontFamily: TIT, fontSize: 15, fontWeight: 900, cursor: "pointer" };
  const cuerpo = (
    <div role="dialog" aria-modal="true" aria-label={T.informe} data-informe
      style={{ position: "fixed", inset: 0, zIndex: 12500, background: "rgba(0,0,0,0.86)", display: "flex", justifyContent: "center", alignItems: completo ? "stretch" : "center",
        padding: "calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px))" }}><Atras cerrar={onClose}/>
      <div style={{ width: "100%", maxWidth: 440, display: "flex", flexDirection: "column", background: "linear-gradient(180deg,#16301a,#0e2112)", border: "2px solid rgba(224,185,75,0.45)", borderRadius: 22, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", background: "linear-gradient(135deg,#0A2E1A,#1A6B3C)", borderBottom: "2px solid rgba(224,185,75,0.45)", flexShrink: 0 }}>
          {bo && <img src={bo} alt="" width="52" height="52" draggable={false} style={{ flexShrink: 0, objectFit: "contain" }}/>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{ margin: 0, fontFamily: TIT, fontSize: 20, fontWeight: 900, color: "#fff", lineHeight: 1.2 }}>{T.titulo}</h2>
            {ini && <div style={{ fontFamily: TXT, fontSize: 13, color: FUERTE, marginTop: 2 }}>{conDatos(T.fechas, { a: f(ini), b: f(fin) })}</div>}
          </div>
          <button onClick={onClose} aria-label={T.cerrar} style={{ width: 36, height: 36, borderRadius: "50%", border: "1.5px solid rgba(255,255,255,0.28)", background: "rgba(0,0,0,0.3)", color: "#fff", fontSize: 15, fontWeight: 900, cursor: "pointer", flexShrink: 0 }}>✕</button>
        </div>
        <div style={{ overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "14px 12px 20px" }}>
          {completo ? <Cuerpo r={r} l={l} us={americano} perfil={perfil} nivel={nivel}/>
            : r ? <div style={centro}>
              <Anillo0 n={r.registrados} T={T}/>
              <div style={{ fontFamily: TIT, fontSize: 18, fontWeight: 900, color: "#fff", marginBottom: 7 }}>{T.aun}</div>
              <div>{T.aun2}</div><div>{T.proximo}</div>
              <button onClick={onClose} style={boton}>{T.cerrar}</button></div>
            : fallo ? <div style={centro} role="alert"><div>{T.sinred}</div><button onClick={() => setVez(vez + 1)} style={boton}>{T.otra}</button></div>
            : <div style={centro} role="status"><div style={{ marginBottom: 12 }}><Ico e="📊" t={44}/></div>{T.cargando}</div>}
        </div>
      </div>
    </div>
  );
  return typeof document !== "undefined" && document.body ? createPortal(cuerpo, document.body) : cuerpo;
}

const Anillo0 = ({ n, T }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, marginBottom: 18 }}>
    <Anillo parte={n / 7}>{n}/7</Anillo><span style={{ fontFamily: TXT, fontSize: 12.5, color: "#fff" }}>{limpio(T.dias_reg)}</span>
  </div>
);
