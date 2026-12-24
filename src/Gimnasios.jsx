import React, { useEffect, useState } from "react";
import { COMISION, MIN_PLAZAS, PRECIO_PLAZA, cuentasGimnasio, guardarPendiente, normalizarCodigo, textoMotivo } from "./gimnasios.js";
import { precioEstandar } from "./precioEstandar.js";

// /gimnasios · landing para dueños de gimnasio (MAESTRO-2026-1944). Solo web.
// Se llega con la invitación del correo (?c=GYM-…), que se comprueba sola y sin gastarse; se canjea al entrar
// con la cuenta del correo invitado (GBHApp, efecto «gimnasio»). La cuenta del dueño es gratis, sin plazo.
const CSS = `
html,body{margin:0;background:#0b1a12}
.gy{font-family:'DM Sans',system-ui,sans-serif;color:#e8faf0;background:#0b1a12;color-scheme:dark;line-height:1.5;font-size:17px;min-height:100vh}
.gy *{box-sizing:border-box}
.gy .w{max-width:680px;margin:0 auto}
.gy header{background:#0f4a2a;color:#fff;padding:28px 20px 40px}
.gy .marca{display:flex;align-items:center;gap:12px;font-weight:600}
.gy .marca img{width:48px;height:48px;border-radius:12px}
.gy h1{font-size:32px;line-height:1.15;margin:22px 0 10px;text-wrap:balance}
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
.gy footer{border-top:2px solid #c9a84c;padding-top:16px;margin-top:36px;font-size:15px}
`;

