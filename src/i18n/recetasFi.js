// Finés de recetas y lista de la compra: las mismas tablas que recetasEn.js, desde el español.
// Los nombres, ingredientes y preparaciones vienen de la base (recipes_i18n e ingredientes_i18n, lang='fi').
export default {
  LS: "gbh:i18n:fi:v1", p_lang: "fi", comas: true,
  cena: (a, b) => `Päivällinen: ${a} · Työvuorossa: ${b}`,
  TIPOS: { Carne: "Liha", Pescado: "Kala", Vegetariana: "Kasvis", Vegana: "Vegaani", Postre: "Jälkiruoka", Ensalada: "Salaatti", "Sopa/Crema": "Keitto", Directo: "Ilman reseptiä" },
  TOMAS: { Desayuno: "Aamiainen", Almuerzo: "Aamupäivän välipala", Comida: "Lounas", Merienda: "Iltapäivän välipala", Cena: "Päivällinen" },
  PARTE: { Plato: "Pääruoka", "Guarnición": "Lisuke", Cena: "Päivällinen", "En el turno": "Työvuorossa" },
  RACION: { "media ración": "puolikas annos", "2/3 de la receta": "2/3 reseptistä", "3/4 de la receta": "3/4 reseptistä",
    "ración y cuarto": "1¼ annosta", "ración y media": "1½ annosta", "casi ración doble": "lähes kaksinkertainen annos", "ración doble": "kaksinkertainen annos",
    "ración doble y cuarto": "2¼ annosta", "ración doble y media": "2½ annosta", "casi ración triple": "lähes kolminkertainen annos", "ración triple": "kolminkertainen annos" },
  deLaReceta: (n) => `×${n} reseptistä`,
  // Tras un número el finés pide el partitivo: «2 pakettia»
  PAL: { bandeja: "rasia", bandejas: "rasiaa", "cuña": "pala", paquete: "paketti", paquetes: "pakettia", pieza: "kpl", piezas: "kpl", lata: "säilyketölkki", latas: "säilyketölkkiä",
    malla: "verkkopussi", mallas: "verkkopussia", cabeza: "kerä", cabezas: "kerää", bolsa: "pussi", bolsas: "pussia", tarrina: "rasia", tarrinas: "rasiaa",
    trozo: "pala", trozos: "palaa", manojo: "nippu", manojos: "nippua", bote: "purkki", botes: "purkkia", seco: "kuivattu", docena: "tusina", docenas: "tusinaa",
    brick: "tölkki", bricks: "tölkkiä", brik: "tölkki", briks: "tölkkiä", pack: "monipakkaus", packs: "monipakkausta", botella: "pullo", botellas: "pulloa",
    sobre: "pussi", sobres: "pussia", vaso: "lasi", vasos: "lasia", taza: "kuppi", tazas: "kuppia", tableta: "levy", tabletas: "levyä", bloque: "pala", barra: "patonki",
    ud: "kpl", uds: "kpl", cda: "rkl", cdas: "rkl", cdta: "tl", cdtas: "tl", cucharada: "rkl", cucharadas: "rkl", cucharadita: "tl", cucharaditas: "tl",
    o: "tai", y: "ja", de: "", para: "varten", veces: "kertaa", vez: "kerta" },
  alGusto: "maun mukaan", manojoOBote: "nippu tai purkki kuivattuja yrttejä", ud1: "1 kpl",
  DIAS: ["Maanantai", "Tiistai", "Keskiviikko", "Torstai", "Perjantai", "Lauantai", "Sunnuntai"], cortos: ["ma", "ti", "ke", "to", "pe", "la", "su"],
  raiz: (w) => (w.length > 4 ? w.replace(/(eja|öjä|oja|ia|iä|ta|tä|en|et|t|a|ä|n)$/, "") : w),
  // «kana» encuentra también «kanaa» y «kanan»
  raizNombre: (w) => (w.length > 4 ? w.replace(/(eja|öjä|oja|ia|iä|ta|tä|en|et|t|a|ä|n)$/, "") : w),
  // Donde la misma palabra inglesa pide otra finesa en la lista de la compra
  ALIMENTOS: {},
};
