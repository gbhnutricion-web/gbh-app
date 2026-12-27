// Alemán de recetas y lista de la compra: las mismas tablas que recetasEn.js, desde el español.
// Los nombres, ingredientes y preparaciones vienen de la base (recipes_i18n e ingredientes_i18n, lang='de').
export default {
  LS: "gbh:i18n:de:v1", p_lang: "de", comas: true,
  cena: (a, b) => `Abendessen: ${a} · Bei der Schicht: ${b}`,
  TIPOS: { Carne: "Fleisch", Pescado: "Fisch", Vegetariana: "Vegetarisch", Vegana: "Vegan", Postre: "Dessert", Ensalada: "Salat", "Sopa/Crema": "Suppe", Directo: "Ohne Rezept" },
  TOMAS: { Desayuno: "Frühstück", Almuerzo: "Vormittagssnack", Comida: "Mittagessen", Merienda: "Nachmittagssnack", Cena: "Abendessen" },
  PARTE: { Plato: "Hauptgericht", "Guarnición": "Beilage", Cena: "Abendessen", "En el turno": "Bei der Schicht" },
  RACION: { "media ración": "halbe Portion", "2/3 de la receta": "2/3 des Rezepts", "3/4 de la receta": "3/4 des Rezepts",
    "ración y cuarto": "1¼ Portionen", "ración y media": "1½ Portionen", "casi ración doble": "fast doppelte Portion", "ración doble": "doppelte Portion",
    "ración doble y cuarto": "2¼ Portionen", "ración doble y media": "2½ Portionen", "casi ración triple": "fast dreifache Portion", "ración triple": "dreifache Portion" },
  deLaReceta: (n) => `×${n} des Rezepts`,
  PAL: { bandeja: "Schale", bandejas: "Schalen", "cuña": "Stück", paquete: "Packung", paquetes: "Packungen", pieza: "Stück", piezas: "Stück", lata: "Dose", latas: "Dosen",
    malla: "Netz", mallas: "Netze", cabeza: "Kopf", cabezas: "Köpfe", bolsa: "Beutel", bolsas: "Beutel", tarrina: "Becher", tarrinas: "Becher",
    trozo: "Stück", trozos: "Stück", manojo: "Bund", manojos: "Bund", bote: "Glas", botes: "Gläser", seco: "getrocknet", docena: "Dutzend", docenas: "Dutzend",
    brick: "Karton", bricks: "Kartons", brik: "Karton", briks: "Kartons", pack: "Pack", packs: "Packs", botella: "Flasche", botellas: "Flaschen",
    sobre: "Beutel", sobres: "Beutel", vaso: "Glas", vasos: "Gläser", taza: "Tasse", tazas: "Tassen", tableta: "Tafel", tabletas: "Tafeln", bloque: "Block", barra: "Stange",
    ud: "St.", uds: "St.", cda: "EL", cdas: "EL", cdta: "TL", cdtas: "TL", cucharada: "EL", cucharadas: "EL", cucharadita: "TL", cucharaditas: "TL",
    o: "oder", y: "und", de: "", para: "für", veces: "Mal", vez: "Mal" },
  alGusto: "nach Geschmack", manojoOBote: "Bund oder getrocknet im Glas", ud1: "1 St.",
  DIAS: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"], cortos: 2,
  compuestas: true,   // «Kichererbsenmehl»: se busca también en mitad de palabra
  raiz: (w) => (w.length > 4 ? w.replace(/(en|er|e|n|s)$/, "") : w),
  raizNombre: (w) => (w.length > 4 ? w.replace(/(en|n|e|s)$/, "") : w),
  // Donde la misma palabra inglesa pide otra alemana en la lista de la compra
  ALIMENTOS: { Oats: "Haferflocken", Rabbit: "Kaninchen" },
};
