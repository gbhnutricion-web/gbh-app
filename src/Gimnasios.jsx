import React, { useEffect, useMemo, useState } from "react";
import { COMISION, MIN_PLAZAS, PRECIO_PLAZA, cuentasGimnasio, guardarPendiente, normalizarCodigo, textoMotivo } from "./gimnasios.js";
import { precioEstandar } from "./precioEstandar.js";
import { tramosBo32 } from "./bo32_render";

// /gimnasios · landing para dueños de gimnasio (MAESTRO-2026-1944). Solo web.
// Se llega con la invitación del correo (?c=GYM-…), que se comprueba sola y sin gastarse; se canjea al entrar
// con la cuenta del correo invitado (GBHApp, efecto «gimnasio»). La cuenta del dueño es gratis, sin plazo.
const CSS = `
html,body{margin:0;background:#0b1a12}
.gy{font-family:'DM Sans',system-ui,sans-serif;color:#e8faf0;background:#0b1a12;color-scheme:dark;line-height:1.5;font-size:17px;min-height:100vh}
.gy *{box-sizing:border-box}
.gy .w{max-width:680px;margin:0 auto}
.gy header{background:#0f4a2a;color:#fff;padding:22px 20px 44px}
.gy .marca{display:flex;align-items:center;gap:12px;font-weight:600}
.gy .marca img{width:48px;height:48px;border-radius:12px}
.gy h1{font-size:34px;line-height:1.12;margin:20px 0 8px;text-wrap:balance}
.gy header p{margin:0;color:#e8faf0}
.gy main{padding:0 20px 48px}
.gy h2{color:#4dc97a;font-size:22px;margin:34px 0 10px}
.gy ul,.gy ol{margin:0;padding-left:22px}
.gy li{margin-bottom:8px}
.gy .caja{background:#12301f;border:2px solid #4dc97a;border-radius:16px;padding:20px;margin-top:-16px}
.gy label{font-weight:600;display:block;margin-bottom:6px}
.gy .fila{display:flex;gap:10px;flex-wrap:wrap}
.gy input[type=text]{flex:1 1 180px;min-width:0;font:inherit;font-size:18px;padding:13px;border:1.5px solid #4dc97a;border-radius:10px;text-transform:uppercase;color:#e8faf0;background:#0b1a12}
.gy input[type=text]::placeholder{color:#8fae9b;opacity:1}
.gy .btn{font:inherit;font-weight:700;padding:14px 20px;border:1.5px solid #4dc97a;border-radius:10px;background:#4dc97a;color:#0a2e1a;cursor:pointer}
.gy .btn.sec{background:transparent;color:#b8f5cc}
.gy .btn:disabled{opacity:.6;cursor:wait}
.gy .btn:focus-visible,.gy input:focus-visible,.gy a:focus-visible{outline:3px solid #e0bd55;outline-offset:2px}
.gy .nota{font-size:15px;color:#b9d3c3;margin:10px 0 0}
.gy .codigo{font-size:22px;font-weight:700;letter-spacing:.04em;margin:4px 0 0;user-select:all}
.gy .nota.mal{color:#ffb4a8}
.gy .nota+.btn{margin-top:12px}
.gy .precio{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline}
.gy .precio b{font-size:38px;color:#e0bd55}
.gy .calc{background:#12301f;border-radius:16px;padding:18px 20px;margin-top:16px}
.gy .calc input{width:100%;accent-color:#4dc97a}
.gy a{color:#7fe89c}
.gy .btn.gr{width:100%;font-size:19px;padding:17px 20px;border-radius:14px}
.gy .enl{display:block;width:100%;margin-top:6px;padding:10px;background:none;border:0;font:inherit;font-size:15px;color:#b8f5cc;text-decoration:underline;cursor:pointer}
.gy .movil{max-width:340px;margin:0 auto;background:#07120c;border:8px solid #1c3a28;border-radius:34px;padding:18px 16px 20px;text-align:center}
.gy .movil svg{display:block;margin:0 auto}
.gy .globo{min-height:48px;display:flex;align-items:center;justify-content:center;font-weight:600;margin:6px 0 10px}
.gy .barra{height:12px;border-radius:9px;background:#1c3a28;overflow:hidden;margin-bottom:12px}
.gy .barra i{display:block;height:100%;background:#4dc97a;border-radius:9px;transition:width .35s ease-out}
.gy .toma{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;margin-top:8px;padding:9px 12px;font:inherit;text-align:left;color:#e8faf0;background:#12301f;border:1.5px solid #24543a;border-radius:14px;cursor:pointer}
.gy .toma small{display:block;font-size:13px;color:#b9d3c3}
.gy .toma b{display:block;font-size:16px;line-height:1.25}
.gy .toma span:nth-child(2){flex:1}
.gy .toma em{flex:none;width:28px;height:28px;border-radius:50%;border:2px solid #4dc97a;font-style:normal;font-weight:700;display:grid;place-items:center;color:#0a2e1a}
.gy .toma[aria-pressed=true]{background:#1a4a2e;border-color:#4dc97a}
.gy .toma[aria-pressed=true] em{background:#4dc97a}
.gy .toma:focus-visible,.gy .enl:focus-visible,.gy summary:focus-visible{outline:3px solid #e0bd55;outline-offset:2px}
.gy .salta{animation:gysalta .5s ease-out}
@keyframes gysalta{0%,100%{transform:none}40%{transform:translateY(-14px)}}
@media (prefers-reduced-motion:reduce){.gy .salta{animation:none}.gy .barra i{transition:none}}
.gy .pasos{list-style:none;padding:0;margin:0}
.gy .pasos li{display:flex;gap:14px;align-items:center;margin:0 0 14px}
.gy .pasos li>span:first-child{flex:none;width:52px;height:52px;border-radius:15px;background:#12301f;display:grid;place-items:center;font-size:25px}
.gy .pasos b{display:block}
.gy .gana{font-size:46px;font-weight:700;line-height:1.1;color:#e0bd55;margin:4px 0}
.gy details{border-top:1.5px solid #24543a}
.gy details:last-of-type{border-bottom:1.5px solid #24543a}
.gy summary{padding:16px 2px;font-weight:600;cursor:pointer}
.gy details>div{padding:0 2px 18px}
.gy footer{border-top:2px solid #c9a84c;padding-top:16px;margin-top:36px;font-size:15px}
`;

