// Editor de Bo (27-dic-2026): Bo siempre en el centro y vivo, las partes en arco a la derecha,
// las piezas en una tira por debajo, su nombre a sus pies y los conjuntos en una galería que
// se desliza como el selector de programa. Todo se ve puesto al momento; guarda al salir.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, alpha, Sheep, COLORES, ACCESORIOS, ZONAS, CONJUNTOS, PERSONALIDADES, swatchBg } from "./App.jsx";
import { urlBo } from "./boImagen.js";
import { Atras } from "./atras.js";
import { conjuntoPuesto } from "./motorIcono.js";
import { dibujoIcono, iconoActual } from "./iconoApp.js";
import IconoBo from "./IconoBo.jsx";
import { tx } from "./textosJuegoEn";

const pieza = (id) => ACCESORIOS.find(a => a.id === id);
const lana = (id) => COLORES.find(c => c.id === id) || COLORES[0];
const PARTES = [{ id: "color", nombre: "Color", emoji: "🎨" },
  ...["cabeza", "cuernos", "orejas", "cara", "cuello", "espalda", "cola"].map(z => ZONAS.find(x => x.id === z)),
  { id: "caracter", nombre: "Carácter", emoji: "🎭" }];

// Las miniaturas se dibujan de una en una: abrir «Cabeza» no espera a sus veintiuna ovejas.
function Mini({ i, color, pieza: id, tenue }) {
  const [u, setU] = useState(null);
  useEffect(() => { const t = setTimeout(() => setU(urlBo(color, id ? [id] : [])), i * 12); return () => clearTimeout(t); }, [i, color, id]);
  return <span style={{ width: 66, height: 66, display: "block", flexShrink: 0 }}>
    {u && <img alt="" src={u} width={66} height={66} style={{ display: "block", opacity: tenue ? .6 : 1 }}/>}</span>;
}
const POR_NIVEL = (a, b) => a.nivel - b.nivel;
const GRUPOS = [
  { id: "lanas", nombre: "Lanas", lista: COLORES.filter(c => !c.mundial && !CONJUNTOS.some(k => k.tema === "heroes" && k.color === c.id)) },
  { id: "heroes", nombre: "Superhéroes", lista: COLORES.filter(c => CONJUNTOS.some(k => k.tema === "heroes" && k.color === c.id)) },
  { id: "mundial", nombre: "Selecciones", lista: COLORES.filter(c => c.mundial) },
];
export const TEMAS = [
  { id: "originales", nombre: "Originales", emoji: "🐏", luz: "#4DC97A" },
  { id: "animales", nombre: "Animales", emoji: "🐾", luz: "#FF9F45" },
  { id: "heroes", nombre: "Superhéroes", emoji: "🦸", luz: "#5BA8FF" },
  { id: "oficios", nombre: "Oficios", emoji: "🧰", luz: "#FFD24D" },
  { id: "personajes", nombre: "Personajes", emoji: "🎭", luz: "#CE82FF" },
];
const GALERIA = TEMAS.flatMap(t => CONJUNTOS.filter(c => c.tema === t.id).map(c => ({ ...c, luz: t.luz })));

// Ponerse unas piezas: una por zona, y fuera las de cualquier conjunto anterior.
export function vestir(puesto, piezas) {
  const zonas = piezas.map(p => p.zona);
  return [...puesto.filter(id => { const a = pieza(id); return a && !a.set && !zonas.includes(a.zona); }), ...piezas.map(p => p.id)];
}
// Una pieza suelta: repetirla la quita; si no, ocupa su zona.
export function alternar(puesto, a) {
  return puesto.includes(a.id) ? puesto.filter(x => x !== a.id)
    : [...puesto.filter(id => pieza(id)?.zona !== a.zona), a.id];
}

const redondo = (lado) => ({ width: lado, height: lado, borderRadius: "50%", border: "2px solid rgba(255,255,255,.16)",
  background: "rgba(255,255,255,.09)", color: "#fff", fontFamily: "inherit", fontWeight: 900, cursor: "pointer", padding: 0,
  display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 });
