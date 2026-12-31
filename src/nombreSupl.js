// El nombre de un suplemento lo escribe en español quien prepara el plan («Creatina», «Omega3 (1 g)») y es
// también la clave con la que se guarda si ya se ha tomado: por dentro no se toca nunca. Aquí solo se elige
// cómo se LEE en cada idioma. Lo que no esté en la tabla (una marca, un medicamento) se deja como está.
// Orden de cada fila: inglés, alemán, francés, italiano, portugués, sueco, finés.
const ORDEN = ["en", "de", "fr", "it", "pt", "sv", "fi"];
const F = (re, ...t) => [new RegExp("(^|[^a-z0-9ñ])(?:" + re + ")(?![a-zñ])", "i"), t];
const TABLA = [
  F("creatina monohidrat(?:o|ada)|monohidrato de creatina", "Creatine monohydrate", "Kreatin-Monohydrat", "Créatine monohydrate", "Creatina monoidrato", "Creatina mono-hidratada", "Kreatinmonohydrat", "Kreatiinimonohydraatti"),
  F("creatina", "Creatine", "Kreatin", "Créatine", "Creatina", "Creatina", "Kreatin", "Kreatiini"),
  F("cafeina", "Caffeine", "Koffein", "Caféine", "Caffeina", "Cafeína", "Koffein", "Kofeiini"),
  F("omega[ -]?3", "Omega-3", "Omega-3", "Oméga-3", "Omega-3", "Ómega-3", "Omega-3", "Omega-3"),
  F("proteina de suero(?: de leche)?|suero de leche", "Whey protein", "Molkenprotein", "Protéine de lactosérum", "Proteine del siero del latte", "Proteína de soro de leite", "Vassleprotein", "Heraproteiini"),
  F("batido de proteinas?", "Protein shake", "Proteinshake", "Shake protéiné", "Frullato proteico", "Batido de proteína", "Proteinshake", "Proteiinijuoma"),
  F("proteinas?", "Protein", "Protein", "Protéine", "Proteine", "Proteína", "Protein", "Proteiini"),
  F("multivitaminic[oa]s?|multivitaminas?", "Multivitamin", "Multivitamin", "Multivitamines", "Multivitaminico", "Multivitamínico", "Multivitamin", "Monivitamiini"),
  F("vitamina ([a-z]\\d{0,2})", "Vitamin #", "Vitamin #", "Vitamine #", "Vitamina #", "Vitamina #", "Vitamin #", "#-vitamiini"),
  F("hierro", "Iron", "Eisen", "Fer", "Ferro", "Ferro", "Järn", "Rauta"),
  F("magnesio", "Magnesium", "Magnesium", "Magnésium", "Magnesio", "Magnésio", "Magnesium", "Magnesium"),
  F("calcio", "Calcium", "Kalzium", "Calcium", "Calcio", "Cálcio", "Kalcium", "Kalsium"),
  F("zinc", "Zinc", "Zink", "Zinc", "Zinco", "Zinco", "Zink", "Sinkki"),
  F("potasio", "Potassium", "Kalium", "Potassium", "Potassio", "Potássio", "Kalium", "Kalium"),
  F("yodo", "Iodine", "Jod", "Iode", "Iodio", "Iodo", "Jod", "Jodi"),
  F("colageno", "Collagen", "Kollagen", "Collagène", "Collagene", "Colagénio", "Kollagen", "Kollageeni"),
  F("melatonina", "Melatonin", "Melatonin", "Mélatonine", "Melatonina", "Melatonina", "Melatonin", "Melatoniini"),
  F("probioticos?", "Probiotic", "Probiotikum", "Probiotique", "Probiotico", "Probiótico", "Probiotika", "Probiootti"),
  F("acido folico", "Folic acid", "Folsäure", "Acide folique", "Acido folico", "Ácido fólico", "Folsyra", "Foolihappo"),
  F("beta[ -]?alanina", "Beta-alanine", "Beta-Alanin", "Bêta-alanine", "Beta-alanina", "Beta-alanina", "Beta-alanin", "Beeta-alaniini"),
  F("electrolitos", "Electrolytes", "Elektrolyte", "Électrolytes", "Elettroliti", "Eletrólitos", "Elektrolyter", "Elektrolyytit"),
  F("bicarbonato(?: sodico| de sodio)?", "Sodium bicarbonate", "Natriumbicarbonat", "Bicarbonate de sodium", "Bicarbonato di sodio", "Bicarbonato de sódio", "Natriumbikarbonat", "Natriumbikarbonaatti"),
];
// Sin tildes y con la misma longitud, para que las posiciones casen con el texto original.
const llano = (s) => s.replace(/[áéíóúüÁÉÍÓÚÜ]/g, (c) => "aeiouuAEIOUU"["áéíóúüÁÉÍÓÚÜ".indexOf(c)]);

/** «Creatina (5G)» → «Creatine (5G)» en inglés, «Kreatin (5G)» en alemán… En español, igual que está escrito. */
export function nombreSupl(nombre, idioma) {
  const s = String(nombre ?? ""), i = ORDEN.indexOf(idioma);
  if (i < 0 || !s) return s;
  for (const [re, t] of TABLA) {
    const m = re.exec(llano(s));
    if (!m) continue;
    const ini = m.index + m[1].length, fin = m.index + m[0].length;
    return s.slice(0, ini) + t[i].replace("#", (m[2] || "").toUpperCase()) + s.slice(fin);
  }
  return s;
}

/** «15:00» → «3:00 PM». Lo que no sea una hora se devuelve igual. */
export function hora12(h) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(h ?? "").trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return h;
  return ((+m[1] % 12) || 12) + ":" + m[2] + (+m[1] < 12 ? " AM" : " PM");
}
