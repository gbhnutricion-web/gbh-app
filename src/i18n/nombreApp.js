// El nombre de la app por idioma (1-ene-2027, encargo de Alejandro): pestaña del navegador, descripción y app instalada desde
// la web. En las tiendas lo ponen los ficheros nativos (scripts/prep-native.mjs, rama «tiendas») con estos mismos nombres.
// Cada idioma tiene su public/manifest.<idioma>.json; tests/nombreApp.test.mjs comprueba que casan.
export const NOMBRES = {
  es: { nombre: "GBH Nutrición", lema: "Tu compañero de hábitos saludables" },
  en: { nombre: "GBH Nutrition", lema: "Your healthy habits companion" },
  de: { nombre: "GBH Ernährung", lema: "Dein Begleiter für gesunde Gewohnheiten" },
  fr: { nombre: "GBH Nutrition", lema: "Ton compagnon pour de bonnes habitudes" },
  pt: { nombre: "GBH Nutrição", lema: "O teu companheiro de hábitos saudáveis" },
  it: { nombre: "GBH Nutrition", lema: "Il tuo compagno di abitudini sane" },
  sv: { nombre: "GBH Nutrition", lema: "Din följeslagare för sunda vanor" },
  fi: { nombre: "GBH Nutrition", lema: "Terveellisten tapojesi kumppani" },
};
export const fichaNombre = (idioma) => NOMBRES[idioma] || NOMBRES.es;   // «mx» lleva el español
export const rutaManifiesto = (idioma) => (NOMBRES[idioma] && idioma !== "es" ? `/manifest.${idioma}.json` : "/manifest.json");

export const ponerNombre = (idioma) => {
  try {
    const { nombre, lema } = fichaNombre(idioma);
    document.title = nombre;
    const pon = (sel, attr, v) => { const e = document.querySelector(sel); if (e && e.getAttribute(attr) !== v) e.setAttribute(attr, v); };
    pon('meta[name="description"]', "content", lema);
    pon('meta[name="apple-mobile-web-app-title"]', "content", nombre);   // iPhone: el nombre al añadirla a la pantalla de inicio
    pon('link[rel="manifest"]', "href", rutaManifiesto(idioma));          // Android y ordenador
  } catch { /* sin documento */ }
};
