import React, { useEffect, useState } from "react";
import { COMISION, MIN_PLAZAS, PRECIO_PLAZA, cuentasGimnasio, guardarPendiente, normalizarCodigo, textoMotivo } from "./gimnasios.js";
import { enLibras, precioEstandar } from "./precioEstandar.js";
import { urlBo } from "./boImagen.js";
import { LEMA_EN, marca } from "./marca.js";
import { cadena, encima } from "./i18n/capa.js";
import { SelectorIdioma } from "./Desplegable.jsx";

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
  useEffect(() => { try { localStorage.setItem(LANG, JSON.stringify(lang)); document.documentElement.lang = encima() || lang; } catch { /* privado */ } }, [lang]);
  return [lang === "en", setLang];
}
const BotonIdioma = ({ en, setLang }) => <span className="idiomas"><SelectorIdioma en={en} setLang={setLang} /></span>;

// El día de un socio, para tocarlo aquí mismo: se entiende la app en diez segundos y sin crear cuenta.
// Es un ejemplo y lo dice; no guarda nada.
const DIA = [["☀️", ["Desayuno", "Breakfast"], ["Tostadas con tomate y pavo", "Toast with tomato and turkey"]], ["🍽️", ["Comida", "Lunch"], ["Pollo al limón con arroz", "Lemon chicken with rice"]], ["🌙", ["Cena", "Dinner"], ["Salmón con brócoli", "Salmon with broccoli"]]];
const LANA = { id: "blanca", W: "#FFFFFF", w: "#D8D8D8" };
function DiaDeEjemplo({ en }) {
  const t = (es, ing) => (en ? ing : es);
  const [hechas, setHechas] = useState([]);
  const n = hechas.length, fin = n === DIA.length;
  const tocar = (i) => setHechas((h) => (h.includes(i) ? h.filter((x) => x !== i) : [...h, i]));
  return (
    <div className="movil" data-ejemplo>
      <img key={n} className={n ? "salta" : ""} width="132" height="130" src={urlBo(LANA, [], n === DIA.length ? "salta" : "feliz")} alt={t("Bo, la oveja de la app", "Bo, the sheep in the app")} />
      <div className="globo" role="status">{fin ? t("¡Día completo! Así de fácil 🎉", "Day complete! It’s that easy 🎉") : n ? t(`¡Bien! Te ${n === 2 ? "queda 1" : "quedan 2"}`, `Nice! ${3 - n} to go`) : t("Toca lo que ya has comido", "Tap what you’ve already eaten")}</div>
      <div className="barra"><i style={{ width: `${(n / DIA.length) * 100}%` }} /></div>
      {DIA.map(([e, toma, plato], i) => (
        <button key={toma[0]} type="button" className="toma" aria-pressed={hechas.includes(i)} onClick={() => tocar(i)}>
          <span aria-hidden="true">{e}</span><span><small>{t(...toma)}</small><b>{t(...plato)}</b></span><em aria-hidden="true">{hechas.includes(i) ? "✓" : ""}</em>
        </button>
      ))}
    </div>
  );
}

const queRecibe = (t) => (
  <ul>
    <li>{t("Programación semanal ajustada a sus calorías", "Weekly meal plan matched to their calories")}</li>
    <li>{t("Seis estilos: normal, vegetariano, vegano, sin gluten, cetogénica y descarga", "Six styles: regular, vegetarian, vegan, gluten-free, keto and weigh-in (pre-competition)")}</li>
    <li>{t("Recetario con ingredientes y pasos", "Recipe book with ingredients and steps")}</li>
    <li>{t("App para ver su plan y registrar su día", "App to see their plan and log their day")}</li>
  </ul>
);

