// Francés de recetas y lista de la compra: las mismas tablas que recetasEn.js, desde el español.
// Los nombres, ingredientes y preparaciones vienen de la base (recipes_i18n e ingredientes_i18n, lang='fr').
export default {
  LS: "gbh:i18n:fr:v2", p_lang: "fr", comas: true,
  cena: (a, b) => `Dîner\u00a0: ${a} · Au travail\u00a0: ${b}`,
  TIPOS: { Carne: "Viande", Pescado: "Poisson", Vegetariana: "Végétarien", Vegana: "Végan", Postre: "Dessert", Ensalada: "Salade", "Sopa/Crema": "Soupe", Directo: "Sans recette" },
  TOMAS: { Desayuno: "Petit-déjeuner", Almuerzo: "Collation du matin", Comida: "Déjeuner", Merienda: "Goûter", Cena: "Dîner" },
  PARTE: { Plato: "Plat principal", "Guarnición": "Accompagnement", Cena: "Dîner", "En el turno": "Au travail" },
  RACION: { "media ración": "demi-portion", "2/3 de la receta": "2/3 de la recette", "3/4 de la receta": "3/4 de la recette",
    "ración y cuarto": "1¼ portion", "ración y media": "1½ portion", "casi ración doble": "presque une double portion", "ración doble": "double portion",
    "ración doble y cuarto": "2¼ portions", "ración doble y media": "2½ portions", "casi ración triple": "presque une triple portion", "ración triple": "triple portion" },
  deLaReceta: (n) => `×${n} de la recette`,
  PAL: { bandeja: "barquette", bandejas: "barquettes", "cuña": "part", paquete: "paquet", paquetes: "paquets", pieza: "pièce", piezas: "pièces", lata: "boîte", latas: "boîtes",
    malla: "filet", mallas: "filets", cabeza: "tête", cabezas: "têtes", bolsa: "sachet", bolsas: "sachets", tarrina: "pot", tarrinas: "pots",
    trozo: "morceau", trozos: "morceaux", manojo: "botte", manojos: "bottes", bote: "bocal", botes: "bocaux", seco: "séché", docena: "douzaine", docenas: "douzaines",
    brick: "brique", bricks: "briques", brik: "brique", briks: "briques", pack: "pack", packs: "packs", botella: "bouteille", botellas: "bouteilles",
    sobre: "sachet", sobres: "sachets", vaso: "verre", vasos: "verres", taza: "tasse", tazas: "tasses", tableta: "tablette", tabletas: "tablettes", bloque: "bloc", barra: "baguette",
    ud: "pièce", uds: "pièces", cda: "c. à s.", cdas: "c. à s.", cdta: "c. à c.", cdtas: "c. à c.", cucharada: "c. à s.", cucharadas: "c. à s.", cucharadita: "c. à c.", cucharaditas: "c. à c.",
    o: "ou", y: "et", de: "de", para: "pour", veces: "fois", vez: "fois" },
  alGusto: "à volonté", manojoOBote: "botte ou bocal d'herbes séchées", ud1: "1 pièce",
  DIAS: ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"], cortos: 3,
  raiz: (w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w),
  // Se escribe «boeuf» y «puree»; en la base está «bœuf» y «purée» (en ilike, _ vale por cualquier letra)
  raizNombre: (w) => { const r = (w.length > 3 ? w.replace(/[sx]$/, "") : w).replace(/oe(?=u)/g, "œ"); return r.length > 4 ? r.replace(/[eéèê]/g, "_") : r; },
  // Donde la misma palabra inglesa pide otra francesa en la lista de la compra
  ALIMENTOS: {},
};
