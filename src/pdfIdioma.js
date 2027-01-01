// El PDF del plan semanal en el idioma y las unidades de quien lo abre.
// La app ya tiene todo traducido y convertido (recetas, compra, pesos): aquí se
// compone y el servidor (gbh_pdf_idioma.py) solo lo maqueta. El español en
// métrico sigue usando el PDF que sale del generador.
import { artEn, compraEn, diaEn, esperarIngles, ingEn, insEn, nomEn, racionEn, tipoEn, tomaEn } from "./recetasEn";
import { aqui, cadena, diaCorto, idiomaApp, regional } from "./i18n/capa";
import { enCocina, esAmericano, uPeso, verPeso } from "./unidades";
import { previstoToma } from "./kcalDia";
import { textosCajaRacion } from "./raciones";

const TOMAS = ["Desayuno", "Almuerzo", "Comida", "Merienda", "Cena"];
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const CAT = { "Frutas y verduras": "frutas", "Despensa": "despensa", "Legumbres y cereales": "legumbres", "Pescadería": "pescado", "Huevos y lácteos": "lacteos", "Carnicería": "carne" };
const CAT_EN = { "Frutas y verduras": "Fruit & vegetables", "Despensa": "Pantry", "Legumbres y cereales": "Pulses & grains", "Pescadería": "Fish", "Huevos y lácteos": "Eggs & dairy", "Carnicería": "Meat" };
const num = (x) => { const v = parseFloat(String(x ?? "").replace(",", ".")); return Number.isFinite(v) ? v : 0; };

/** ¿Hace falta componer uno propio o vale el del generador (español, métrico)? */
export const pdfPropio = (plan) => idiomaApp() !== "es" || esAmericano() || !plan?.pdf_url;

