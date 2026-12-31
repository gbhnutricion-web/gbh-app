// Portugués (de Portugal) de recetas y lista de la compra: las mismas tablas que recetasEn.js, desde el español.
// Los nombres, ingredientes y preparaciones vienen de la base (recipes_i18n e ingredientes_i18n, lang='pt').
export default {
  LS: "gbh:i18n:pt:v2", p_lang: "pt", comas: true,
  cena: (a, b) => `Jantar: ${a} · No trabalho: ${b}`,
  TIPOS: { Carne: "Carne", Pescado: "Peixe", Vegetariana: "Vegetariana", Vegana: "Vegana", Postre: "Sobremesa", Ensalada: "Salada", "Sopa/Crema": "Sopa", Directo: "Sem receita" },
  TOMAS: { Desayuno: "Pequeno-almoço", Almuerzo: "Lanche da manhã", Comida: "Almoço", Merienda: "Lanche da tarde", Cena: "Jantar" },
  PARTE: { Plato: "Prato principal", "Guarnición": "Acompanhamento", Cena: "Jantar", "En el turno": "No trabalho" },
  RACION: { "media ración": "meia dose", "2/3 de la receta": "2/3 da receita", "3/4 de la receta": "3/4 da receita",
    "ración y cuarto": "1¼ doses", "ración y media": "1½ doses", "casi ración doble": "quase dose dupla", "ración doble": "dose dupla",
    "ración doble y cuarto": "2¼ doses", "ración doble y media": "2½ doses", "casi ración triple": "quase dose tripla", "ración triple": "dose tripla" },
  deLaReceta: (n) => `×${n} da receita`,
  PAL: { bandeja: "embalagem", bandejas: "embalagens", "cuña": "fatia", paquete: "pacote", paquetes: "pacotes", pieza: "unidade", piezas: "unidades", lata: "lata", latas: "latas",
    malla: "saco", mallas: "sacos", cabeza: "cabeça", cabezas: "cabeças", bolsa: "saco", bolsas: "sacos", tarrina: "embalagem", tarrinas: "embalagens",
    trozo: "pedaço", trozos: "pedaços", manojo: "molho", manojos: "molhos", bote: "frasco", botes: "frascos", seco: "seco", docena: "dúzia", docenas: "dúzias",
    brick: "pacote", bricks: "pacotes", brik: "pacote", briks: "pacotes", pack: "pack", packs: "packs", botella: "garrafa", botellas: "garrafas",
    sobre: "saqueta", sobres: "saquetas", vaso: "copo", vasos: "copos", taza: "chávena", tazas: "chávenas", tableta: "tablete", tabletas: "tabletes", bloque: "bloco", barra: "baguete",
    ud: "un.", uds: "un.", cda: "c. sopa", cdas: "c. sopa", cdta: "c. chá", cdtas: "c. chá", cucharada: "c. sopa", cucharadas: "c. sopa", cucharadita: "c. chá", cucharaditas: "c. chá",
    o: "ou", y: "e", de: "de", para: "para", veces: "vezes", vez: "vez" },
  alGusto: "a gosto", manojoOBote: "molho ou frasco de ervas secas", ud1: "1 un.",
  DIAS: ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"], cortos: ["Seg.", "Ter.", "Qua.", "Qui.", "Sex.", "Sáb.", "Dom."], // «Sex» a secas es la clave inglesa de «Sexo»
  raiz: (w) => (w.length > 3 ? w.replace(/s$/, "") : w),
  // Se escribe «feijao» y «pure»; en la base está «feijão» y «puré» (en ilike, _ vale por cualquier letra)
  raizNombre: (w) => { const r = w.length > 3 ? w.replace(/s$/, "") : w; return r.length > 3 ? r.replace(/ao|ã[o]?/g, "_o").replace(/[eéêaáâàoóôõ](?=[^eéêaáâàoóôõ]*$)|c(?=[ao_])/g, "_") : r; },
  // Donde la misma palabra inglesa pide otra portuguesa en la lista de la compra
  ALIMENTOS: {},
};