// El día de un socio, para tocarlo aquí mismo: se entiende la app en diez segundos y sin crear cuenta.
// Es un ejemplo y lo dice; no guarda nada.
const DIA = [["☀️", "Desayuno", "Tostadas con tomate y pavo"], ["🍽️", "Comida", "Pollo al limón con arroz"], ["🌙", "Cena", "Salmón con brócoli"]];
const LANA = { W: "#FFFFFF", w: "#D8D8D8" };
function DiaDeEjemplo() {
  const [hechas, setHechas] = useState([]);
  const n = hechas.length, fin = n === DIA.length;
  const tramos = useMemo(() => tramosBo32(LANA, [], "feliz"), []);
  const tocar = (i) => setHechas((h) => (h.includes(i) ? h.filter((x) => x !== i) : [...h, i]));
  return (
    <div className="movil" data-ejemplo>
      <svg key={n} className={n ? "salta" : ""} width="112" height="112" viewBox="0 0 32 32" shapeRendering="crispEdges" role="img" aria-label="Bo, la oveja de la app">
        {tramos.map(([x, y, w, hex], i) => <rect key={i} x={x} y={y} width={w + 0.02} height="1.02" fill={hex} />)}
      </svg>
      <div className="globo" role="status">{fin ? "¡Día completo! Así de fácil 🎉" : n ? `¡Bien! Te ${n === 2 ? "queda 1" : "quedan 2"}` : "Toca lo que ya has comido"}</div>
      <div className="barra"><i style={{ width: `${(n / DIA.length) * 100}%` }} /></div>
      {DIA.map(([e, toma, plato], i) => (
        <button key={toma} type="button" className="toma" aria-pressed={hechas.includes(i)} onClick={() => tocar(i)}>
          <span aria-hidden="true">{e}</span><span><small>{toma}</small><b>{plato}</b></span><em aria-hidden="true">{hechas.includes(i) ? "✓" : ""}</em>
        </button>
      ))}
    </div>
  );
}

