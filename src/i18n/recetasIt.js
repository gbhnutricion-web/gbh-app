// Italiano de recetas y lista de la compra: las mismas tablas que recetasEn.js, desde el español.
// Los nombres, ingredientes y preparaciones vienen de la base (recipes_i18n e ingredientes_i18n, lang='it').
export default {
  LS: "gbh:i18n:it:v1", p_lang: "it", comas: true,
  cena: (a, b) => `Cena: ${a} · Al lavoro: ${b}`,
  TIPOS: { Carne: "Carne", Pescado: "Pesce", Vegetariana: "Vegetariana", Vegana: "Vegana", Postre: "Dolce", Ensalada: "Insalata", "Sopa/Crema": "Zuppa", Directo: "Senza ricetta" },
  TOMAS: { Desayuno: "Colazione", Almuerzo: "Spuntino del mattino", Comida: "Pranzo", Merienda: "Merenda", Cena: "Cena" },
  PARTE: { Plato: "Piatto principale", "Guarnición": "Contorno", Cena: "Cena", "En el turno": "Al lavoro" },
  RACION: { "media ración": "mezza porzione", "2/3 de la receta": "2/3 della ricetta", "3/4 de la receta": "3/4 della ricetta",
    "ración y cuarto": "1¼ porzioni", "ración y media": "1½ porzioni", "casi ración doble": "quasi porzione doppia", "ración doble": "porzione doppia",
    "ración doble y cuarto": "2¼ porzioni", "ración doble y media": "2½ porzioni", "casi ración triple": "quasi porzione tripla", "ración triple": "porzione tripla" },
  deLaReceta: (n) => `×${n} della ricetta`,
  PAL: { bandeja: "vaschetta", bandejas: "vaschette", "cuña": "spicchio", paquete: "pacco", paquetes: "pacchi", pieza: "pezzo", piezas: "pezzi", lata: "scatoletta", latas: "scatolette",
    malla: "retina", mallas: "retine", cabeza: "testa", cabezas: "teste", bolsa: "busta", bolsas: "buste", tarrina: "vasetto", tarrinas: "vasetti",
    trozo: "pezzo", trozos: "pezzi", manojo: "mazzetto", manojos: "mazzetti", bote: "barattolo", botes: "barattoli", seco: "secco", docena: "dozzina", docenas: "dozzine",
    brick: "brik", bricks: "brik", brik: "brik", briks: "brik", pack: "confezione", packs: "confezioni", botella: "bottiglia", botellas: "bottiglie",
    sobre: "bustina", sobres: "bustine", vaso: "bicchiere", vasos: "bicchieri", taza: "tazza", tazas: "tazze", tableta: "tavoletta", tabletas: "tavolette", bloque: "panetto", barra: "filone",
    ud: "pz.", uds: "pz.", cda: "cucch.", cdas: "cucch.", cdta: "cucchiaino", cdtas: "cucchiaini", cucharada: "cucchiaio", cucharadas: "cucchiai", cucharadita: "cucchiaino", cucharaditas: "cucchiaini",
    o: "o", y: "e", de: "di", para: "per", veces: "volte", vez: "volta" },
  alGusto: "q.b.", manojoOBote: "mazzetto o barattolo di erbe secche", ud1: "1 pz.",
  DIAS: ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"], cortos: ["lun", "mar", "mer", "gio", "ven", "sab", "dom"],
  raiz: (w) => (w.length > 3 ? w.replace(/(hi|he|[aeio])$/, "") : w),
  // «pollo» encuentra también «polli» y «funghi», «fungo»
  raizNombre: (w) => (w.length > 3 ? w.replace(/(hi|he|[aeio])$/, "") : w),
  // Donde la misma palabra inglesa pide otra italiana en la lista de la compra
  ALIMENTOS: {},
};