export default function Gimnasios({ verificar, guardar }) {
  const [txt, setTxt] = useState(() => {
    try { return (new URLSearchParams(window.location.search).get("c") || "").slice(0, 16).toUpperCase(); } catch { return ""; }
  });
  const [estado, setEstado] = useState({ t: "inicio" });   // inicio · mirando · mal · bien
  const [plazas, setPlazas] = useState(20);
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
        <h1>Dale a tus socios la nutrición que ya te preguntan</h1>
        <p>Cada socio recibe su programación semanal de comidas en la app. Tú no haces menús.</p>
      </div></header>
      <main className="w">
        <div className="caja">
          {estado.t === "bien" ? (
            <div role="status">
              <b>Invitación para {estado.gimnasio}</b>
              <p className="nota" style={{ marginBottom: 14 }}>Tu cuenta es gratis. Créala con el correo en el que recibiste la invitación ({estado.correo}): con otro no se activa.</p>
              <div className="fila">
                <button className="btn" onClick={() => { window.location.href = "/?alta=1"; }}>Crear mi cuenta</button>
                <button className="btn sec" onClick={() => { window.location.href = "/"; }}>Ya tengo cuenta</button>
              </div>
            </div>
          ) : (
            <form onSubmit={comprobar}>
              <label htmlFor="gy-c">Código de tu invitación</label>
              <div className="fila">
                <input id="gy-c" type="text" value={txt} maxLength={16} placeholder="GYM-XXXXXXXX" autoComplete="off" autoCapitalize="characters"
                  spellCheck={false} aria-describedby="gy-m" onChange={(e) => { setTxt(e.target.value); if (estado.t === "mal") setEstado({ t: "inicio" }); }} />
                <button className="btn" disabled={estado.t === "mirando"}>{estado.t === "mirando" ? "Comprobando…" : "Activar mi cuenta gratis"}</button>
              </div>
              <p className={"nota" + (estado.t === "mal" ? " mal" : "")} id="gy-m" role="status">
                {estado.t === "mal" ? estado.m : "Gratis para el dueño, sin tarjeta y sin plazo. Una invitación por gimnasio."}
              </p>
            </form>
          )}
        </div>
        <p className="nota">¿No tienes invitación? <a href="mailto:gbh.nutricion@gmail.com?subject=Invitaci%C3%B3n%20para%20mi%20gimnasio">Pídela a gbh.nutricion@gmail.com</a> con el nombre de tu gimnasio.</p>

        <h2>Cómo funciona</h2>
        <ol>
          <li>Activas tu cuenta y usas la app gratis, como la usaría un socio.</li>
          <li>En el botón Afiliados tienes un enlace para tus socios. Cada uno crea su cuenta y empieza.</li>
          <li>Ahí mismo ves cuántos se han apuntado y cuánto te repercute.</li>
        </ol>

        <h2>Lo que ganas</h2>
        <div className="precio"><b>{COMISION} €</b><span>al mes por cada socio con la suscripción Estándar activa.</span></div>
        <p>El primer objetivo son 20 socios: {COMISION * 20} € al mes si los 20 están suscritos. Tú no pagas nada.</p>

        <h2>Si prefieres incluirlo en tu cuota</h2>
        <p>Puedes comprar plazas y ponerles tú el precio. En ese caso no hay comisión.</p>
        <div className="precio"><b>{PRECIO_PLAZA} €</b><span>por plaza al mes, más IVA. Mínimo {MIN_PLAZAS} plazas.</span></div>
        <p>Por su cuenta, un socio paga {pvp} al mes. Tú decides si lo incluyes en la cuota o lo cobras aparte.</p>
        <div className="calc">
          <label htmlFor="gy-n">Plazas: {c.plazas}</label>
          <input id="gy-n" type="range" min={MIN_PLAZAS} max="100" step="5" value={plazas} onChange={(e) => setPlazas(+e.target.value)} />
          <p>Pagas <b>{c.paga} €</b> al mes, más IVA.<br />Si lo cobras a 9,99 €, te quedan unos <b>{c.queda} €</b> al mes, ya sin IVA.</p>
          <p className="nota">Cálculo con todas las plazas ocupadas y un IVA del 21 %.</p>
        </div>

        <h2>Qué recibe cada socio</h2>
        <ul>
          <li>Programación semanal ajustada a sus calorías</li>
          <li>Seis estilos: normal, vegetariano, vegano, sin gluten, cetogénica y descarga</li>
          <li>Recetario con ingredientes y pasos</li>
          <li>App para ver su plan y registrar su día</li>
        </ul>

        <h2>Qué ves tú</h2>
        <p>Cuántos socios se han dado de alta, cuántos están suscritos y tus ingresos. También el ranking de tu gimnasio: nombre de pila, racha y puntos de juego. Nunca su peso ni lo que registran.</p>

        <h2>Lo que no incluye</h2>
        <ul>
          <li>Consultas ni seguimiento personal</li>
          <li>Dietas para enfermedades: eso va en consulta</li>
          <li>Menores de edad</li>
        </ul>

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
        <p>Recibe cada semana tus comidas, ajustadas a tus calorías, en la app.</p>
      </div></header>
      <main className="w">
        <div className="caja" role="status">
          {r === undefined && <span>Comprobando el enlace…</span>}
          {ok && <>
            <button className="btn" onClick={() => { window.location.href = "/?alta=1"; }}>Crear mi cuenta</button>
            <p className="nota">Empiezas con 7 días de prueba. Después cuesta {pvp} al mes, si quieres seguir.</p>
            <p className="nota">¿Prefieres la app del iPhone? <a href={APP_STORE}>Descárgala en la App Store</a> y escribe este código al crear tu cuenta:</p>
            <p className="codigo">{codigo}</p>
          </>}
          {r === null && <><p className="nota mal" style={{ marginTop: 0 }}>No hemos podido comprobar el enlace.</p><button className="btn" onClick={mirar}>Reintentar</button></>}
          {r && !r.ok && <span className="nota mal">Este enlace no es válido. Pide a tu gimnasio que te lo mande otra vez.</span>}
        </div>
        <h2>Qué recibes</h2>
        <ul>
          <li>Programación semanal ajustada a tus calorías</li>
          <li>Seis estilos: normal, vegetariano, vegano, sin gluten, cetogénica y descarga</li>
          <li>Recetario con ingredientes y pasos</li>
        </ul>
        <h2>Qué ve tu gimnasio</h2>
        <p>Cuántas personas se han apuntado, cuántas están suscritas y el ranking: tu nombre de pila, tu racha y tus puntos de juego. No ve tu peso ni lo que registras.</p>
        <h2>Qué ven tus compañeros</h2>
        <p>El mismo ranking y, además, cuánto ha cambiado tu peso desde que empezaste. Nunca cuánto pesas.</p>
        <footer><b>Alejandro Serrano</b> · Dietista-nutricionista<br />
          <a href="mailto:gbh.nutricion@gmail.com">gbh.nutricion@gmail.com</a> · <a href="/legal/">Privacidad</a></footer>
      </main>
    </div>
  );
}
