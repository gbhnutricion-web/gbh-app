// Resumen de la semana pasada, sobre TODO lo que tocaba comer y no sobre lo apuntado.
// Antes: seguidas / apuntadas. Quien apuntaba 10 comidas de 28 y las 10 bien veía «100 %».
export const TOMAS = ["Desayuno", "Almuerzo", "Comida", "Merienda", "Cena"];
const claveLocal = (f) => { const d = new Date(f); return isNaN(d) ? "" : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

// Tomas del plan que regía ese día: el último publicado hasta esa fecha (inclusive).
// planes: [{fecha_gen, tomas:{Comida:{"1":true…}}}]. Sin plan todavía → null.
export function tomasDelDia(planes, fecha, dia) {
  let mejor = null, ts = -Infinity;
  for (const p of planes || []) {
    const t = Date.parse(p?.fecha_gen);
    if (isNaN(t) || claveLocal(p.fecha_gen) > fecha || t <= ts) continue;
    ts = t; mejor = p;
  }
  return mejor ? TOMAS.filter((tm) => mejor.tomas?.[tm]?.[String(dia)]) : null;
}

// Qué tomas tocaban cada día, para el calendario: {fecha:[tomas]}. Una comida que tocaba y no se
// apuntó cuenta como NO hecha. No cuentan los días anteriores a su primer registro (`desde`) ni
// lo que queda de hoy o del futuro (`hasta` = ayer): ahí solo entra lo apuntado.
export function tomasPrevistas({ registros, planes, fechas, desde, hasta }) {
  const habituales = TOMAS.filter((t) => fechas.some((k) => registros?.[k]?.[t]));
  return Object.fromEntries(fechas.map((k) => {
    const hechas = TOMAS.filter((t) => registros?.[k]?.[t]);
    if (!desde || k < desde || k > hasta) return [k, hechas];
    const dia = (new Date(`${k}T12:00:00`).getDay() + 6) % 7 + 1;
    const toca = tomasDelDia(planes, k, dia) || habituales;
    return [k, TOMAS.filter((t) => toca.includes(t) || hechas.includes(t))];
  }));
}

export function resumenSemana({ registros, planes, fechas }) {
  const apuntadasEn = (k) => TOMAS.filter((t) => registros?.[k]?.[t]);
  // Sin plan ningún día (cuenta gratuita): las tomas que usó en la semana son las suyas de cada día.
  const habituales = TOMAS.filter((t) => fechas.some((k) => registros?.[k]?.[t]));
  const conPlan = fechas.some((k, i) => tomasDelDia(planes, k, i + 1)?.length);
  const porToma = Object.fromEntries(TOMAS.map((t) => [t, { seguida: 0, total: 0 }]));
  let seguidas = 0, apuntadas = 0, previstas = 0;
  const dias = fechas.map((k, i) => {
    const delPlan = conPlan ? (tomasDelDia(planes, k, i + 1) || []) : habituales;
    const hechas = apuntadasEn(k);
    // Una toma apuntada fuera del plan (p. ej. plan rehecho a mitad de semana) también cuenta.
    const toca = TOMAS.filter((t) => delPlan.includes(t) || hechas.includes(t));
    let s = 0;
    toca.forEach((t) => { porToma[t].total++; if (registros?.[k]?.[t] === "seguida") { s++; porToma[t].seguida++; } });
    seguidas += s; apuntadas += hechas.length; previstas += toca.length;
    return { seguidas: s, apuntadas: hechas.length, previstas: toca.length };
  });
  if (!apuntadas) return null;                         // ni resumen vacío ni reproche
  const pct = (a, b) => (!b ? 0 : a >= b ? 100 : Math.min(99, Math.round((a / b) * 100)));   // 100 % es TODO
  const tomas = TOMAS.map((t) => ({ toma: t, total: porToma[t].total, p: pct(porToma[t].seguida, porToma[t].total) })).filter((x) => x.total >= 3);
  let mejor = null, margen = null;
  if (tomas.length) { const m = tomas.reduce((a, b) => (b.p > a.p ? b : a)); if (m.p > 0) mejor = m; }
  if (mejor && tomas.length > 1) { const v = tomas.filter((x) => x !== mejor).reduce((a, b) => (b.p < a.p ? b : a)); if (v.p < mejor.p) margen = v; }
  return { cumpl: pct(seguidas, previstas), seguidas, apuntadas, previstas, dias, mejor, margen };
}

// Reacciones de Bo. Constatan y animan, nunca riñen; varias por tramo y rotan con la semana.
// {b} = nombre de la oveja · {n} = comidas apuntadas · {t} = comidas del plan.
export const RESPUESTAS = {
  completa: { gesto: "trofeo", es: ["¡Semana redonda! {b} está que no cabe en su lana.", "¡Pleno! Todas las comidas, una por una. {b} te cede el trofeo."],
    en: ["What a week! {b} is bursting with pride.", "Full house! Every single meal. {b} hands you the trophy."] },
  casi: { gesto: "aplaude", es: ["Casi perfecta. {b} te aplaude con las cuatro patas.", "Semanón. Así se construyen los hábitos."],
    en: ["Nearly perfect. {b} is clapping with all four hooves.", "Huge week. This is how habits are built."] },
  buena: { gesto: "baila", es: ["Muy buena semana. {b} lo celebra contigo.", "Gran ritmo. {b} no para de bailar."],
    en: ["Great week. {b} is celebrating with you.", "Great pace. {b} can't stop dancing."] },
  mitad: { gesto: "puno", es: ["Más de la mitad, y cada comida suma. ¡A por esta!", "Buena base. Una comida más al día y se nota."],
    en: ["More than half, and every meal counts. On to this one!", "A good base. One more meal a day makes a difference."] },
  poco: { gesto: "puno", es: ["Ya hay de dónde tirar. {b} propone sumar una comida al día.", "Un paso más esta semana. {b} va contigo."],
    en: ["There's something to build on. {b} suggests one more meal a day.", "One more step this week. {b} is with you."] },
  arranque: { gesto: "abraza", es: ["Semana nueva, cuenta a cero. {b} va contigo.", "Hoy es buen día para empezar por una comida. {b} te acompaña."],
    en: ["New week, fresh start. {b} is with you.", "Today is a good day to start with one meal. {b} is by your side."] },
  // Lo apuntado fue bien, pero falta por apuntar buena parte: se dice eso y no «vas mal».
  apunta: { gesto: "saluda", es: ["Apuntaste {n} de {t} comidas. Las que no se apuntan cuentan como no hechas: ¡que no se te escapen!", "Apuntaste {n} de {t} comidas, y casi todas según el plan. {b} quiere ver las demás."],
    en: ["You logged {n} of {t} meals. The ones you don't log count as not done: don't let them slip away!", "You logged {n} of {t} meals, nearly all on plan. {b} wants to see the others."] },
};
export function claveRespuesta(r) {
  if (r.cumpl >= 100) return "completa";
  if (r.cumpl >= 90) return "casi";
  if (r.apuntadas < r.previstas * 0.7 && r.seguidas >= r.apuntadas * 0.75) return "apunta";
  if (r.cumpl >= 75) return "buena";
  if (r.cumpl >= 50) return "mitad";
  return r.cumpl >= 25 ? "poco" : "arranque";
}
export function respuestaSemana(r, vuelta = 0) {
  const clave = claveRespuesta(r), x = RESPUESTAS[clave], i = Math.abs(vuelta) % x.es.length;
  return { clave, gesto: x.gesto, es: x.es[i], en: x.en[i] };
}
