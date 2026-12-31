// Sueco de recetas y lista de la compra: las mismas tablas que recetasEn.js, desde el español.
// Los nombres, ingredientes y preparaciones vienen de la base (recipes_i18n e ingredientes_i18n, lang='sv').
export default {
  LS: "gbh:i18n:sv:v2", p_lang: "sv", comas: true,
  cena: (a, b) => `Middag: ${a} · På jobbet: ${b}`,
  TIPOS: { Carne: "Kött", Pescado: "Fisk", Vegetariana: "Vegetariskt", Vegana: "Veganskt", Postre: "Efterrätt", Ensalada: "Sallad", "Sopa/Crema": "Soppa", Directo: "Utan recept" },
  TOMAS: { Desayuno: "Frukost", Almuerzo: "Förmiddagsmellis", Comida: "Lunch", Merienda: "Eftermiddagsmellis", Cena: "Middag" },
  PARTE: { Plato: "Huvudrätt", "Guarnición": "Tillbehör", Cena: "Middag", "En el turno": "På jobbet" },
  RACION: { "media ración": "halv portion", "2/3 de la receta": "2/3 av receptet", "3/4 de la receta": "3/4 av receptet",
    "ración y cuarto": "1¼ portion", "ración y media": "1½ portion", "casi ración doble": "nästan dubbel portion", "ración doble": "dubbel portion",
    "ración doble y cuarto": "2¼ portioner", "ración doble y media": "2½ portioner", "casi ración triple": "nästan tredubbel portion", "ración triple": "tredubbel portion" },
  deLaReceta: (n) => `×${n} av receptet`,
  PAL: { bandeja: "tråg", bandejas: "tråg", "cuña": "bit", paquete: "paket", paquetes: "paket", pieza: "st", piezas: "st", lata: "burk", latas: "burkar",
    malla: "nät", mallas: "nät", cabeza: "huvud", cabezas: "huvuden", bolsa: "påse", bolsas: "påsar", tarrina: "burk", tarrinas: "burkar",
    trozo: "bit", trozos: "bitar", manojo: "knippe", manojos: "knippen", bote: "burk", botes: "burkar", seco: "torkad", docena: "dussin", docenas: "dussin",
    brick: "förpackning", bricks: "förpackningar", brik: "förpackning", briks: "förpackningar", pack: "flerpack", packs: "flerpack", botella: "flaska", botellas: "flaskor",
    sobre: "påse", sobres: "påsar", vaso: "glas", vasos: "glas", taza: "kopp", tazas: "koppar", tableta: "kaka", tabletas: "kakor", bloque: "block", barra: "baguette",
    ud: "st", uds: "st", cda: "msk", cdas: "msk", cdta: "tsk", cdtas: "tsk", cucharada: "msk", cucharadas: "msk", cucharadita: "tsk", cucharaditas: "tsk",
    o: "eller", y: "och", de: "", para: "till", veces: "gånger", vez: "gång" },
  alGusto: "efter smak", manojoOBote: "knippe eller burk torkade örter", ud1: "1 st",
  DIAS: ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"], cortos: 3,
  raiz: (w) => (w.length > 4 ? w.replace(/(arna|orna|erna|ar|or|er|en|et|n|a|e)$/, "") : w),
  // «kyckling» encuentra también «kycklingen» y «lax», «laxen»
  raizNombre: (w) => (w.length > 4 ? w.replace(/(arna|orna|erna|ar|or|er|en|et|a|e)$/, "") : w),
  // Donde la misma palabra inglesa pide otra sueca en la lista de la compra
  ALIMENTOS: {},
};