const boton = (fondo, sombra, texto) => ({ background: fondo, color: texto, border: "none", borderRadius: 16, fontWeight: 900,
  fontFamily: "inherit", cursor: "pointer", boxShadow: `0 4px 0 ${sombra}` });
const CSS = `.edbo button:active{transform:translateY(2px)}.edbo .tira{display:flex;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.edbo .tira::-webkit-scrollbar{display:none}.edbo button:focus-visible,.edbo input:focus-visible{outline:3px solid #E0B94B;outline-offset:2px}
.edbo .sube{animation:edsube .2s ease-out}@keyframes edsube{from{opacity:0;transform:translateY(14px)}}
@media (prefers-reduced-motion:reduce){.edbo .sube{animation:none}}`;

// Foco y peana: el mismo escenario en el editor y en cada ficha.
const Peana = ({ ancho, luz }) => <div aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: -ancho * .07, width: ancho,
  height: ancho * .24, transform: "translateX(-50%)", borderRadius: "50%", background: `radial-gradient(closest-side,${alpha(luz, .5)},${alpha(luz, .16)} 70%,transparent)`,
  border: `2px solid ${alpha(luz, .35)}`, boxSizing: "border-box" }}/>;

const medida = () => ({ w: Math.min(window.innerWidth, 480), h: window.innerHeight });