export default function Gimnasios({ verificar, guardar }) {
  const [en, setLang] = useIdioma();
  const t = (es, ing) => (en ? ing : es);
  const [txt, setTxt] = useState(() => {
    try { return (new URLSearchParams(window.location.search).get("c") || "").slice(0, 16).toUpperCase(); } catch { return ""; }
  });
  const [estado, setEstado] = useState({ t: "inicio" });   // inicio · mirando · mal · bien
  const [plazas, setPlazas] = useState(20);
  const [socios, setSocios] = useState(20);
  const c = cuentasGimnasio(plazas);
  const gb = enLibras();   // apagado hoy: ver LIBRAS en precioEstandar.js
  const pvp = precioEstandar({ created_at: new Date().toISOString() })[en ? "en" : "es"];
  useEffect(() => { try { document.title = cadena(t("GBH Nutrición para gimnasios", "GBH Nutrition for gyms")); } catch { /* sin título */ } }, [en]);

  const mirar = async (valor) => {
    const codigo = normalizarCodigo(valor);
    if (!codigo) { setEstado({ t: "mal", m: { motivo: "no_existe" } }); return; }
    setEstado({ t: "mirando" });
    const r = await verificar(codigo);
    if (r && r.ok) { guardar(guardarPendiente(codigo)); setEstado({ t: "bien", gimnasio: r.gimnasio, correo: r.correo }); }
    else setEstado({ t: "mal", m: r });
  };
  useEffect(() => { if (txt.trim()) mirar(txt); }, []);   // viene del enlace del correo
  const comprobar = (ev) => {
    ev.preventDefault();
    if (estado.t === "mirando") return;
    if (!txt.trim()) { setEstado({ t: "mal", m: "vacio" }); return; }
    mirar(txt);
  };

  return (
    <div className="gy">
      <style>{CSS}</style>
      <header><div className="w">
        <div className="marca"><img src="/icons/icon-96x96.png?v=20260824" alt="" width="48" height="48" /><span>{marca(en)}{en && <small className="lema">{LEMA_EN}</small>}</span><BotonIdioma en={en} setLang={setLang} /></div>
        <h1>{t("Nutrición para tus socios, sin trabajo para ti", "Nutrition for your members, no work for you")}</h1>
        <p>{gb ? t(`Cada uno recibe su plan de comidas en el móvil. Tú ganas £${COMISION} al mes por cada socio suscrito.`, `Each one gets a meal plan on their phone. You earn £${COMISION} a month for every subscribed member.`)
          : t(`Cada uno recibe su plan de comidas en el móvil. Tú ganas ${COMISION} € al mes por cada socio suscrito.`, `Each one gets a meal plan on their phone. You earn €${COMISION} a month for every subscribed member.`)}</p>
      </div></header>
      <main className="w">
        <div className="caja">
          {estado.t === "bien" ? (
            <div role="status">
              <b style={{ fontSize: 20 }}>{estado.gimnasio}{t(", tu cuenta gratis está lista", ", your free account is ready")}</b>
              <button className="btn gr" style={{ marginTop: 14 }} onClick={() => { window.location.href = "/?alta=1"; }}>{t("Empezar", "Get started")}</button>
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

        <h2>{t("Pruébala aquí", "Try it here")}</h2>
        <p style={{ marginTop: 0 }}>{t("Así ve tu socio su día. Toca una comida.", "This is how your members see their day. Tap a meal.")}</p>
        <DiaDeEjemplo en={en} />
        <p className="nota" style={{ textAlign: "center" }}>{t("Día de ejemplo. En la app, el plan sale con las calorías de cada uno.", "Sample day. In the app, the plan uses each person’s calories.")}</p>

        <h2>{t("Cómo funciona", "How it works")}</h2>
        <ol className="pasos">
          <li><span aria-hidden="true">📱</span><span><b>{t("Entra y pruébala", "Join and try it")}</b>{t("Úsala gratis, como un socio más.", "Use it for free, like any member.")}</span></li>
          <li><span aria-hidden="true">🔗</span><span><b>{t("Comparte tu enlace", "Share your link")}</b>{t("Tus socios se apuntan solos.", "Your members sign themselves up.")}</span></li>
          <li><span aria-hidden="true">🏋️</span><span><b>{t("Mira cómo crece", "Watch it grow")}</b>{t("En Afiliados ves tus altas y tus ingresos.", "Under Members you see sign-ups and income.")}</span></li>
        </ol>

        <h2>{t("Lo que ganas", "What you earn")}</h2>
        <div className="calc" style={{ marginTop: 0 }}>
          <label htmlFor="gy-s">{t(`Con ${socios} socios suscritos`, `With ${socios} subscribed members`)}</label>
          <div className="gana">{gb ? t(`£${socios * COMISION} al mes`, `£${socios * COMISION} a month`) : t(`${socios * COMISION} € al mes`, `€${socios * COMISION} a month`)}</div>
          <input id="gy-s" type="range" min="5" max="200" step="5" value={socios} onChange={(e) => setSocios(+e.target.value)} />
          <p className="nota">{gb ? t(`£${COMISION} al mes por cada socio con la suscripción Estándar activa. Tú no pagas nada.`, `£${COMISION} a month for every member with an active Standard subscription. You pay nothing.`)
            : t(`${COMISION} € al mes por cada socio con la suscripción Estándar activa. Tú no pagas nada.`, `€${COMISION} a month for every member with an active Standard subscription. You pay nothing.`)}</p>
        </div>

        <h2>{t("Más detalles", "More details")}</h2>
        <details><summary>{t("Qué recibe cada socio", "What each member gets")}</summary><div>{queRecibe(t)}
          <p style={{ marginBottom: 0 }}>{t(`Por su cuenta, un socio paga ${pvp} al mes.`, `On their own, a member pays ${pvp} a month.`)}</p></div></details>
        <details><summary>{t("Qué ves tú y qué no", "What you see and what you don’t")}</summary><div>{t("Cuántos socios se han dado de alta, cuántos están suscritos y tus ingresos. También el ranking de tu gimnasio: nombre de pila, racha y puntos de juego. Nunca su peso ni lo que registran.", "How many members have signed up, how many are subscribed, and your income. Also your gym’s ranking: first name, streak and game points. Never their weight or what they log.")}</div></details>
        {/* Las plazas solo tienen precio en euros: con las libras encendidas no se enseñan */}
        {!gb && <details><summary>{t("Prefiero incluirlo en mi cuota", "I’d rather include it in my membership fee")}</summary><div>
          <p style={{ marginTop: 0 }}>{t("Puedes comprar plazas y ponerles tú el precio. En ese caso no hay comisión.", "You can buy places and set your own price. In that case there is no commission.")}</p>
          <div className="precio"><b>{t(`${PRECIO_PLAZA} €`, `€${PRECIO_PLAZA}`)}</b><span>{t(`por plaza al mes, más IVA. Mínimo ${MIN_PLAZAS} plazas.`, `per place a month, plus VAT. Minimum ${MIN_PLAZAS} places.`)}</span></div>
          <div className="calc">
            <label htmlFor="gy-n">{t("Plazas", "Places")}: {c.plazas}</label>
            <input id="gy-n" type="range" min={MIN_PLAZAS} max="100" step="5" value={plazas} onChange={(e) => setPlazas(+e.target.value)} />
            {en ? <p>You pay <b>{`€${c.paga}`}</b> a month, plus VAT.<br />If you charge €9.99, you keep about <b>{`€${c.queda}`}</b> a month, after VAT.</p>
              : <p>Pagas <b>{c.paga} €</b> al mes, más IVA.<br />Si lo cobras a 9,99 €, te quedan unos <b>{c.queda} €</b> al mes, ya sin IVA.</p>}
            <p className="nota">{t("Cálculo con todas las plazas ocupadas y un IVA del 21 %.", "Worked out with every place filled and VAT at 21%.")}</p>
          </div></div></details>}
        <details><summary>{t("Lo que no incluye", "What it doesn’t include")}</summary><div><ul>
          <li>{t("Consultas ni seguimiento personal", "Consultations or personal follow-up")}</li>
          <li>{t("Dietas para enfermedades: eso va en consulta", "Diets for medical conditions: that needs a consultation")}</li>
          <li>{t("Menores de edad", "Under-18s")}</li>
        </ul></div></details>

        <footer><b>Alejandro Serrano</b> · {t("Dietista-nutricionista", "Nutritionist")}<br />
          <a href="mailto:gbh.nutricion@gmail.com">gbh.nutricion@gmail.com</a> · <a href="/legal/">{t("Privacidad", "Privacy")}</a></footer>
      </main>
    </div>
  );
}

const APP_STORE = "https://apps.apple.com/es/app/id6807161350";

// /g/SOC-… · el enlace que el dueño comparte con sus socios. Guarda el código y la cuenta nueva se suma al gimnasio.
export function SocioGimnasio({ codigo, verificar, guardar }) {
  const [en, setLang] = useIdioma();
  const t = (es, ing) => (en ? ing : es);
  const [r, setR] = useState(undefined);   // undefined: mirando · null: sin red
  const pvp = precioEstandar({ created_at: new Date().toISOString() })[en ? "en" : "es"];
  const mirar = async () => {
    setR(undefined);
    const x = codigo ? await verificar(codigo) : { ok: false, motivo: "no_existe" };
    if (x && x.ok) guardar(guardarPendiente(codigo));
    setR(x);
  };
  useEffect(() => { try { document.title = cadena(marca(en)); } catch { /* sin título */ } }, [en]);
  useEffect(() => { mirar(); }, []);
  const ok = !!(r && r.ok);
  return (
    <div className="gy">
      <style>{CSS}</style>
      <header><div className="w">
        <div className="marca"><img src="/icons/icon-96x96.png?v=20260824" alt="" width="48" height="48" /><span>{marca(en)}{en && <small className="lema">{LEMA_EN}</small>}</span><BotonIdioma en={en} setLang={setLang} /></div>
        <h1>{ok ? t(`${r.gimnasio} te invita a comer mejor`, `${r.gimnasio} invites you to eat better`) : t("Tu programación semanal de comidas", "Your weekly meal plan")}</h1>
        <p>{t("Tu plan de comidas de la semana, con tus calorías, en el móvil.", "Your meal plan for the week, with your calories, on your phone.")}</p>
      </div></header>
      <main className="w">
        <div className="caja" role="status">
          {r === undefined && <span>{t("Comprobando el enlace…", "Checking the link…")}</span>}
          {ok && <>
            <button className="btn gr" onClick={() => { window.location.href = "/?alta=1"; }}>{t("Empezar", "Get started")}</button>
            <p className="nota">{t(`Empiezas con 7 días de prueba. Después cuesta ${pvp} al mes, si quieres seguir.`, `You start with a 7-day trial. After that it costs ${pvp} a month, if you want to carry on.`)}</p>
            <p className="nota">{t("¿Prefieres la app del iPhone?", "Prefer the iPhone app?")} <a href={APP_STORE}>{t("Descárgala en la App Store", "Download it from the App Store")}</a> {t("y escribe este código al crear tu cuenta:", "and enter this code when you create your account:")}</p>
            <p className="codigo">{codigo}</p>
          </>}
          {r === null && <><p className="nota mal" style={{ marginTop: 0 }}>{t("No hemos podido comprobar el enlace.", "We couldn’t check the link.")}</p><button className="btn" onClick={mirar}>{t("Reintentar", "Try again")}</button></>}
          {r && !r.ok && <span className="nota mal">{t("Este enlace no es válido. Pide a tu gimnasio que te lo mande otra vez.", "This link isn’t valid. Ask your gym to send it again.")}</span>}
        </div>
        <h2>{t("Pruébala aquí", "Try it here")}</h2>
        <p style={{ marginTop: 0 }}>{t("Así se ve tu día. Toca una comida.", "This is how your day looks. Tap a meal.")}</p>
        <DiaDeEjemplo en={en} />
        <p className="nota" style={{ textAlign: "center" }}>{t("Día de ejemplo. En la app, el plan sale con tus calorías.", "Sample day. In the app, the plan uses your calories.")}</p>
        <h2>{t("Más detalles", "More details")}</h2>
        <details><summary>{t("Qué recibes", "What you get")}</summary><div><ul>
          <li>{t("Programación semanal ajustada a tus calorías", "Weekly meal plan matched to your calories")}</li>
          <li>{t("Seis estilos: normal, vegetariano, vegano, sin gluten, cetogénica y descarga", "Six styles: regular, vegetarian, vegan, gluten-free, keto and weigh-in (pre-competition)")}</li>
          <li>{t("Recetario con ingredientes y pasos", "Recipe book with ingredients and steps")}</li>
        </ul></div></details>
        <details open><summary>{t("Quién ve tus datos", "Who sees your data")}</summary><div>
          <p style={{ marginTop: 0 }}><b>{t("Tu gimnasio:", "Your gym:")}</b> {t("cuántas personas se han apuntado, cuántas están suscritas y el ranking: tu nombre de pila, tu racha y tus puntos de juego. No ve tu peso ni lo que registras.", "how many people have signed up, how many are subscribed, and the ranking: your first name, streak and game points. It can’t see your weight or what you log.")}</p>
          <p style={{ marginBottom: 0 }}><b>{t("Tus compañeros:", "Other members:")}</b> {t("el mismo ranking y, además, cuánto ha cambiado tu peso desde que empezaste. Nunca cuánto pesas.", "the same ranking, plus how much your weight has changed since you started. Never how much you weigh.")}</p></div></details>
        <footer><b>Alejandro Serrano</b> · {t("Dietista-nutricionista", "Nutritionist")}<br />
          <a href="mailto:gbh.nutricion@gmail.com">gbh.nutricion@gmail.com</a> · <a href="/legal/">{t("Privacidad", "Privacy")}</a></footer>
      </main>
    </div>
  );
}