const QUE_RECIBE = (
  <ul>
    <li>Programación semanal ajustada a sus calorías</li>
    <li>Seis estilos: normal, vegetariano, vegano, sin gluten, cetogénica y descarga</li>
    <li>Recetario con ingredientes y pasos</li>
    <li>App para ver su plan y registrar su día</li>
  </ul>
);

export default function Gimnasios({ verificar, guardar }) {
  const [txt, setTxt] = useState(() => {
    try { return (new URLSearchParams(window.location.search).get("c") || "").slice(0, 16).toUpperCase(); } catch { return ""; }
  });
  const [estado, setEstado] = useState({ t: "inicio" });   // inicio · mirando · mal · bien
  const [plazas, setPlazas] = useState(20);
  const [socios, setSocios] = useState(20);
  const c = cuentasGimnasio(plazas);
  const pvp = precioEstandar({ created_at: new Date().toISOString() }).es;
  useEffect(() => { try { document.title = "GBH Nutrición para gimnasios"; } catch { /* sin título */ } }, []);

  const mirar = async (valor) => {
    const codigo = normalizarCodigo(valor);
    if (!codigo) { setEstado({ t: "mal", m: textoMotivo({ motivo: "no_existe" }) }); return; }
    setEstado({ t: "mirando" });
    const r = await verificar(codigo);
    if (r && r.ok) { guardar(guardarPendiente(codigo)); setEstado({ t: "bien", gimnasio: r.gimnasio, correo: r.correo }); }
    else setEstado({ t: "mal", m: textoMotivo(r) });
  };
  useEffect(() => { if (txt.trim()) mirar(txt); }, []);   // viene del enlace del correo
  const comprobar = (ev) => {
    ev.preventDefault();
    if (estado.t === "mirando") return;
    if (!txt.trim()) { setEstado({ t: "mal", m: "Escribe el código de tu invitación. Si no tienes, pídenosla por correo." }); return; }
    mirar(txt);
  };

  return (
    <div className="gy">
      <style>{CSS}</style>
      <header><div className="w">
        <div className="marca"><img src="/icons/icon-96x96.png" alt="" width="48" height="48" /><span>GBH Nutrición</span></div>
        <h1>Nutrición para tus socios, sin trabajo para ti</h1>
        <p>Cada uno recibe su plan de comidas en el móvil. Tú ganas {COMISION} € al mes por cada socio suscrito.</p>
      </div></header>
      <main className="w">
        <div className="caja">
          {estado.t === "bien" ? (
            <div role="status">
              <b style={{ fontSize: 20 }}>{estado.gimnasio}, tu cuenta gratis está lista</b>
              <button className="btn gr" style={{ marginTop: 14 }} onClick={() => { window.location.href = "/?alta=1"; }}>Empezar</button>
              <p className="nota">Usa este correo: <b>{estado.correo}</b>. Con otro no se activa. Sin tarjeta.</p>
              <button className="enl" onClick={() => { window.location.href = "/"; }}>Ya tengo cuenta</button>
            </div>
          ) : (
            <form onSubmit={comprobar}>
              <label htmlFor="gy-c">Código de tu invitación</label>
              <div className="fila">
                <input id="gy-c" type="text" value={txt} maxLength={16} placeholder="GYM-XXXXXXXX" autoComplete="off" autoCapitalize="characters"
                  spellCheck={false} aria-describedby="gy-m" onChange={(e) => { setTxt(e.target.value); if (estado.t === "mal") setEstado({ t: "inicio" }); }} />
                <button className="btn" disabled={estado.t === "mirando"}>{estado.t === "mirando" ? "Comprobando…" : "Probar gratis"}</button>
              </div>
              <p className={"nota" + (estado.t === "mal" ? " mal" : "")} id="gy-m" role="status">
                {estado.t === "mal" ? estado.m : "Gratis para el dueño, sin tarjeta y sin plazo."}
              </p>
            </form>
          )}
        </div>
        {estado.t !== "bien" && <p className="nota">¿No tienes invitación? <a href="mailto:gbh.nutricion@gmail.com?subject=Invitaci%C3%B3n%20para%20mi%20gimnasio">Pídela a gbh.nutricion@gmail.com</a> con el nombre de tu gimnasio. Hay una por gimnasio.</p>}

        <h2>Pruébala aquí</h2>
        <p style={{ marginTop: 0 }}>Así ve tu socio su día. Toca una comida.</p>
        <DiaDeEjemplo />
        <p className="nota" style={{ textAlign: "center" }}>Día de ejemplo. En la app, el plan sale con las calorías de cada uno.</p>

        <h2>Cómo funciona</h2>
        <ol className="pasos">
          <li><span aria-hidden="true">📱</span><span><b>Entra y pruébala</b>Úsala gratis, como un socio más.</span></li>
          <li><span aria-hidden="true">🔗</span><span><b>Comparte tu enlace</b>Tus socios se apuntan solos.</span></li>
          <li><span aria-hidden="true">🏋️</span><span><b>Mira cómo crece</b>En Afiliados ves tus altas y tus ingresos.</span></li>
        </ol>

        <h2>Lo que ganas</h2>
        <div className="calc" style={{ marginTop: 0 }}>
          <label htmlFor="gy-s">Con {socios} socios suscritos</label>
          <div className="gana">{socios * COMISION} € al mes</div>
          <input id="gy-s" type="range" min="5" max="200" step="5" value={socios} onChange={(e) => setSocios(+e.target.value)} />
          <p className="nota">{COMISION} € al mes por cada socio con la suscripción Estándar activa. Tú no pagas nada.</p>
        </div>

        <h2>Más detalles</h2>
        <details><summary>Qué recibe cada socio</summary><div>{QUE_RECIBE}
          <p style={{ marginBottom: 0 }}>Por su cuenta, un socio paga {pvp} al mes.</p></div></details>
        <details><summary>Qué ves tú y qué no</summary><div>Cuántos socios se han dado de alta, cuántos están suscritos y tus ingresos. También el ranking de tu gimnasio: nombre de pila, racha y puntos de juego. Nunca su peso ni lo que registran.</div></details>
        <details><summary>Prefiero incluirlo en mi cuota</summary><div>
          <p style={{ marginTop: 0 }}>Puedes comprar plazas y ponerles tú el precio. En ese caso no hay comisión.</p>
          <div className="precio"><b>{PRECIO_PLAZA} €</b><span>por plaza al mes, más IVA. Mínimo {MIN_PLAZAS} plazas.</span></div>
          <div className="calc">
            <label htmlFor="gy-n">Plazas: {c.plazas}</label>
            <input id="gy-n" type="range" min={MIN_PLAZAS} max="100" step="5" value={plazas} onChange={(e) => setPlazas(+e.target.value)} />
            <p>Pagas <b>{c.paga} €</b> al mes, más IVA.<br />Si lo cobras a 9,99 €, te quedan unos <b>{c.queda} €</b> al mes, ya sin IVA.</p>
            <p className="nota">Cálculo con todas las plazas ocupadas y un IVA del 21 %.</p>
          </div></div></details>
        <details><summary>Lo que no incluye</summary><div><ul>
          <li>Consultas ni seguimiento personal</li>
          <li>Dietas para enfermedades: eso va en consulta</li>
          <li>Menores de edad</li>
        </ul></div></details>

        <footer><b>Alejandro Serrano</b> · Dietista-nutricionista<br />
          <a href="mailto:gbh.nutricion@gmail.com">gbh.nutricion@gmail.com</a> · <a href="/legal/">Privacidad</a></footer>
      </main>
    </div>
  );
}

