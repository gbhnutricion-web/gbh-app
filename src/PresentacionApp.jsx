// Página de venta de la app para el socio que escanea el QR (/g y /p): todo lo que hay dentro, hacia abajo y sin
// deslizables; la inscripción va al final, cuando ya lo ha visto (Alejandro, 31-dic-2026).
// Capturas reales de la cuenta de muestra, por idioma, en gbhnutricion.es/cap/.
import React, { useEffect, useRef, useState } from "react";
import { FICHAS } from "./SelectorPrograma.jsx";
import { cap } from "./MuestraGimnasio.jsx";
import { idiomaApp } from "./i18n/capa.js";
import { esAmericano } from "./unidades.js";

// Las hojas del PDF, en el idioma y las unidades de quien mira.
const hojaPdf = () => { const l = idiomaApp(); return esAmericano() ? ({ en: "us", es: "esus" }[l] || l) : l; };

const CSS = `
.gy .pa{margin:0}
.gy .pa section{padding:34px 0;border-top:1px solid #1f4630}
.gy .pa section:first-of-type{border-top:0;padding-top:22px}
.gy .pa h2{font-size:27px;line-height:1.18;margin:0 0 10px;color:#fff;text-wrap:balance}
.gy .pa p{margin:0 0 14px;max-width:56ch}
.gy .pa .duo{display:grid;gap:22px;align-items:center}
.gy .pa .f{width:min(300px,82vw);aspect-ratio:560/1134;margin:0 auto;border-radius:34px;border:7px solid #1d2b23;outline:1px solid #4dc97a55;overflow:hidden;background:#0a2e1a;box-shadow:0 18px 44px #0009}
.gy .pa .f img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.gy .pa .par{display:grid;grid-template-columns:1fr 1fr;gap:18px 14px;margin-top:18px}
.gy .pa .par .f{width:100%;border-width:5px;border-radius:24px}
.gy .pa figure{margin:0}
.gy .pa figcaption{margin-top:10px;font-size:15px;line-height:1.35;color:#cfe9da}
.gy .pa figcaption b{display:block;color:#fff;font-size:17px;margin-bottom:2px}
.gy .pa .pro{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}
.gy .pa .pro div{background:#0a2013;border:2px solid var(--a);border-radius:18px;padding:12px;font-size:14px;line-height:1.35}
.gy .pa .pro img{width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:12px;display:block;margin-bottom:10px}
.gy .pa .pro b{display:block;font-size:17px;line-height:1.2;color:var(--a);overflow-wrap:anywhere}
.gy .pa .hojas{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}
.gy .pa .hojas figure:first-child{grid-column:1/-1}
.gy .pa .hojas img{width:100%;height:auto;display:block;border-radius:10px;background:#fff;box-shadow:0 10px 28px #0008}
.gy .pa .todo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;list-style:none;margin:18px 0 0;padding:0}
.gy .pa .todo li{margin:0;display:flex;gap:10px;align-items:center;background:#12301f;border-radius:14px;padding:11px 12px;font-size:15px;line-height:1.25}
.gy .pa .todo li span:last-child{min-width:0;overflow-wrap:anywhere;hyphens:auto}
.gy .pa .todo i{font-style:normal;font-size:23px;flex:none}
.gy .pa .sube{opacity:0;transform:translateY(22px);transition:opacity .55s ease,transform .55s ease}
.gy .pa .sube.ya{opacity:1;transform:none}
.gy .baja{display:inline-block;margin-top:12px;color:#fff;font-weight:700;text-underline-offset:4px;min-height:44px;line-height:44px}
.gy .fin{scroll-margin-top:12px;padding-top:34px}
.gy .fin h2{font-size:27px;line-height:1.18;color:#fff;margin:0 0 14px}
.gy .fin .caja{margin-top:0}
.gy .vit{display:grid;grid-template-columns:1fr 1fr;gap:18px 14px}
@media(min-width:620px){
.gy .pa .duo{grid-template-columns:1fr 270px;gap:36px}
.gy .pa .duo.inv>:first-child{order:2}
.gy .pa .duo.inv{grid-template-columns:270px 1fr}
.gy .pa .duo .f{width:270px}
.gy .pa .pro,.gy .pa .todo{grid-template-columns:repeat(3,1fr)}
.gy .pa .par.tres{grid-template-columns:repeat(3,1fr)}
.gy .pa .par.cuatro{grid-template-columns:repeat(4,1fr);gap:14px}
.gy .vit .pa .par{grid-template-columns:repeat(3,1fr)}
}
@media(max-width:619px){.gy .pa .par.tres figure:last-child:nth-child(odd){grid-column:1/-1}.gy .pa .par.tres figure:last-child:nth-child(odd) .f{width:min(300px,82vw)}}
@media(prefers-reduced-motion:reduce){.gy .pa .sube{opacity:1;transform:none;transition:none}}
`;