export default function EditorBo({ nombre, setNombre, color, setColor, equipados, setEquipados, nivel, personalidad, setPersonalidad, onCerrar }) {
  const [parte, setParte] = useState(null);
  const [grupo, setGrupo] = useState(() => (GRUPOS.find(g => g.lista.some(c => c.id === color)) || GRUPOS[0]).id);
  const [galeria, setGaleria] = useState(false);
  const [prueba, setPrueba] = useState(null);     // pieza o lana aún sin conseguir: se ve puesta, pero no se guarda
  const [antes, setAntes] = useState(null);       // para deshacer «empezar de cero»
  const [giro, setGiro] = useState(null);
  const [toque, setToque] = useState(0);
  const [m, setM] = useState(medida);
  const tira = useRef(null), partes = useRef(null), alEntrar = useRef(nombre);
  const conjuntoAlEntrar = useRef(conjuntoPuesto(equipados, CONJUNTOS, ACCESORIOS));

  // Solo si cambia el ancho: al abrirse el teclado, Bo no encoge.
  useEffect(() => {
    const f = () => setM(v => { const n = medida(); return n.w === v.w ? v : n; });
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  // La tira se abre por lo que lleva puesto.
  useEffect(() => {
    const c = tira.current, p = c && c.querySelector('[aria-pressed="true"]');
    if (c) c.scrollLeft = p ? p.offsetLeft - c.offsetLeft - c.clientWidth / 2 + p.offsetWidth / 2 : 0;
  }, [parte, grupo]);

  useEffect(() => {
    const c = partes.current, b = c && c.querySelector('[aria-expanded="true"]');
    if (b) c.scrollTop = b.offsetTop - c.clientHeight / 2 + 23;
  }, [parte]);

  const abrir = (id) => { setPrueba(null); setParte(p => (p === id ? null : id)); };
  const cambia = (f) => { setPrueba(null); setAntes(null); f(); };
  const elegirPieza = (a) => (nivel < a.nivel ? setPrueba(p => (p && p.a === a ? null : { a, nivel: a.nivel }))
    : cambia(() => setEquipados(eq => alternar(eq, a))));
  const elegirLana = (c) => (nivel < c.nivel ? setPrueba(p => (p && p.c === c ? null : { c, nivel: c.nivel })) : cambia(() => setColor(c.id)));
  const deCero = () => {
    setPrueba(null);
    if (antes) { setEquipados(antes.equipados); setColor(antes.color); setPersonalidad(antes.personalidad); return setAntes(null); }
    setAntes({ equipados, color, personalidad });
    setEquipados([]); setColor("blanca"); setPersonalidad("normal");
  };
  const girar = (v) => setGiro(g => ({ n: (g ? g.n : 0) + 1, v }));
  const salir = () => { if (!nombre.trim()) setNombre(alEntrar.current);
    onCerrar({ antes: conjuntoAlEntrar.current, despues: conjuntoPuesto(equipados, CONJUNTOS, ACCESORIOS) }); };

  const verColor = prueba && prueba.c ? prueba.c.id : color;
  const verRopa = prueba && prueba.a ? alternar(equipados.filter(x => x !== prueba.a.id), prueba.a) : equipados;
  const lado = Math.max(130, Math.min(m.w - 132, m.h - 372, 290));
  const zona = parte && ZONAS.find(z => z.id === parte);
  const info = parte && PARTES.find(p => p.id === parte);
  const vacio = !equipados.length && color === "blanca" && personalidad === "normal";

  const ficha = (on, cerrado) => ({ flex: "0 0 84px", height: 104, borderRadius: 16, padding: "4px 3px", cursor: "pointer", fontFamily: "inherit",
    border: `2.5px solid ${on ? T.au2 : "rgba(255,255,255,.13)"}`, background: on ? alpha(T.au1, .2) : "rgba(255,255,255,.06)", color: T.cr,
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", position: "relative", boxSizing: "border-box",
    ...(cerrado ? { borderStyle: "dashed" } : {}) });
  const rotulo = { fontSize: 10.5, lineHeight: 1.12, fontWeight: 800, height: 24, display: "flex", alignItems: "center", justifyContent: "center",
    textAlign: "center", overflowWrap: "anywhere", hyphens: "auto", WebkitHyphens: "auto" };
  const candado = (n) => <span style={{ position: "absolute", top: 3, right: 3, background: "#0B1A11", border: `1.5px solid ${alpha(T.au1, .7)}`,
    borderRadius: 9, fontSize: 9.5, fontWeight: 900, padding: "1px 5px", color: T.au2 }}>🔒 {n}</span>;

  return (
    <div className="edbo" role="dialog" aria-modal="true" aria-label={tx("🎨 Personalizar a {n}", { n: nombre })}
      style={{ position: "fixed", inset: 0, zIndex: 9000, color: T.wh, overflow: "hidden",
        background: `radial-gradient(90% 55% at 50% 38%,#2C7A4B 0%,#17492C 48%,${T.bg} 100%)` }}>
      <Atras cerrar={salir}/><style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 480, height: "100%", margin: "0 auto", display: "flex", flexDirection: "column",
        paddingTop: "env(safe-area-inset-top, 0px)", paddingBottom: "env(safe-area-inset-bottom, 0px)", boxSizing: "border-box" }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px 6px" }}>
          <button onClick={deCero} disabled={!antes && vacio}
            style={{ ...redondo(40), width: "auto", borderRadius: 20, padding: "0 13px", fontSize: 12.5, opacity: !antes && vacio ? .35 : 1 }}>
            {antes ? tx("↩ Deshacer") : tx("↺ Oveja original")}
          </button>
          <button onClick={salir} style={{ ...boton(`linear-gradient(180deg,${T.au2},${T.au1})`, T.au3, T.bg), height: 40, padding: "0 20px", fontSize: 15 }}>
            {tx("✓ Listo")}
          </button>
        </div>

        {/* Bo, en el centro, y sus partes en arco */}
        <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ position: "relative", marginTop: 26 }}>
              <Peana ancho={lado * 1.12} luz={T.au2}/>
              <div role="button" tabIndex={0} aria-label={nombre} onClick={() => setToque(n => n + 1)}
                onKeyDown={e => { if (e.key === "Enter") setToque(n => n + 1); }} style={{ position: "relative", outline: "none" }}>
                <Sheep estado="feliz" equipados={verRopa} color={verColor} size={lado} girable giro={giro} toque={toque}/>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", width: lado * .98, marginTop: 2, position: "relative" }}>
              <button aria-label={tx("Girar a la izquierda")} onClick={() => girar(-6)} style={{ ...redondo(42), fontSize: 21 }}>⟲</button>
              <button aria-label={tx("Girar a la derecha")} onClick={() => girar(6)} style={{ ...redondo(42), fontSize: 21 }}>⟳</button>
            </div>
          </div>

          <div ref={partes} className="tira" style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 72, overflowX: "hidden", overflowY: "auto", flexDirection: "column" }}>
            <div style={{ margin: "auto 0", display: "flex", flexDirection: "column", gap: 6, padding: "4px 0" }}>
              {PARTES.map((p, i) => {
                const on = parte === p.id, a = equipados.map(pieza).find(x => x && x.zona === p.id);
                const arco = Math.round(18 * Math.pow((i - (PARTES.length - 1) / 2) / ((PARTES.length - 1) / 2), 2));
                const cara = p.id === "caracter" && personalidad !== "normal" ? (PERSONALIDADES.find(x => x.id === personalidad) || p).emoji : a ? a.emoji : p.emoji;
                return (
                  <button key={p.id} aria-label={tx(p.nombre)} aria-expanded={on} onClick={() => abrir(p.id)}
                    style={{ ...redondo(46), marginLeft: 4 + arco, fontSize: 21, position: "relative",
                      background: on ? T.au1 : a ? alpha(T.au1, .26) : "rgba(8,28,17,.62)", borderColor: on ? "#fff" : a ? T.au2 : "rgba(255,255,255,.2)" }}>
                    {p.id === "color" ? <span style={{ width: 24, height: 24, borderRadius: "50%", background: swatchBg(lana(color)), border: "2.5px solid #fff" }}/> : cara}
                  </button>
                );
              })}
            </div>
          </div>
          {prueba && <div role="status" className="sube" style={{ position: "absolute", top: 2, left: 14, right: 80, textAlign: "center", pointerEvents: "none" }}>
            <span style={{ display: "inline-block", background: "#0B1A11", border: `2px solid ${T.au1}`, borderRadius: 14, padding: "6px 12px", fontSize: 12.5, fontWeight: 800, color: T.au2 }}>
              {tx("🔒 Lo consigues en el nivel {n}", { n: prueba.nivel })}</span></div>}
        </div>

        {/* Su nombre */}
        <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, margin: "8px auto 10px", padding: "4px 14px", borderRadius: 14,
          background: "rgba(8,28,17,.55)", border: "2px solid rgba(255,255,255,.14)", cursor: "text" }}>
          <input value={nombre} maxLength={12} aria-label={tx("Nombre")} enterKeyHint="done" onChange={e => setNombre(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }} onBlur={() => { if (!nombre.trim()) setNombre(alEntrar.current); }}
            style={{ width: `${Math.max(3, nombre.length + 1)}ch`, maxWidth: 230, background: "none", border: "none", outline: "none", color: T.wh, textAlign: "center",
              fontFamily: "inherit", fontWeight: 900, fontSize: 21, padding: 0 }}/>
          <span aria-hidden="true" style={{ fontSize: 14 }}>✏️</span>
        </label>

        {/* Debajo: los conjuntos o, con una parte abierta, sus opciones */}
        {!parte ? (
          <div style={{ padding: "0 18px 18px" }}>
            <button onClick={() => { setPrueba(null); setGaleria(true); }}
              style={{ ...boton(`linear-gradient(180deg,${T.g2},${T.g1})`, T.g3, T.bg), width: "100%", padding: "14px 0", fontSize: 17 }}>
              {tx("👕 Conjuntos")}
            </button>
          </div>
        ) : (
          <div key={parte} className="sube" style={{ background: "rgba(8,24,15,.86)", borderTop: "2px solid rgba(255,255,255,.12)", borderRadius: "20px 20px 0 0", padding: "8px 0 12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "0 12px 8px", minHeight: 32 }}>
              <div style={{ flex: 1, fontWeight: 900, fontSize: 14.5, minWidth: 0 }}>{parte === "color" ? "" : `${info.emoji} ${tx(info.nombre)}`}
                {parte === "color" && <div className="tira" style={{ gap: 6 }}>{GRUPOS.map(g => (
                  <button key={g.id} aria-pressed={grupo === g.id} onClick={() => { setPrueba(null); setGrupo(g.id); }}
                    style={{ border: "none", borderRadius: 12, padding: "7px 10px", fontSize: 12, flexShrink: 0, whiteSpace: "nowrap", fontWeight: 900, fontFamily: "inherit", cursor: "pointer",
                      background: grupo === g.id ? T.au1 : "rgba(255,255,255,.1)", color: grupo === g.id ? T.bg : T.cr }}>{tx(g.nombre)}</button>))}</div>}
              </div>
              <button aria-label={tx("Cerrar")} onClick={() => abrir(parte)} style={{ ...redondo(32), fontSize: 14 }}>✕</button>
            </div>
            <div ref={tira} className="tira" style={{ gap: 8, padding: "0 12px" }}>
              {parte === "color" && GRUPOS.find(g => g.id === grupo).lista.map((c, i) => {
                const cerrado = nivel < c.nivel, on = verColor === c.id;
                return <button key={c.id} aria-pressed={on} onClick={() => elegirLana(c)} style={ficha(on, cerrado)}>
                  <Mini i={i} color={c}/><span style={rotulo}>{c.mundial ? `${c.emoji} ` : ""}{tx(c.nombre)}</span>{cerrado && candado(c.nivel)}
                </button>;
              })}
              {zona && <button aria-pressed={!verRopa.some(id => pieza(id)?.zona === zona.id)} onClick={() => cambia(() => setEquipados(eq => eq.filter(id => pieza(id)?.zona !== zona.id)))}
                style={ficha(!verRopa.some(id => pieza(id)?.zona === zona.id))}>
                <span style={{ height: 66, display: "flex", alignItems: "center", fontSize: 30, opacity: .7 }}>🚫</span><span style={rotulo}>{tx("Nada")}</span></button>}
              {zona && ACCESORIOS.filter(a => a.zona === zona.id).sort(POR_NIVEL).map((a, i) => {
                const cerrado = nivel < a.nivel, on = verRopa.includes(a.id);
                return <button key={a.id} aria-pressed={on} onClick={() => elegirPieza(a)} style={ficha(on, cerrado)}>
                  <Mini i={i} color={lana(color)} pieza={a.id} tenue={cerrado}/><span style={rotulo}>{tx(a.nombre)}</span>{cerrado && candado(a.nivel)}
                </button>;
              })}
              {parte === "caracter" && PERSONALIDADES.map(p => {
                const cerrado = nivel < p.nivel, on = personalidad === p.id;
                return <button key={p.id} aria-pressed={on} onClick={() => (cerrado ? setPrueba({ nivel: p.nivel }) : cambia(() => { setPersonalidad(p.id); setToque(n => n + 1); }))}
                  style={{ ...ficha(on, cerrado), flexBasis: 88 }}>
                  <span style={{ height: 66, display: "flex", alignItems: "center", fontSize: 38, opacity: cerrado ? .5 : 1 }}>{p.emoji}</span><span style={rotulo}>{tx(p.nombre)}</span>{cerrado && candado(p.nivel)}
                </button>;
              })}
            </div>
          </div>
        )}
      </div>
      {galeria && <Galeria {...{ nombre, color, equipados, nivel, m }} onCerrar={() => setGaleria(false)}
        onPoner={(c, piezas, quitar) => cambia(() => {
          setGaleria(false);
          if (quitar) return setEquipados(eq => eq.filter(id => !c.piezas.includes(id)));
          setEquipados(eq => vestir(eq, piezas));
          if (c.color && nivel >= lana(c.color).nivel) setColor(c.color);
        })}/>}
    </div>
  );
}