const APP_STORE = "https://apps.apple.com/es/app/id6807161350";

// /g/SOC-… · el enlace que el dueño comparte con sus socios. Guarda el código y la cuenta nueva se suma al gimnasio.
export function SocioGimnasio({ codigo, verificar, guardar }) {
  const [r, setR] = useState(undefined);   // undefined: mirando · null: sin red
  const pvp = precioEstandar({ created_at: new Date().toISOString() }).es;
  const mirar = async () => {
    setR(undefined);
    const x = codigo ? await verificar(codigo) : { ok: false, motivo: "no_existe" };
    if (x && x.ok) guardar(guardarPendiente(codigo));
    setR(x);
  };
  useEffect(() => { try { document.title = "GBH Nutrición"; } catch { /* sin título */ } mirar(); }, []);
  const ok = !!(r && r.ok);
  return (
    <div className="gy">
      <style>{CSS}</style>
      <header><div className="w">
        <div className="marca"><img src="/icons/icon-96x96.png" alt="" width="48" height="48" /><span>GBH Nutrición</span></div>
        <h1>{ok ? `${r.gimnasio} te invita a comer mejor` : "Tu programación semanal de comidas"}</h1>
        <p>Tu plan de comidas de la semana, con tus calorías, en el móvil.</p>
      </div></header>
      <main className="w">
        <div className="caja" role="status">
          {r === undefined && <span>Comprobando el enlace…</span>}
          {ok && <>
            <button className="btn gr" onClick={() => { window.location.href = "/?alta=1"; }}>Empezar</button>
            <p className="nota">Empiezas con 7 días de prueba. Después cuesta {pvp} al mes, si quieres seguir.</p>
            <p className="nota">¿Prefieres la app del iPhone? <a href={APP_STORE}>Descárgala en la App Store</a> y escribe este código al crear tu cuenta:</p>
            <p className="codigo">{codigo}</p>
          </>}
          {r === null && <><p className="nota mal" style={{ marginTop: 0 }}>No hemos podido comprobar el enlace.</p><button className="btn" onClick={mirar}>Reintentar</button></>}
          {r && !r.ok && <span className="nota mal">Este enlace no es válido. Pide a tu gimnasio que te lo mande otra vez.</span>}
        </div>
        <h2>Pruébala aquí</h2>
        <p style={{ marginTop: 0 }}>Así se ve tu día. Toca una comida.</p>
        <DiaDeEjemplo />
        <p className="nota" style={{ textAlign: "center" }}>Día de ejemplo. En la app, el plan sale con tus calorías.</p>
        <h2>Más detalles</h2>
        <details><summary>Qué recibes</summary><div><ul>
          <li>Programación semanal ajustada a tus calorías</li>
          <li>Seis estilos: normal, vegetariano, vegano, sin gluten, cetogénica y descarga</li>
          <li>Recetario con ingredientes y pasos</li>
        </ul></div></details>
        <details open><summary>Quién ve tus datos</summary><div>
          <p style={{ marginTop: 0 }}><b>Tu gimnasio:</b> cuántas personas se han apuntado, cuántas están suscritas y el ranking: tu nombre de pila, tu racha y tus puntos de juego. No ve tu peso ni lo que registras.</p>
          <p style={{ marginBottom: 0 }}><b>Tus compañeros:</b> el mismo ranking y, además, cuánto ha cambiado tu peso desde que empezaste. Nunca cuánto pesas.</p></div></details>
        <footer><b>Alejandro Serrano</b> · Dietista-nutricionista<br />
          <a href="mailto:gbh.nutricion@gmail.com">gbh.nutricion@gmail.com</a> · <a href="/legal/">Privacidad</a></footer>
      </main>
    </div>
  );
}
