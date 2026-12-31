import React, { useEffect, useState } from "react";
import { COMISIONES, MIN_PLAZAS, PRECIO_PLAZA, dinero, guardarPendiente, normalizarCodigo, textoMotivo } from "./gimnasios.js";
import { monedaLocal, precioEstandar } from "./precioEstandar.js";
import { LEMA_EN, marca } from "./marca.js";
import { cadena, encima, enMx } from "./i18n/capa.js";
import { SelectorIdioma } from "./Desplegable.jsx";
import { CalculadoraPlazas } from "./Plazas.jsx";
import { EJEMPLO, EjemploGimnasio, EstiloMuestra, NoIncluye, VeNoVe, enMuestra, idi, precioMuestra } from "./MuestraGimnasio.jsx";
import { Dudas, Presentacion, Vitrina } from "./PresentacionApp.jsx";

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
.gy .idiomas{margin-left:auto;display:flex;gap:6px}
@media(max-width:480px){.gy .marca>span:not(.idiomas){min-width:0}}
.gy .marca .lema{display:block;font-size:13px;font-weight:500;line-height:1.3;opacity:.8}
.gy .marca img{width:48px;height:48px;border-radius:12px}
.gy h1{font-size:34px;line-height:1.12;margin:20px 0 8px;text-wrap:balance}
.gy header p{margin:0;color:#e8faf0}
.gy main{padding:0 20px 48px}
.gy h2{color:#4dc97a;font-size:22px;margin:34px 0 10px}
.gy ul,.gy ol{margin:0;padding-left:22px}
.gy li{margin-bottom:8px}
.gy .caja{background:#12301f;border:2px solid #4dc97a;border-radius:16px;padding:20px;margin-top:-16px}
.gy h2+.caja{margin-top:0}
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
.gy .movil img{display:block;margin:0 auto}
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
.gy .opc{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 8px}
.gy .opc button{font:inherit;text-align:left;min-height:88px;padding:14px;border-radius:14px;border:2px solid #2f5a42;background:#12301f;color:#cfe9da;cursor:pointer}
.gy .opc b{display:block;font-size:19px;line-height:1.2;margin-bottom:4px;color:#e8faf0}
.gy .opc button[aria-selected=true]{background:#4dc97a;border-color:#4dc97a;color:#0a2e1a}
.gy .opc button[aria-selected=true] b{color:#0a2e1a}
.gy .opc button:focus-visible{outline:3px solid #c9a84c;outline-offset:2px}
.gy details{border-top:1.5px solid #24543a}
.gy details:last-of-type{border-bottom:1.5px solid #24543a}
.gy summary{padding:16px 2px;font-weight:600;cursor:pointer}
.gy details>div{padding:0 2px 18px}
.gy footer{border-top:2px solid #c9a84c;padding-top:16px;margin-top:36px;font-size:15px}
`;

// Idioma: el elegido (?lang= o el botón); si nunca se eligió, el del navegador. Se guarda para que el alta siga en él.
const LANG = "gbh:lang";
function useIdioma() {
  const [lang, setLang] = useState(() => {
    try { const v = JSON.parse(localStorage.getItem(LANG) || "null"); if (v === "es" || v === "en") return v; } catch { /* sin guardar */ }
    try { return /^en\b/i.test(navigator.language || "") ? "en" : "es"; } catch { return "es"; }
  });
  useEffect(() => { try { localStorage.setItem(LANG, JSON.stringify(lang)); document.documentElement.lang = encima() || (enMx() ? "es-MX" : lang); } catch { /* privado */ } }, [lang]);
  return [lang === "en", setLang];
}
const BotonIdioma = ({ en, setLang }) => <span className="idiomas"><SelectorIdioma en={en} setLang={setLang} /></span>;


const TG = { t1: "#e8faf0", t2: "#b8f5cc", bG: "#1c3a28", bg: "#0a2e1a", cta1: "#4dc97a", au1: "#e9c46a" };

export default function Gimnasios({ verificar, guardar }) {
  const [en, setLang] = useIdioma();
  const t = (es, ing) => (en ? ing : es);
  const [txt, setTxt] = useState(() => {
    try { return (new URLSearchParams(window.location.search).get("c") || "").slice(0, 16).toUpperCase(); } catch { return ""; }
  });
  const [conCodigo] = useState(() => !!txt.trim());
  // Vienen del correo: `pago=ok` al volver de pagar las plazas; `probar=1` entra en la app sin parar aquí.
  const [[pagado, probar]] = useState(() => {
    try { const q = new URLSearchParams(window.location.search); return [q.get("pago") === "ok", q.get("probar") === "1"]; } catch { return [false, false]; }
  });
  const [estado, setEstado] = useState({ t: "inicio" });   // inicio · mirando · mal · bien
  const [opcion, setOpcion] = useState("plazas");   // plazas (vende a tu precio) · comision
  const [socios, setSocios] = useState(20);
  const moneda = monedaLocal(), COMISION = COMISIONES[moneda];
  const plaza = moneda === "USD" || moneda === "EUR" ? PRECIO_PLAZA : 0;   // en libras y pesos no hay importe
  const abierto = moneda === "USD";   // la compra desde la app está abierta solo en dólares
  const esPlazas = opcion === "plazas";
  // Importe en la moneda del gimnasio, escrito como toca en español y en inglés
  const imp = (n) => moneda === "GBP" ? [`£${n}`, `£${n}`] : moneda === "USD" ? [`$${n}`, `$${n}`] : moneda === "MXN" ? [`${n} pesos`, `${n} pesos`] : [`${n} €`, `€${n}`];
  const [comEs, comEn] = imp(COMISION), [ganaEs, ganaEn] = imp(socios * COMISION);
  const pvp = precioEstandar({ created_at: new Date().toISOString() })[en ? "en" : "es"];
  useEffect(() => { try { document.title = cadena(t("GBH Nutrición para gimnasios", "GBH Nutrition for gyms")); } catch { /* sin título */ } }, [en]);

  const mirar = async (valor) => {
    const codigo = normalizarCodigo(valor);
    if (!codigo) { setEstado({ t: "mal", m: { motivo: "no_existe" } }); return; }
    setEstado({ t: "mirando" });
    const r = await verificar(codigo);
    if (r && r.ok) { guardar(guardarPendiente(codigo)); if (probar && !pagado) { window.location.replace("/?alta=1"); return; } setEstado({ t: "bien", gimnasio: r.gimnasio, correo: r.correo }); }
    else setEstado({ t: "mal", m: r });
  };
  useEffect(() => { if (txt.trim()) mirar(txt); }, []);   // viene del enlace del correo
  const comprobar = (ev) => {
    ev.preventDefault();
    if (estado.t === "mirando") return;
    if (!txt.trim()) { setEstado({ t: "mal", m: "vacio" }); return; }
    mirar(txt);
  };

  // Con el código del correo, la invitación va arriba; sin código no sirve de nada y manda el ejemplo.
  const caja = <>
        <div className="caja">
          {estado.t === "bien" ? (
            <div role="status">
              <b style={{ fontSize: 20 }}>{estado.gimnasio}{pagado ? t(": pago recibido", ": payment received") : t(", tu cuenta gratis está lista", ", your free account is ready")}</b>
              {pagado && <p style={{ margin: "8px 0 0" }}>{t("Falta un paso: crea tu cuenta con este correo, conecta tu banco y pon tu precio.", "One step left: create your account with this email, connect your bank and set your price.")}</p>}
              <button className="btn gr" style={{ marginTop: 14 }} onClick={() => { window.location.href = "/?alta=1"; }}>{pagado ? t("Crear mi cuenta", "Create my account") : t("Empezar", "Get started")}</button>
              <p className="nota">{t("Usa este correo:", "Use this email:")} <b>{estado.correo}</b>. {t("Con otro no se activa. Sin tarjeta.", "It won’t activate with any other. No card needed.")}</p>
              <button className="enl" onClick={() => { window.location.href = "/"; }}>{t("Ya tengo cuenta", "I already have an account")}</button>
            </div>
          ) : (
            <form onSubmit={comprobar}>
              <label htmlFor="gy-c">{t("Código de tu invitación", "Your invitation code")}</label>
              <div className="fila">
                <input id="gy-c" type="text" value={txt} maxLength={16} placeholder="GYM-XXXXXXXX" autoComplete="off" autoCapitalize="characters"
                  spellCheck={false} aria-describedby="gy-m" onChange={(e) => { setTxt(e.target.value); if (estado.t === "mal") setEstado({ t: "inicio" }); }} />
                <button className="btn" disabled={estado.t === "mirando"}>{estado.t === "mirando" ? t("Comprobando…", "Checking…") : t("Probar gratis", "Try it free")}</button>
              </div>
              <p className={"nota" + (estado.t === "mal" ? " mal" : "")} id="gy-m" role="status">
                {estado.t !== "mal" ? t("Gratis para el dueño, sin tarjeta y sin plazo.", "Free for the owner. No card, no time limit.")
                  : estado.m === "vacio" ? t("Escribe el código de tu invitación. Si no tienes, pídenosla por correo.", "Enter your invitation code. If you don’t have one, ask us by email.") : textoMotivo(estado.m, en)}
              </p>
            </form>
          )}
        </div>
        {estado.t !== "bien" && <p className="nota">{t("¿No tienes invitación?", "No invitation?")} <a href={"mailto:gbh.nutricion@gmail.com?subject=" + encodeURIComponent(t("Invitación para mi gimnasio", "Invitation for my gym"))}>{t("Pídela a", "Ask for one at")} gbh.nutricion@gmail.com</a> {t("con el nombre de tu gimnasio. Hay una por gimnasio.", "with the name of your gym. There is one per gym.")}</p>}
  </>;
  return (
    <div className="gy">
      <style>{CSS}</style><EstiloMuestra />
      <header><div className="w">
        <div className="marca"><img src="/icons/icon-96x96.png?v=20260824" alt="" width="48" height="48" /><span>{marca(en)}{en && <small className="lema">{LEMA_EN}</small>}</span><BotonIdioma en={en} setLang={setLang} /></div>
        <h1>{t("Nutrición para tus socios, sin trabajo para ti", "Nutrition for your members, no work for you")}</h1>
        <p>{plaza ? t(`Compra plazas a ${dinero(plaza, moneda)} y véndelas al precio que quieras. Tus socios te pagan a ti, cada mes.`, `Buy places at ${dinero(plaza, moneda)} and sell them at your own price. Your members pay you, every month.`)
          : t("Compra plazas y véndelas al precio que quieras. Tus socios te pagan a ti, cada mes.", "Buy places and sell them at your own price. Your members pay you, every month.")}</p>
      </div></header>
      <main className="w">
        {conCodigo && caja}

        <h2 id="gy-op">{t("Elige cómo ganar", "Choose how you earn")}</h2>
        <div className="opc" role="tablist" aria-labelledby="gy-op">
          {[["plazas", t("Vende a tu precio", "Sell at your price"), t("Tus socios te pagan a ti", "Your members pay you")],
            ["comision", t("Gana una comisión", "Earn a commission"), t(`${comEs} al mes por socio`, `${comEn} a month per member`)]].map(([id, a, b]) =>
            <button key={id} type="button" role="tab" id={`gy-t-${id}`} aria-controls="gy-panel" aria-selected={opcion === id} tabIndex={opcion === id ? 0 : -1} onClick={() => setOpcion(id)}
              onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const o = id === "plazas" ? "comision" : "plazas"; setOpcion(o); document.getElementById(`gy-t-${o}`).focus(); } }}><b>{a}</b>{b}</button>)}
        </div>
        <div role="tabpanel" id="gy-panel" aria-labelledby={`gy-t-${opcion}`}>
        <h2>{t("Cómo funciona", "How it works")}</h2>
        {esPlazas ? <ol className="pasos">
          <li><span aria-hidden="true">💳</span><span><b>{t("Compra tus plazas", "Buy your places")}</b>{plaza ? t(`Desde ${MIN_PLAZAS} plazas, ${dinero(MIN_PLAZAS * plaza, moneda)} al mes.`, `From ${MIN_PLAZAS} places, ${dinero(MIN_PLAZAS * plaza, moneda)} a month.`) : t(`Desde ${MIN_PLAZAS} plazas, con un pago al mes.`, `From ${MIN_PLAZAS} places, with one payment a month.`)}</span></li>
          <li><span aria-hidden="true">🏦</span><span><b>{t("Conecta tu banco", "Connect your bank")}</b>{t("Una sola vez, con Stripe.", "Just once, with Stripe.")}</span></li>
          <li><span aria-hidden="true">🏷️</span><span><b>{t("Pon tu precio", "Set your price")}</b>{t("Recibes tu enlace, tu QR y tu cartel.", "You get your link, your QR code and your poster.")}</span></li>
          <li><span aria-hidden="true">💶</span><span><b>{t("Cobra cada mes", "Get paid every month")}</b>{t("El socio escanea, paga y su plan se activa solo. Si cambias el precio, el QR sigue siendo el mismo.", "Members scan, pay and their plan turns on by itself. Change your price and the QR code stays the same.")}</span></li>
        </ol> : <ol className="pasos">
          <li><span aria-hidden="true">📱</span><span><b>{t("Entra y pruébala", "Join and try it")}</b>{t("Úsala gratis, como un socio más.", "Use it for free, like any member.")}</span></li>
          <li><span aria-hidden="true">🔗</span><span><b>{t("Comparte tu enlace", "Share your link")}</b>{t("Tus socios se apuntan solos.", "Your members sign themselves up.")}</span></li>
          <li><span aria-hidden="true">🏋️</span><span><b>{t("Mira cómo crece", "Watch it grow")}</b>{t("En Afiliados ves tus altas y tus ingresos.", "Under Members you see sign-ups and income.")}</span></li>
        </ol>}
        {esPlazas && !abierto && <p className="nota">{t("En tu país la compra todavía no se hace desde la app. Escríbenos y la preparamos contigo:", "In your country you can’t buy from the app yet. Write to us and we’ll set it up with you:")} <a href={"mailto:gbh.nutricion@gmail.com?subject=" + encodeURIComponent(t("Plazas para mi gimnasio", "Places for my gym"))}>gbh.nutricion@gmail.com</a></p>}

        <h2>{t("Así queda en tu gimnasio", "How it looks in your gym")}</h2>
        <p style={{ marginTop: 0 }}>{esPlazas ? t("Escribe tu gimnasio y tu precio: salen tu cartel, tu QR y tu enlace.", "Type your gym and your price: you get your poster, your QR code and your link.") : t("Escribe tu gimnasio: salen tu cartel, tu QR y tu enlace.", "Type your gym: you get your poster, your QR code and your link.")}</p>
        <EjemploGimnasio key={opcion} en={en} plaza={esPlazas ? (plaza || 1) : 0} moneda={moneda} comision={COMISION} nombre={estado.gimnasio} />

        <h2>{t("Lo que ganas", "What you earn")}</h2>
        <div className="calc" style={{ marginTop: 0 }}>{esPlazas ? (plaza ? <>
          <CalculadoraPlazas soloVenta cuesta={plaza} moneda={moneda} comision={COMISION} en={en} T={TG} />
          {moneda === "EUR" && <p className="nota">{t("A los 5 € por plaza se les suma el IVA. El precio que pongas a tus socios ya lleva el suyo dentro.", "VAT is added to the €5 per place. The price you set for your members already includes theirs.")}</p>}
        </> : <p style={{ margin: 0 }}>{t("Tú cobras tu precio a cada socio y pagas un precio fijo por plaza. La diferencia es tuya. Escríbenos y te damos el precio en tu moneda.", "You charge each member your own price and pay a fixed price per place. The difference is yours. Write to us and we’ll give you the price in your currency.")}</p>) : <>
          <label htmlFor="gy-s">{t(`Con ${socios} socios suscritos`, `With ${socios} subscribed members`)}</label>
          <div className="gana">{t(`${ganaEs} al mes`, `${ganaEn} a month`)}</div>
          <input id="gy-s" type="range" min="5" max="200" step="5" value={socios} onChange={(e) => setSocios(+e.target.value)} />
          <p className="nota">{t(`${comEs} al mes por cada socio con la suscripción Estándar activa. Tú no pagas nada.`, `${comEn} a month for every member with an active Standard subscription. You pay nothing.`)}</p>
          <p className="nota">{t(`Por su cuenta, un socio paga ${pvp} al mes.`, `On their own, a member pays ${pvp} a month.`)}</p>
        </>}</div>
        </div>

        <h2>{t("Lo que recibe cada socio", "What each member receives")}</h2>
        <Vitrina en={en} href={`/${esPlazas ? "p" : "g"}/${EJEMPLO}?lang=${idi(en)}`} />

        <h2>{t("Más detalles", "More details")}</h2>
        <details><summary>{t("Qué ves tú y qué no", "What you see and what you don’t")}</summary><div><VeNoVe en={en} />{t("Cuántos socios se han dado de alta, cuántos están suscritos y tus ingresos. También el ranking de tu gimnasio: nombre de pila, racha y puntos de juego. Nunca su peso ni lo que registran.", "How many members have signed up, how many are subscribed, and your income. Also your gym’s ranking: first name, streak and game points. Never their weight or what they log.")}</div></details>
        <details><summary>{t("Lo que no incluye", "What it doesn’t include")}</summary><div><NoIncluye en={en} /></div></details>
        {!conCodigo && <><h2>{t("Pruébala tú primero", "Try it yourself first")}</h2>{caja}</>}

        <footer><b>Alejandro Serrano</b> · {t("Dietista-nutricionista", "Nutritionist")}<br />
          <a href="mailto:gbh.nutricion@gmail.com">gbh.nutricion@gmail.com</a> · <a href="/legal/">{t("Privacidad", "Privacy")}</a></footer>
      </main>
    </div>
  );
}

const APP_STORE = "https://apps.apple.com/es/app/id6807161350";

// Lo que ve un dueño que abre el ejemplo: la página de sus socios, con el botón apagado. No crea nada ni cobra.
const EsEjemplo = ({ en }) => {
  const t = (es, ing) => (en ? ing : es);
  return <p className="ejem"><b>{t("Esto es un ejemplo.", "This is an example.")}</b> {t("Así verán tus socios la página. Aquí no se cobra nada.", "This is the page your members will see. Nothing is charged here.")} <a href="/gimnasios">{t("Volver", "Go back")}</a></p>;
};

// /g/SOC-… · el enlace que el dueño comparte con sus socios. Guarda el código y la cuenta nueva se suma al gimnasio.
export function SocioGimnasio({ codigo, verificar, guardar }) {
  const [en, setLang] = useIdioma();
  const t = (es, ing) => (en ? ing : es);
  const [r, setR] = useState(undefined);   // undefined: mirando · null: sin red
  const pvp = precioEstandar({ created_at: new Date().toISOString() })[en ? "en" : "es"];
  const mirar = async () => {
    setR(undefined);
    if (enMuestra()) { setR({ ok: true, gimnasio: EJEMPLO }); return; }
    const x = codigo ? await verificar(codigo) : { ok: false, motivo: "no_existe" };
    if (x && x.ok) guardar(guardarPendiente(codigo));
    setR(x);
  };
  useEffect(() => { try { document.title = cadena(marca(en)); } catch { /* sin título */ } }, [en]);
  useEffect(() => { mirar(); }, []);
  const ok = !!(r && r.ok);
  const caja = (
        <div className="caja" role="status">
          {r === undefined && <span>{t("Comprobando el enlace…", "Checking the link…")}</span>}
          {ok && <>
            <button className="btn gr" disabled={enMuestra()} onClick={() => { window.location.href = "/?alta=1"; }}>{t("Empezar", "Get started")}</button>
            <p className="nota">{t(`Empiezas con 7 días de prueba. Después cuesta ${pvp} al mes, si quieres seguir.`, `You start with a 7-day trial. After that it costs ${pvp} a month, if you want to carry on.`)}</p>
            <p className="nota">{t("¿Prefieres la app del iPhone?", "Prefer the iPhone app?")} <a href={APP_STORE}>{t("Descárgala en la App Store", "Download it from the App Store")}</a> {t("y escribe este código al crear tu cuenta:", "and enter this code when you create your account:")}</p>
            <p className="codigo">{codigo || EJEMPLO}</p>
          </>}
          {r === null && <><p className="nota mal" style={{ marginTop: 0 }}>{t("No hemos podido comprobar el enlace.", "We couldn’t check the link.")}</p><button className="btn" onClick={mirar}>{t("Reintentar", "Try again")}</button></>}
          {r && !r.ok && <span className="nota mal">{t("Este enlace no es válido. Pide a tu gimnasio que te lo mande otra vez.", "This link isn’t valid. Ask your gym to send it again.")}</span>}
        </div>
  );
  return (
    <div className="gy">
      <style>{CSS}</style><EstiloMuestra />
      <header><div className="w">
        <div className="marca"><img src="/icons/icon-96x96.png?v=20260824" alt="" width="48" height="48" /><span>{marca(en)}{en && <small className="lema">{LEMA_EN}</small>}</span><BotonIdioma en={en} setLang={setLang} /></div>
        <h1>{ok ? t(`${r.gimnasio} te invita a comer mejor`, `${r.gimnasio} invites you to eat better`) : t("Tu programación semanal de comidas", "Your weekly meal plan")}</h1>
        <p>{t("Tu plan de comidas de la semana, con tus calorías, en el móvil.", "Your meal plan for the week, with your calories, on your phone.")}</p>
        {ok && <a className="baja" href="#apuntarse">{t("Ver cómo apuntarme ↓", "See how to join ↓")}</a>}
      </div></header>
      <main className="w">
        {enMuestra() && <EsEjemplo en={en} />}
        {!ok && caja}
        <Presentacion en={en} />
        <h2>{t("Más detalles", "More details")}</h2>
        <Dudas en={en} />
        <details><summary>{t("Quién ve tus datos", "Who sees your data")}</summary><div><VeNoVe en={en} socio />
          <p style={{ marginTop: 0 }}><b>{t("Tu gimnasio:", "Your gym:")}</b> {t("cuántas personas se han apuntado, cuántas están suscritas y el ranking: tu nombre de pila, tu racha y tus puntos de juego. No ve tu peso ni lo que registras.", "how many people have signed up, how many are subscribed, and the ranking: your first name, streak and game points. It can’t see your weight or what you log.")}</p>
          <p style={{ marginBottom: 0 }}><b>{t("Tus compañeros:", "Other members:")}</b> {t("el mismo ranking y, además, cuánto ha cambiado tu peso desde que empezaste. Nunca cuánto pesas.", "the same ranking, plus how much your weight has changed since you started. Never how much you weigh.")}</p></div></details>
        {ok && <div className="fin" id="apuntarse"><h2>{t(`Empieza hoy con ${r.gimnasio}`, `Start today with ${r.gimnasio}`)}</h2>{caja}</div>}
        <footer><b>Alejandro Serrano</b> · {t("Dietista-nutricionista", "Nutritionist")}<br />
          <a href="mailto:gbh.nutricion@gmail.com">gbh.nutricion@gmail.com</a> · <a href="/legal/">{t("Privacidad", "Privacy")}</a></footer>
      </main>
    </div>
  );
}

// /p/SOC-… · el socio paga su plaza al gimnasio, al precio que ha puesto el gimnasio (MAESTRO-2026-2157). Solo web.
// El cobro lo hace el gimnasio en su propia cuenta; la plaza se activa sola al entrar en la app con ese móvil.
const PLAZA_RES = "gbh:plaza-res";
export function PlazaGimnasio({ codigo, ver, pagar, confirmar, guardar }) {
  const [en, setLang] = useIdioma();
  const t = (es, ing) => (en ? ing : es);
  const [vuelta] = useState(() => { try { return new URLSearchParams(window.location.search).get("ok") || ""; } catch { return ""; } });
  const [r, setR] = useState(undefined);        // undefined: mirando · null: sin red
  const [pago, setPago] = useState("mirando");  // al volver de pagar: mirando · pagada · espera · mal
  const [yendo, setYendo] = useState(false);
  const [fallo, setFallo] = useState("");
  const mirar = async () => {
    setR(undefined);
    if (enMuestra()) { setR({ ok: true, hay: true, gimnasio: EJEMPLO, precio: precioMuestra(monedaLocal()), moneda: monedaLocal() }); return; }
    setR(codigo ? await ver(codigo) : { ok: false, motivo: "no_existe" });
  };
  const comprobar = async () => {
    setPago("mirando");
    for (let i = 0; i < 6; i++) {
      const x = await confirmar({ plaza: vuelta });
      if (x && x.estado === "pagada") {
        guardar({ plaza: vuelta, t: Date.now() });
        try { sessionStorage.removeItem(PLAZA_RES); } catch { /* sin memoria */ }
        setPago("pagada"); return;
      }
      if (x && x.estado === "baja") { setPago("mal"); return; }
      await new Promise((f) => setTimeout(f, 2500));
    }
    setPago("espera");
  };
  useEffect(() => { try { document.title = cadena(marca(en)); } catch { /* sin título */ } }, [en]);
  useEffect(() => { mirar(); if (vuelta) comprobar(); }, []);
  const ir = async () => {
    if (yendo || enMuestra()) return;
    setYendo(true); setFallo("");
    let reserva = null; try { reserva = sessionStorage.getItem(PLAZA_RES); } catch { /* sin memoria */ }
    const x = await pagar(reserva ? { codigo, reserva } : { codigo });
    if (x && x.url) {
      try { sessionStorage.setItem(PLAZA_RES, x.plaza); } catch { /* sin memoria */ }
      window.location.href = x.url; return;
    }
    setYendo(false);
    if (x && x.motivo === "lleno") setR((y) => ({ ...y, hay: false }));
    else setFallo(t("No hemos podido abrir el pago. Inténtalo de nuevo en un momento.", "We couldn’t open the payment page. Please try again in a moment."));
  };
  const gim = r && r.gimnasio, precio = r && r.ok ? dinero(r.precio, r.moneda) : "";
  const hecho = vuelta && pago === "pagada";
  const venta = !vuelta && !!(r && r.ok && r.hay);   // la inscripción va al final, después de ver la app
  const caja = (
        <div className="caja" role="status">
          {vuelta ? <>
            {pago === "mirando" && <span>{t("Comprobando tu pago…", "Checking your payment…")}</span>}
            {pago === "pagada" && <>
              <button className="btn gr" onClick={() => { window.location.href = "/?alta=1"; }}>{t("Crear mi cuenta", "Create my account")}</button>
              <button className="btn" style={{ marginTop: 10 }} onClick={() => { window.location.href = "/"; }}>{t("Ya tengo cuenta", "I already have an account")}</button>
              <p className="nota">{t("Hazlo en este mismo móvil: tu plan se activa solo al entrar. Después puedes instalar la app y entrar con la misma cuenta.", "Do it on this same phone: your plan turns on by itself when you sign in. After that you can install the app and sign in with the same account.")}</p>
            </>}
            {pago === "espera" && <><p className="nota" style={{ marginTop: 0 }}>{t("El pago todavía se está confirmando. No pagues otra vez.", "Your payment is still being confirmed. Please don’t pay again.")}</p><button className="btn" onClick={comprobar}>{t("Volver a comprobar", "Check again")}</button></>}
            {pago === "mal" && <span className="nota mal">{t("Esta plaza ya no está activa. Pregunta en tu gimnasio.", "This place is no longer active. Ask at your gym.")}</span>}
          </> : <>
            {r === undefined && <span>{t("Comprobando el enlace…", "Checking the link…")}</span>}
            {r && r.ok && r.hay && <>
              <div className="precio" style={{ marginTop: 0 }}><b>{precio}</b><span>{t("al mes", "a month")}</span></div>
              <button className="btn gr" disabled={yendo || enMuestra()} onClick={ir}>{yendo ? t("Abriendo el pago…", "Opening payment…") : t("Pagar y empezar", "Pay and start")}</button>
              {fallo && <p className="nota mal">{fallo}</p>}
              <p className="nota">{t(`Pagas a ${gim}. Se renueva cada mes y puedes cancelar cuando quieras desde tu perfil.`, `You pay ${gim}. It renews every month and you can cancel any time from your profile.`)}</p>
            </>}
            {r && r.ok && !r.hay && <span>{t(`Ahora mismo no quedan plazas. Pregunta en ${gim}.`, `There are no places left right now. Ask at ${gim}.`)}</span>}
            {r === null && <><p className="nota mal" style={{ marginTop: 0 }}>{t("No hemos podido comprobar el enlace.", "We couldn’t check the link.")}</p><button className="btn" onClick={mirar}>{t("Reintentar", "Try again")}</button></>}
            {r && !r.ok && <span className="nota mal">{t("Este enlace no está disponible ahora. Pregunta en tu gimnasio.", "This link isn’t available right now. Ask at your gym.")}</span>}
          </>}
        </div>
  );
  return (
    <div className="gy">
      <style>{CSS}</style><EstiloMuestra />
      <header><div className="w">
        <div className="marca"><img src="/icons/icon-96x96.png?v=20260824" alt="" width="48" height="48" /><span>{marca(en)}{en && <small className="lema">{LEMA_EN}</small>}</span><BotonIdioma en={en} setLang={setLang} /></div>
        <h1>{hecho ? t("Pago hecho. Crea tu cuenta", "You’ve paid. Create your account") : gim ? t(`Tu plan de comidas con ${gim}`, `Your meal plan with ${gim}`) : t("Tu programación semanal de comidas", "Your weekly meal plan")}</h1>
        <p>{t("Tu plan de comidas de la semana, con tus calorías, en el móvil.", "Your meal plan for the week, with your calories, on your phone.")}</p>
        {venta && <a className="baja" href="#apuntarse">{t("Ver cómo apuntarme ↓", "See how to join ↓")}</a>}
      </div></header>
      <main className="w">
        {enMuestra() && <EsEjemplo en={en} />}
        {!venta && caja}
        {!vuelta && r && r.ok && <Presentacion en={en} />}
        <h2>{t("Más detalles", "More details")}</h2>
        <Dudas en={en} />
        <details><summary>{t("Quién ve tus datos", "Who sees your data")}</summary><div><VeNoVe en={en} socio />
          <p style={{ marginTop: 0 }}><b>{t("Tu gimnasio:", "Your gym:")}</b> {t("tu pago y el nombre que pongas al pagar, y el ranking: tu nombre de pila, tu racha y tus puntos de juego. No ve tu peso ni lo que registras.", "your payment and the name you enter when you pay, plus the ranking: your first name, your streak and your game points. They don’t see your weight or what you log.")}</p>
          <p style={{ marginBottom: 0 }}><b>{t("Tus compañeros:", "Other members:")}</b> {t("el mismo ranking y, además, cuánto ha cambiado tu peso desde que empezaste. Nunca cuánto pesas.", "the same ranking, plus how much your weight has changed since you started. Never how much you weigh.")}</p>
        </div></details>
        {venta && <div className="fin" id="apuntarse"><h2>{t(`Empieza hoy con ${gim}`, `Start today with ${gim}`)}</h2>{caja}</div>}
        <footer><b>Alejandro Serrano</b> · {t("Dietista-nutricionista", "Nutritionist")}<br />
          <a href="mailto:gbh.nutricion@gmail.com">gbh.nutricion@gmail.com</a> · <a href="/legal/">{t("Privacidad", "Privacy")}</a></footer>
      </main>
    </div>
  );
}