function Sube({ children, className = "" }) {
  const ref = useRef(null);
  const [ya, setYa] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (ya) return;
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setYa(true); o.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [ya]);
  return <div ref={ref} className={`sube ${ya ? "ya" : ""} ${className}`}>{children}</div>;
}
const Movil = ({ en, n, alt }) => <div className="f"><img src={cap(en, n)} width="560" height="1134" loading="lazy" alt={alt} /></div>;
const Fig = ({ en, n, a, b }) => <figure><Movil en={en} n={n} alt={a} /><figcaption><b>{a}</b>{b}</figcaption></figure>;

const TODO = [
  ["📅", "Plan de la semana", "Weekly plan"], ["📄", "Plan en PDF", "Plan as a PDF"], ["🍽️", "Seis programaciones", "Six meal plans"],
  ["📖", "Más de 8.500 recetas", "Over 8,500 recipes"], ["🔄", "Cambio de platos", "Meal swaps"], ["🛒", "Lista de la compra", "Shopping list"],
  ["📷", "Foto del plato", "Photo of your meal"], ["🔎", "Escáner de códigos", "Barcode scanner"], ["👫", "Cocinar para dos", "Cook for two"],
  ["🎯", "Objetivo con plazo", "Goal with a deadline"], ["⚖️", "Peso y tendencia", "Weight and trend"], ["📏", "Medidas y pliegues", "Measurements and skinfolds"],
  ["👟", "Pasos del móvil", "Steps from your phone"], ["💧", "Agua del día", "Daily water"], ["🐑", "Bo y su armario", "Bo and his wardrobe"],
  ["🔥", "Rachas, gemas y cofres", "Streaks, gems and chests"], ["🏆", "Ranking del gimnasio", "Gym ranking"], ["⚔️", "Duelo de Ovejas", "Sheep Duel"],
  ["☕", "Calculadora de cafeína", "Caffeine calculator"], ["💪", "Calculadora de creatina", "Creatine calculator"], ["🏋️", "Marcas de halterofilia", "Weightlifting results"],
];