// ── Conjuntos: una ficha por personaje, agrupados por temática ───────────────
function Galeria({ nombre, color, equipados, nivel, m, onPoner, onCerrar }) {
  // Puesto = todas sus piezas y ninguna de otro conjunto (los cuernos sueltos valen con cualquiera).
  const entero = conjuntoPuesto(equipados, CONJUNTOS, ACCESORIOS);
  const lleva = (c) => c.id === entero;
  // El icono que lleva hoy la app en el móvil: solo se enseña si no es el de siempre, y sirve para volver a él.
  const [icono, setIcono] = useState("");
  const [volver, setVolver] = useState(false);
  useEffect(() => { let vivo = true; iconoActual().then(i => { if (vivo) setIcono(i || ""); }); return () => { vivo = false; }; }, []);
  const inicial = useMemo(() => Math.max(0, GALERIA.findIndex(lleva)), []);
  const [i, setI] = useState(inicial);
  const [toque, setToque] = useState(0);
  const tira = useRef(null), chips = useRef(null), t = useRef(0);
  const c = GALERIA[i];

  const ir = (n, suave = true) => {
    const s = tira.current, f = s && s.children[Math.max(0, Math.min(GALERIA.length - 1, n))];
    if (f) s.scrollTo({ left: f.offsetLeft - (s.clientWidth - f.offsetWidth) / 2, behavior: suave ? "smooth" : "auto" });
  };
  useEffect(() => { ir(inicial, false); return () => clearTimeout(t.current); }, []);
  const alMover = () => { clearTimeout(t.current); t.current = setTimeout(() => {
    const s = tira.current; if (!s) return;
    const centro = s.scrollLeft + s.clientWidth / 2;
    let mejor = 0, d = 1e9;
    [...s.children].forEach((f, n) => { const x = Math.abs(f.offsetLeft + f.offsetWidth / 2 - centro); if (x < d) { d = x; mejor = n; } });
    setI(mejor);
  }, 60); };
  useEffect(() => {
    const s = chips.current, f = s && s.querySelector('[aria-pressed="true"]');
    if (f) s.scrollTo({ left: f.offsetLeft - (s.clientWidth - f.offsetWidth) / 2, behavior: "smooth" });
  }, [c.tema]);
  useEffect(() => {
    const f = (e) => { if (e.key === "ArrowRight") ir(i + 1); if (e.key === "ArrowLeft") ir(i - 1); };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [i]);

  const piezas = c.piezas.map(pieza).filter(Boolean), mias = piezas.filter(p => nivel >= p.nivel);
  const puesto = lleva(c), delTema = GALERIA.filter(x => x.tema === c.tema);
  const lado = Math.max(120, Math.min(m.w - 130, m.h - 390, 270));
  const ancho = Math.min(Math.round(m.w * .8), 340);

  return (
    <div className="sube" role="dialog" aria-modal="true" aria-label={tx("Conjuntos")}
      style={{ position: "absolute", inset: 0, zIndex: 5, transition: "background .3s", background: `radial-gradient(95% 60% at 50% 45%,${alpha(c.luz, .42)},transparent 75%),${T.bg}` }}>
      <Atras cerrar={onCerrar}/>
      <div style={{ width: "100%", maxWidth: 480, height: "100%", margin: "0 auto", display: "flex", flexDirection: "column", boxSizing: "border-box",
        paddingTop: "env(safe-area-inset-top, 0px)", paddingBottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}>
        <div style={{ display: "flex", alignItems: "center", padding: "10px 12px 8px" }}>
          <button aria-label={tx("Volver")} onClick={onCerrar} style={{ ...redondo(40), fontSize: 24, lineHeight: 1 }}>‹</button>
          <div style={{ flex: 1, textAlign: "center", fontWeight: 900, fontSize: 18, paddingRight: icono ? 0 : 40 }}>{tx("Conjuntos")}</div>
        {icono && <button aria-label={tx("Icono de la app")} onClick={() => setVolver(true)} style={{ width: 40, height: 40, padding: 0, border: "none", borderRadius: 10, background: "none", cursor: "pointer", lineHeight: 0 }}>
          <img src={dibujoIcono(icono)} alt="" width="40" height="40" style={{ borderRadius: 10 }}/></button>}
        {volver && <IconoBo icono="" actual={icono} nombre={nombre} onCerrar={(hecho) => { setVolver(false); if (hecho) setIcono(""); }}/>}
        </div>
        <div ref={chips} className="tira" style={{ gap: 7, padding: "2px 12px 8px", flexShrink: 0, position: "relative" }}>
          {TEMAS.map(x => { const on = x.id === c.tema; return (
            <button key={x.id} aria-pressed={on} onClick={() => ir(GALERIA.findIndex(y => y.tema === x.id))}
              style={{ flexShrink: 0, border: `2px solid ${on ? x.luz : "rgba(255,255,255,.15)"}`, background: on ? alpha(x.luz, .28) : "rgba(255,255,255,.06)", color: T.wh,
                borderRadius: 16, padding: "8px 13px", fontWeight: 900, fontSize: 13.5, fontFamily: "inherit", cursor: "pointer", whiteSpace: "nowrap" }}>{x.emoji} {tx(x.nombre)}</button>); })}
        </div>

        <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
          <div ref={tira} onScroll={alMover} className="tira" style={{ height: "100%", gap: 10, scrollSnapType: "x mandatory", padding: `6px ${(m.w - ancho) / 2}px 10px`, boxSizing: "border-box", position: "relative" }}>
            {GALERIA.map((x, n) => {
              const activa = n === i, cerca = Math.abs(n - i) <= 2, faltan = x.piezas.map(pieza).filter(p => p && nivel < p.nivel).length;
              return (
                <div key={x.id} aria-hidden={!activa} onClick={() => !activa && ir(n)} style={{ flex: `0 0 ${ancho}px`, scrollSnapAlign: "center", borderRadius: 26, position: "relative",
                  border: `3px solid ${alpha(x.luz, activa ? .8 : .25)}`, background: `linear-gradient(180deg,${alpha(x.luz, .16)},rgba(8,24,15,.55))`,
                  transform: `scale(${activa ? 1 : .93})`, opacity: activa ? 1 : .55, transition: "transform .22s,opacity .22s", display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center", gap: 20, boxSizing: "border-box", overflow: "hidden" }}>
                  {cerca && <div style={{ position: "relative", marginTop: 22 }}>
                    <Peana ancho={lado * 1.08} luz={x.luz}/>
                    <div onClick={() => activa && setToque(v => v + 1)} style={{ position: "relative" }}>
                      <Sheep key={activa ? "v" : "q"} estado="feliz" equipados={vestir(equipados, x.piezas.map(pieza).filter(Boolean))} color={x.color || color}
                        size={lado} mini={!activa} girable={activa} toque={activa ? toque : 0}/>
                    </div>
                  </div>}
                  <div style={{ textAlign: "center", padding: "0 12px" }}>
                    <div style={{ fontWeight: 900, fontSize: 21 }}>{x.emoji} {tx(x.nombre)}</div>
                    {faltan > 0 && <div style={{ fontSize: 12.5, fontWeight: 800, color: T.au2, marginTop: 4 }}>
                      {tx("🔒 Completo en el nivel {n}", { n: Math.max(...x.piezas.map(id => pieza(id)?.nivel || 0)) })}</div>}
                  </div>
                </div>
              );
            })}
          </div>
          {i > 0 && <button aria-label={tx("Anterior")} onClick={() => ir(i - 1)} style={{ ...redondo(42), position: "absolute", left: 6, top: "46%", fontSize: 26, background: "rgba(8,24,15,.85)" }}>‹</button>}
          {i < GALERIA.length - 1 && <button aria-label={tx("Siguiente")} onClick={() => ir(i + 1)} style={{ ...redondo(42), position: "absolute", right: 6, top: "46%", fontSize: 26, background: "rgba(8,24,15,.85)" }}>›</button>}
        </div>

        <div aria-hidden="true" style={{ display: "flex", justifyContent: "center", gap: 6, padding: "2px 0 12px" }}>
          {delTema.map(x => <span key={x.id} style={{ width: x === c ? 20 : 8, height: 8, borderRadius: 4, background: x === c ? c.luz : "rgba(255,255,255,.25)", transition: "width .2s" }}/>)}
        </div>
        <div style={{ padding: "0 18px" }}>
          <button disabled={!mias.length} onClick={() => onPoner(c, mias, puesto)}
            style={{ width: "100%", padding: "14px 0", fontSize: 17, ...(mias.length && !puesto ? boton(`linear-gradient(180deg,${T.au2},${T.au1})`, T.au3, T.bg)
              : boton("rgba(255,255,255,.13)", "rgba(255,255,255,.07)", T.cr)), cursor: mias.length ? "pointer" : "default" }}>
            {puesto ? tx("Quitárselo") : !mias.length ? tx("🔒 Empieza en el nivel {n}", { n: Math.min(...piezas.map(p => p.nivel)) })
              : mias.length < piezas.length ? tx("Ponerle lo que tengo ({a} de {b})", { a: mias.length, b: piezas.length }) : tx("¡Ponérselo a {n}!", { n: nombre })}
          </button>
        </div>
      </div>
    </div>
  );
}