function componer({ planJ, plan, perfil, lang, pesos, compra, fmtCant, gasto }) {
  const en = lang === "en";
  const r = (ingles, espanol) => aqui(cadena(en ? ingles : espanol));
  const txt = (s) => (en ? s : cadena(s));   // español → mexicano; las recetas ya llegan traducidas en los demás
  // Coma decimal en los idiomas que la usan ("2.8 g" → "2,8 g"); en inglés y en México, punto.
  const coma = (s) => (/^(en|mx)$/.test(idiomaApp()) ? aqui(s) : String(s).replace(/(^|[^\w.,:/])(\d+)\.(\d{1,2})(?![\d/]|\.\d)/g, "$1$2,$3"));
  const nombre = (n) => aqui(txt(nomEn(n)));
  const recetas = [], vistas = new Set();

  const platosDe = (m) => (m.compuesta && Array.isArray(m.platos) && m.platos.length
    ? m.platos.map((p, i) => ({ p, et: (m.etiquetas || [])[i] || "" })) : [{ p: m, et: "" }]);
  const etiqueta = (et) => (en ? cadena({ "1º": "1st", "2º": "2nd", Plato: "main", "Guarnición": "side", Postre: "dessert" }[et] || et) : et);

  const anotar = (toma, p, m) => {
    const clave = p.Nombre_Receta + "|" + p.Ingredientes;
    if (!p.Nombre_Receta || vistas.has(clave)) return;
    vistas.add(clave);
    const directo = p.Tipo === "Directo";
    const pasos = directo ? [r("Ready to eat, nothing to prepare.", "Opción lista para servir, sin preparación.")]
      : coma(enCocina(txt(insEn(p.Nombre_Receta, p.Instrucciones || "")))).replace(/([.!?])[ \t]+(?=\p{Lu})/gu, "$1\n").split(/\n+/)
        .map((s) => s.replace(/^\s*\d{1,2}[.)]\s*/, "").trim()).filter(Boolean);
    const caja = textosCajaRacion({ raciones: p.raciones ?? m.raciones, factor: p.racion_factor ?? m.racion_factor, racionTexto: p.racion_texto ?? m.racion_texto ?? "", lang });
    recetas.push({
      nombre: nombre(p.Nombre_Receta), receta: p.Nombre_Receta, tipo: p.Tipo || "",
      sub: `${tomaEn(toma)} · ${directo ? r("Quick option", "Opción rápida") : tipoEn(p.Tipo || "")}`,
      macros: [num(p.Calorias_Totales), num(p.Proteinas_g), num(p.Hidratos_g), num(p.Grasas_g)].map((v) => Math.round(v)),
      ingredientes: String(p.Ingredientes || "").split(/[,;](?![^(]*\))(?!\d)/).map((s) => s.trim()).filter(Boolean).map((x) => coma(enCocina(txt(ingEn(x))))),
      pasos,
      ...(caja && !directo ? { rinde: cadena(caja.titulo) + ". " + cadena(caja.detalle) } : {}),
    });
  };

  const tomas = [], esquema = [];
  for (const toma of TOMAS) {
    const dias = planJ?.[toma];
    if (!dias) continue;
    const celdas = [];
    let suma = 0, n = 0;
    for (let d = 1; d <= 7; d++) {
      const m = dias[String(d)];
      if (!m?.Nombre_Receta) { celdas.push({ racion: "", platos: [] }); continue; }
      const kc = previstoToma(planJ, toma, d)?.kcal || 0;
      if (kc > 0) { suma += kc; n++; }
      celdas.push({
        racion: m.racion_texto && !m.compuesta ? txt(racionEn(m.racion_texto)) : "",
        platos: platosDe(m).map(({ p, et }) => ({ nombre: nombre(p.Nombre_Receta), receta: p.Nombre_Receta, tipo: p.Tipo || "", ...(et ? { etiqueta: etiqueta(et) } : {}) })),
      });
      platosDe(m).forEach(({ p }) => anotar(toma, p, m));
    }
    tomas.push({ es: toma, toma: tomaEn(toma), celdas });
    if (n) esquema.push({ es: toma, toma: tomaEn(toma), kcal: Math.round(suma / n) });
  }

  const porCat = new Map();
  for (const it of compra || []) {
    if (!porCat.has(it.cat)) porCat.set(it.cat, []);
    porCat.get(it.cat).push([coma(txt(artEn(it.nombre))), coma(enCocina(txt(compraEn(fmtCant(it)))))]);
  }

  const us = esAmericano(), enU = (kg) => Math.round(num(verPeso(kg)) * 10) / 10;
  const conU = (kg) => `${enU(kg).toLocaleString(regional(en ? "en-GB" : "es-ES"))} ${uPeso()}`;
  const meta = num(perfil?.goal_weight), pts = (pesos || []).filter((x) => num(x.weight_kg) > 0).slice(-60);
  const peso = { titulo: r("Your Weight Progress", "Tu Progreso de Peso"), lineas: [], puntos: [] };
  if (!pts.length) peso.lineas.push(r("No weigh-ins yet", "Sin registros de peso"));
  else {
    const hoy = num(pts[pts.length - 1].weight_kg);
    peso.lineas.push(`${r("Now", "Ahora")}: ${conU(hoy)}`);
    if (meta > 0) {
      peso.lineas.push(`${r("Goal", "Objetivo")}: ${conU(meta)}`);
      // quien ya ha pasado su objetivo no lee «te quedan»: arriba están su peso y su meta
      const pasado = (hoy - meta) * (num((pesos || []).find((x) => num(x.weight_kg) > 0).weight_kg) - meta) < 0;
      if (pasado) peso.lineas.push("🎯 " + r("Goal reached!", "¡Objetivo alcanzado!"));
      else if (Math.abs(hoy - meta) >= 0.1) peso.lineas.push(`${r("Still to go", "Te quedan")}: ${conU(Math.abs(hoy - meta))}`);
      peso.meta = enU(meta);
    }
    peso.puntos = pts.map((x) => [diaCorto(x.log_date) || new Date(x.log_date + "T12:00:00").toLocaleDateString(regional(en ? "en-GB" : "es-ES"), { day: "numeric", month: "short" }), enU(num(x.weight_kg))]);
  }

  const semana = parseInt(plan?.semana) || 0;
  return {
    lang: idiomaApp(), us, semana,
    subtitulo: [perfil?.name || perfil?.nombre || "", `${r("Week", "Semana")} ${semana}`].filter(Boolean).join(" · "),
    t: {
      titulo: r("Your Weekly Plan", "Tu Plan Semanal"), toma: r("Meal", "Toma"), pct: r("% of the day", "% del día"),
      objetivo: r("Average calories", "Calorías medias"), total: r("Total", "Total"),
      esquema: r("Your Calories by Meal", "Tu Esquema de Calorías por Toma"),
      esquema_intro: r("How the calories of your day are split across your meals.", "Así se reparten las calorías de tu día entre tus tomas."),
      semana: r("Your Week at a Glance", "Tu Semana de un Vistazo"),
      semana_intro: r("All your meals of the week in one table. Print it and put it on the fridge.", "Todas tus tomas de la semana en una tabla. Imprímela y ponla en la nevera."),
      densidad: r("kcal per gram of food", "kcal por gramo de plato"),
      d_baja: r("low (under 1.0)", "baja (menos de 1,0)"), d_media: r("medium (from 1.0 to 1.6)", "media (de 1,0 a 1,6)"), d_alta: r("high (over 1.6)", "alta (más de 1,6)"),
      d_nota: r("The lower it is, the more food you eat for the same calories.", "Cuanto más baja, más cantidad de comida para las mismas calorías."),
      recetas: r("Recipes of the Week", "Recetas de la Semana"), kcal: "kcal", prot: r("protein", "proteínas"), hidr: r("carbs", "carbohidratos"), gras: r("fat", "grasas"), kcalg: "kcal/g",
      s_baja: r("low", "baja"), s_media: r("medium", "media"), s_alta: r("high", "alta"),
      ingredientes: r("Ingredients", "Ingredientes"), preparacion: r("Method", "Preparación"),
      compra: r("Shopping List", "Lista de la Compra"), compra_intro: r("Everything you need for the week, by supermarket section.", "Todo lo que necesitas para la semana, por secciones del supermercado."),
      cantidad: r("Amount to buy", "Cantidad a comprar"), ...(gasto ? { gasto } : {}),
    },
    dias: DIAS.map((d, i) => txt(diaEn(i, d, true)).slice(0, en ? 14 : 3)),
    esquema, peso, tomas, recetas,
    compra: [...porCat].map(([c, items]) => ({ cat: CAT[c] || "otros", titulo: r(CAT_EN[c] || "Other", c || "Otros"), items })),
  };
}

/** El contenido del PDF. Las traducciones llegan por red: se pide, se espera y se vuelve a componer. */
export async function contenidoPdf(datos) {
  let d = componer(datos);
  if (datos.lang !== "en") return d;
  for (let i = 0; i < 3; i++) {
    await esperarIngles(6000);
    const otra = componer(datos), igual = JSON.stringify(otra) === JSON.stringify(d);
    d = otra;
    if (igual && i) break;
  }
  return d;
}

/** Lo maqueta el servidor y devuelve su dirección. */
export async function pedirPdf(servidor, sesion, contenido) {
  const res = await fetch(`${servidor}/plan/pdf`, {
    method: "POST", headers: { "Content-Type": "application/json", ...(sesion?.token ? { "X-GBH-Sesion": sesion.token } : {}) }, body: JSON.stringify(contenido),
  });
  const j = await res.json().catch(() => null);
  if (!res.ok || !j?.url) throw new Error(`pdf ${res.status}`);
  return j.url;
}