export function Presentacion({ en }) {
  const t = (es, ing) => (en ? ing : es);
  const l = en ? "en" : "es";
  return (
    <div className="pa" data-presentacion>
      <style>{CSS}</style>
      <section><Sube className="duo">
        <div><h2>{t("Abres el móvil y la cena ya está decidida", "Open your phone and dinner is already decided")}</h2>
          <p>{t("Comer bien casi nunca falla por falta de ganas. Falla por la noche, con hambre y sin saber qué hacer.", "Eating well rarely fails for lack of willpower. It fails at night, when you’re hungry and don’t know what to make.")}</p>
          <p>{t("Aquí ves lo que toca hoy, cuánto y cómo se prepara. No tienes que pensarlo tú.", "Here you see what’s on today, how much and how to make it. You don’t have to work it out.")}</p></div>
        <Movil en={en} n="inicio" alt={t("Pantalla de hoy", "Today screen")} />
      </Sube></section>

      <section>
        <h2>{t("Elige cómo quieres comer", "Choose how you want to eat")}</h2>
        <p>{t("Seis programaciones, cada una con sus propios platos. Si luego quieres otra, la cambias en la app.", "Six meal plans, each with its own dishes. If you want another one later, switch in the app.")}</p>
        <Sube className="pro">{FICHAS.map((f, i) => (
          <div key={f.v} style={{ "--a": f.acento }}><img src={`https://gbhnutricion.es/cap/prog/${i + 1}.webp`} width="400" height="400" loading="lazy" alt="" /><b>{f.nombre[l]}</b>{f.para[l]}</div>))}</Sube>
      </section>

      <section><Sube className="duo inv">
        <div><h2>{t("Tu semana entera, con tus calorías", "Your whole week, matched to your calories")}</h2>
          <p>{t("La app calcula lo que necesitas y ajusta las cantidades de cada plato a ti.", "The app works out what you need and sizes every meal for you.")}</p>
          <p>{t("¿Un plato no te apetece? Lo cambias por otro que encaja igual. ¿Cocinas para dos? Los mismos platos, cada uno con su ración, y una sola compra.", "Don’t fancy a meal? Swap it for another that fits just as well. Cooking for two? The same meals, a portion each, and one shopping list.")}</p></div>
        <Movil en={en} n="platos" alt={t("Plan de la semana", "Weekly plan")} />
      </Sube></section>

      <section>
        <h2>{t("Y tu plan en PDF, para la nevera", "And your plan as a PDF, for the fridge")}</h2>
        <p>{t("La semana de un vistazo, las recetas y la compra, en tu idioma y en tus unidades. Lo guardas, lo imprimes o lo mandas a casa.", "The week at a glance, the recipes and the shopping list, in your language and your units. Save it, print it or send it home.")}</p>
        <Sube className="hojas">{[["Tu semana de un vistazo", "Your week at a glance"], ["Las recetas", "The recipes"], ["La compra", "The shopping"]].map((r, i) => (
          <figure key={r[1]}><img src={`https://gbhnutricion.es/cap/pdf/${hojaPdf()}/${i + 1}.webp`} loading="lazy" alt="" /><figcaption>{t(...r)}</figcaption></figure>))}</Sube>
      </section>

      <section>
        <h2>{t("Recetas que se hacen de verdad", "Recipes you’ll actually cook")}</h2>
        <p>{t("Gramos exactos y pasos cortos. Y cuando quieras algo distinto, un recetario con más de 8.500 platos.", "Exact amounts and short steps. And when you want something different, a recipe book with over 8,500 dishes.")}</p>
        <Sube className="par">
          <Fig en={en} n="receta" a={t("Paso a paso", "Step by step")} b={t("Ingredientes, cantidades y calorías.", "Ingredients, amounts and calories.")} />
          <Fig en={en} n="recetas" a={t("Recetario", "Recipe book")} b={t("Busca por plato o por lo que tienes.", "Search by dish or by what you have.")} />
        </Sube>
      </section>

      <section><Sube className="duo">
        <div><h2>{t("Vas al súper con la lista hecha", "Go shopping with the list already made")}</h2>
          <p>{t("Sale sola de los platos de tu semana, ordenada por secciones. Compras una vez y tachas.", "It builds itself from your week’s meals, sorted by aisle. Shop once and tick things off.")}</p></div>
        <Movil en={en} n="compra" alt={t("Lista de la compra", "Shopping list")} />
      </Sube></section>

      <section><Sube className="duo inv">
        <div><h2>{t("¿Has comido otra cosa? Se apunta y se sigue", "Ate something else? Log it and carry on")}</h2>
          <p>{t("Haz una foto al plato, escanea el código de barras o escríbelo. La app estima las calorías y tu día sigue cuadrando.", "Take a photo of your meal, scan the barcode or type it in. The app estimates the calories and your day still adds up.")}</p></div>
        <Movil en={en} n="comi" alt={t("Apuntar otra comida", "Log another meal")} />
      </Sube></section>

      <section>
        <h2>{t("Ves si avanzas, no solo lo que pesas", "See your progress, not just your weight")}</h2>
        <p>{t("Pon un objetivo y un plazo. Si tu peso se desvía, la app te propone ajustar las calorías y tú decides.", "Set a goal and a deadline. If your weight drifts, the app suggests adjusting your calories, and you decide.")}</p>
        <Sube className="par tres">
          <Fig en={en} n="objetivo" a={t("Objetivo", "Goal")} b={t("Cuánto y para cuándo.", "How much and by when.")} />
          <Fig en={en} n="peso" a={t("Peso", "Weight")} b={t("La tendencia, sin sustos de un día.", "The trend, without one-day scares.")} />
          <Fig en={en} n="medidas" a={t("Medidas", "Measurements")} b={t("Cintura, cadera, brazo, pierna y pliegues.", "Waist, hips, arm, leg and skinfolds.")} />
        </Sube>
      </section>

      <section>
        <h2>{t("Lo difícil es seguir. Para eso está Bo", "Sticking to it is the hard part. That’s why there’s Bo")}</h2>
        <p>{t("Cumples el día, sube tu racha y ganas gemas para vestir a tu oveja. Y tu gimnasio juega contigo.", "Hit your day, grow your streak and earn gems to dress your sheep. And your gym plays along.")}</p>
        <Sube className="par cuatro">
          <Fig en={en} n="bo" a="Bo" b={t("Tu oveja, con su armario.", "Your sheep, with a wardrobe.")} />
          <Fig en={en} n="retos" a={t("Retos", "Challenges")} b={t("Nuevos cada lunes.", "New every Monday.")} />
          <Fig en={en} n="ranking" a={t("Ranking", "Ranking")} b={t("Con la gente de tu gimnasio.", "With people from your gym.")} />
          <Fig en={en} n="duelo" a={t("Duelo de Ovejas", "Sheep Duel")} b={t("Reta a un compañero.", "Challenge a gym mate.")} />
        </Sube>
      </section>

      <section>
        <h2>{t("Y si entrenas en serio, hay más", "Serious about training? There’s more")}</h2>
        <p>{t("Cuánta cafeína y a qué hora, cómo tomar creatina sin tirar dinero y tus marcas de halterofilia con su evolución.", "How much caffeine and when, how to take creatine without wasting money, and your weightlifting results over time.")}</p>
        <Sube className="par tres">
          <Fig en={en} n="cafeina" a={t("Cafeína", "Caffeine")} b={t("Tu dosis y hasta cuándo dura.", "Your dose and how long it lasts.")} />
          <Fig en={en} n="creatina" a={t("Creatina", "Creatine")} b={t("Según tu peso y lo que comes.", "Based on your weight and diet.")} />
          <Fig en={en} n="haltero" a={t("Halterofilia", "Weightlifting")} b={t("Arrancada, dos tiempos y Sinclair.", "Snatch, clean and jerk, and Sinclair.")} />
        </Sube>
      </section>

      <section>
        <h2>{t("Todo esto va incluido", "All of this is included")}</h2>
        <ul className="todo">{TODO.map(([i, es, ing]) => <li key={ing}><i aria-hidden="true">{i}</i><span>{t(es, ing)}</span></li>)}</ul>
        <p style={{ margin: "18px 0 0" }}>{t("La ha creado Alejandro Serrano, dietista-nutricionista.", "Created by Alejandro Serrano, nutritionist.")}</p>
      </section>
    </div>
  );
}

// Dudas que frenan a cualquiera justo antes de apuntarse.
export function Dudas({ en }) {
  const t = (es, ing) => (en ? ing : es);
  return (<>
    <details><summary>{t("¿Tengo que instalar algo?", "Do I have to install anything?")}</summary><div>{t("No. Funciona en el navegador del móvil. En iPhone también tienes la app en la App Store, con la misma cuenta.", "No. It works in your phone’s browser. On iPhone there’s also an app on the App Store, with the same account.")}</div></details>
    <details><summary>{t("¿Y si hay cosas que no como?", "What if there are foods I don’t eat?")}</summary><div>{t("Lo indicas en tu perfil y eliges la programación que va contigo. Y cualquier plato se puede cambiar.", "Tell us in your profile and pick the plan that suits you. And any meal can be swapped.")}</div></details>
    <details><summary>{t("¿Sirve si tengo una enfermedad?", "Is it suitable if I have a medical condition?")}</summary><div>{t("La app no sustituye a tu médico ni a una consulta de nutrición. Si tienes una enfermedad o estás embarazada, pregunta antes.", "The app doesn’t replace your doctor or a nutrition consultation. If you have a medical condition or are pregnant, ask first.")}</div></details>
  </>);
}

// En la página de los dueños: seis pantallas y la puerta a la página completa que verá su socio.
export function Vitrina({ en, href }) {
  const t = (es, ing) => (en ? ing : es);
  return (
    <div className="vit" style={{ display: "block" }}>
      <div className="pa"><style>{CSS}</style><div className="par tres" style={{ marginTop: 0 }}>
        <Fig en={en} n="platos" a={t("Plan de la semana", "Weekly plan")} b={t("Con sus calorías.", "Matched to their calories.")} />
        <Fig en={en} n="receta" a={t("Recetas", "Recipes")} b={t("Más de 8.500, paso a paso.", "Over 8,500, step by step.")} />
        <Fig en={en} n="compra" a={t("Compra", "Shopping")} b={t("La lista sale sola.", "The list builds itself.")} />
        <Fig en={en} n="peso" a={t("Progreso", "Progress")} b={t("Peso, medidas y objetivo.", "Weight, measurements and goal.")} />
        <Fig en={en} n="ranking" a={t("Ranking", "Ranking")} b={t("El de tu gimnasio.", "Your gym’s own.")} />
        <Fig en={en} n="duelo" a={t("Duelo de Ovejas", "Sheep Duel")} b={t("Socios contra socios.", "Members against members.")} />
      </div></div>
      <a className="btn" style={{ marginTop: 20, display: "block", textAlign: "center", textDecoration: "none", boxSizing: "border-box" }} href={href} target="_blank" rel="noopener">{t("Ver todo lo que recibe tu socio", "See everything your member gets")}</a>
    </div>
  );
}
