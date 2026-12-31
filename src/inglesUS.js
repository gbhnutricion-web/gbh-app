/**
 * El inglés de Estados Unidos. La app está escrita en inglés británico; quien usa
 * unidades americanas lee «zucchini», «ground beef» y «paper towels».
 *
 * Una regla por línea: [lo que se busca, lo que se pone]. Van en orden: primero las
 * expresiones de varias palabras y después las palabras sueltas. La mayúscula inicial
 * se respeta. Solo se aplica con la app en inglés y unidades americanas (capa.js).
 */
const REGLAS = [
  // Las dos únicas horas escritas dentro de una frase: allí se cuenta de doce en doce.
  [/\bat 20:00\b/gi, "at 8:00 PM"],
  [/\bbefore 6:00(?! AM)/gi, "before 6:00 AM"],
  // Una cucharada de postre (10 ml) no existe allí: son dos cucharaditas.
  [/\bhalf a dessertspoon(ful)?\b/gi, "1 teaspoon"],
  [/\b(a|one) (level |heaped |generous |small )?dessertspoon(ful)?s?\b/gi, "2 $2teaspoons"],
  // La lata de energética se lee allí en onzas (32 mg/100 mL son 80 mg en 8,4 fl oz)
  [/\b32 mg per 100 mL\b/g, "80 mg per 8.4 fl oz"],
  // Carne picada
  [/\bminced (?=(?:\w+ ){0,3}?(?:meat|beef|veal|chicken|turkey|pork|lamb|rabbit|loin|breast|burger)\b)/gi, "ground "],
  [/\b(beef|veal|chicken|turkey|pork|lamb|meat|soya|soy) mince\b/gi, "ground $1"],
  [/\bthe mince\b/gi, "the ground meat"],
  [/^(\W*)Mince$/g, "$1Ground meat"],
  [/\bmince(?= (?:meat|and|with|in the pan|is|has|until)\b)/gi, "ground meat"],
  // Cilantro: el fresco cambia de nombre; la semilla y el molido, no.
  [/\bcoriander (leaf|leaves)\b/gi, "cilantro"],
  [/\b(ground |dried ground |powdered )coriander\b/gi, "$1cori_ander"],
  [/\bcoriander (seeds?|powder)\b/gi, "cori_ander $1"],
  [/\bcoriander\b/gi, "cilantro"],
  [/cori_ander/gi, "coriander"],
  // Verduras y legumbres
  [/\bcourgette(s?)\b/gi, "zucchini"],
  [/\baubergine(s?)\b/gi, "eggplant$1"],
  [/\b(?:rocket|arugula) leaves\b/gi, "arugula"],
  [/\brocket\b/gi, "arugula"],
  [/\bspring onion(s?)\b/gi, "scallion$1"],
  [/\bbaby broad beans\b/gi, "baby fava beans"],
  [/\bbroad bean(s?)\b/gi, "fava bean$1"],
  [/\bbutter bean(s?)\b/gi, "lima bean$1"],
  [/\bfrench bean(s?)\b/gi, "green bean$1"],
  [/\bsweetcorn\b/gi, "corn"],
  [/\bbeetroots\b/gi, "beets"],
  [/\bbeetroot\b/gi, "beet"],
  [/\bgherkin(s?)\b/gi, "pickle$1"],
  [/\bpak choi\b/gi, "bok choy"],
  [/\bmangetout\b/gi, "snow peas"],
  [/\bcos lettuce\b/gi, "romaine lettuce"],
  [/\bchilli(?:e?s)\b/gi, "chili peppers"],
  [/\bchilli (?=pepper|powder|flakes|sauce|oil|con)/gi, "chili "],
  [/\bchilli\b/gi, "chili"],
  // Pescado y carne
  [/\bking prawn(s?)\b/gi, "jumbo shrimp"],
  [/\bprawns?\b/gi, "shrimp"],
  [/\bblack pudding\b/gi, "blood sausage"],
  [/\bbeef fillet\b/gi, "beef tenderloin"],
  [/\bpork fillet\b/gi, "pork tenderloin"],
  // Harinas, azúcares y levaduras
  [/\bwholemeal\b/gi, "whole wheat"],
  [/\bwholewheat\b/gi, "whole wheat"],
  [/\bwholegrain\b/gi, "whole-grain"],
  [/\bplain flour\b/gi, "all-purpose flour"],
  [/\bstrong flour\b/gi, "bread flour"],
  [/\bself-raising\b/gi, "self-rising"],
  [/\bcornflour\b/gi, "cornstarch"],
  [/\bicing sugar\b/gi, "powdered sugar"],
  [/\bcaster sugar\b/gi, "superfine sugar"],
  [/\bbicarbonate of soda\b/gi, "baking soda"],
  [/\b(?:sodium )?bicarbonate\b/gi, "baking soda"],
  [/\b(rice|cornmeal|semolina|maize) porridge\b/gi, "$1 por_ridge"],
  [/\bporridge oats\b/gi, "rolled oats"],
  [/\b(?:oat )?porridge\b/gi, "oatmeal"],
  [/por_ridge/gi, "porridge"],
  [/\bdigestive biscuit(s?)\b/gi, "graham cracker$1"],
  [/\bbiscuit(s?)\b/gi, "cookie$1"],
  [/\bcrisps\b/gi, "chips"],
  [/\bdesiccated\b/gi, "shredded"],
  [/\bflaked almonds\b/gi, "sliced almonds"],
  [/\btreacle\b/gi, "molasses"],
  // Lácteos
  [/\bsemi-skimmed\b/gi, "reduced-fat"],
  [/\bskimmed milk\b/gi, "skim milk"],
  [/\bskimmed (?=or\b|milk|\w+ milk|cheese|fresh|yogh?urt|whipped|quark|curd|cottage|natural|plain|greek|evaporated|powdered)/gi, "fat-free "],
  [/(, ?|\()skimmed\b/gi, "$1fat-free"],
  [/\bdouble cream\b/gi, "heavy cream"],
  [/\bsingle cream\b/gi, "light cream"],
  [/\bnatural yogh?urt(s?)\b/gi, "plain yogurt$1"],
  [/\byoghurt(s?)\b/gi, "yogurt$1"],
  // Botes, moldes y cocina
  [/\bmuffin tin/gi, "muffin t_in"],
  [/\b(baking|loaf|cake|roasting|oven|sponge|springform|flan|pie|tart|bread|lined|greased) tin(s?)\b/gi, "$1 pan$2"],
  [/\btinfoil\b|\btin foil\b/gi, "aluminum foil"],
  [/\btin(s?)\b/gi, "can$1"],
  [/t_in/gi, "tin"],
  [/\btinned\b/gi, "canned"],
  [/\b(under|to|on|with) the (oven )?grill\b/gi, "$1 the $2broiler"],
  [/\b(?:clingfilm|cling film)\b/gi, "plastic wrap"],
  [/\b(?:kitchen paper|kitchen roll)\b/gi, "paper towels"],
  [/\b(?:baking|greaseproof|oven) paper\b/gi, "parchment paper"],
  [/\b(?:baking|oven) tray(s?)\b/gi, "baking sheet$1"],
  [/\bchopping board(s?)\b/gi, "cutting board$1"],
  [/\bhand blender\b/gi, "immersion blender"],
  [/\bhob\b/gi, "stove"],
  [/\bmould(s?)\b/gi, "mold$1"],
  [/\bheaped\b/gi, "heaping"],
  // Ortografía
  [/\baluminium\b/gi, "aluminum"],
  [/\bcolour/gi, "color"],
  [/\bflavour/gi, "flavor"],
  [/\bfavour/gi, "favor"],
  [/\bsavoury\b/gi, "savory"],
  [/\bfibre/gi, "fiber"],
  [/\blitre/gi, "liter"],
  [/\bmillilitre/gi, "milliliter"],
  [/\b(centi|milli|kilo)?metre(s?)\b/gi, "$1meter$2"],
  [/\bcentre/gi, "center"],
  [/\bprogrammes\b/gi, "programs"],
  [/\bprogramme\b/gi, "program"],
  [/\boestrogen/gi, "estrogen"],
  [/\bsoya\b/gi, "soy"],
  [/\bgrey\b/gi, "gray"],
  [/\blicence/gi, "license"],
  [/\bname and surname\b/gi, "first and last name"],
  [/\bsurname/gi, "last name"],
  [/\bcoeliac/gi, "celiac"],
  [/\bglycaem/gi, "glycem"],
  [/\banaem/gi, "anem"],
  [/\bhaem/gi, "hem"],
  [/\boedema/gi, "edema"],
  [/\bdiarrhoea/gi, "diarrhea"],
  [/\bmaths\b/gi, "math"],
  [/\b(travel|label|model|fuel|dial|level|total)l(ed|ing)\b/gi, "$1$2"],
  [/\bfulfil\b/gi, "fulfill"],
  [/\benrol\b/gi, "enroll"],
  [/\bdefence\b/gi, "defense"],
  [/\bpractis(e[ds]?|ing)\b/gi, "practic$1"],
  [/\bwhilst\b/gi, "while"],
  [/\bsulph/gi, "sulf"],
  [/\bautumn\b/gi, "fall"],
  [/\bcancelled\b/gi, "canceled"],
  [/\bcancelling\b/gi, "canceling"],
  [/\b(caramel|organ|personal|custom|recogn|minim|maxim|optim|summar|priorit|stabil|author|real|energ|util|hydrol|pasteur|steril|neutral|normal|final|general|visual|categor|standard|synchron|memor|apolog|emphas|synthes|special|metabol|crystall?|carbon|moistur)is(e[ds]?|ers?|ing|ations?|able)\b/gi, "$1iz$2"],
  [/\b(anal|catal|hydrol)yse(d|r)?\b/gi, "$1yze$2"],
];

// Una sola pasada para saber si hay algo que cambiar: casi ningún texto entra.
const RAPIDO = /at 20:00|before 6:00|dessertspoon|per 100 mL|minced?\b|coriander|courgette|aubergine|rocket|spring onion|broad bean|butter bean|french bean|sweetcorn|beetroot|gherkin|pak choi|mangetout|cos lettuce|chilli|prawn|black pudding|fillet|wholemeal|whole(?:wheat|grain)|flour|self-raising|(?:icing|caster) sugar|bicarbonate|porridge|biscuit|crisps|desiccated|flaked almonds|treacle|skimmed|(?:double|single) cream|natural yog|yoghurt|\btin|grill|cling ?film|kitchen (?:paper|roll)|(?:baking|greaseproof|oven) (?:paper|tray)|chopping board|hand blender|\bhob\b|mould|heaped|aluminium|[ao]v?our|colour|savoury|fibre|lit?re|metre|centre|programme|oestrogen|soya|\bgrey|licence|surname|sulph|coeliac|glycaem|anaem|haem|oedema|diarrhoea|\bmaths|ll(?:ed|ing)\b|fulfil|enrol|defence|practis|whilst|autumn|cancell|is(?:e|ed|es|er|ers|ing|ations?|able)\b|yse/i;

const alzar = (viejo, nuevo) => {
  const a = viejo[0];
  if (viejo.length > 2 && viejo === viejo.toUpperCase() && viejo !== viejo.toLowerCase()) return nuevo.toUpperCase();
  return a !== a.toLowerCase() ? nuevo[0].toUpperCase() + nuevo.slice(1) : nuevo;
};

const DOBLE = { "½": "1", "1½": "3", "1 ½": "3", "1/2": "1" };
/** «3 heaped dessertspoons» → «6 heaping teaspoons». */
const cucharas = (s) => s.replace(/(\d+ ?½|½|1\/2|\d+(?:[.,]\d+)?)(?:( ?[-–] ?| to | or )(\d+))?( level| heaped| generous| small)? dessertspoon(?:ful)?s?\b/gi, (_, n, y, n2, como) => {
  const d = (x) => DOBLE[x] || String(Math.round(parseFloat(x.replace(",", ".")) * 20) / 10);
  const uno = d(n);
  return `${uno}${n2 ? y + d(n2) : ""}${como || ""} teaspoon${uno === "1" && !n2 ? "" : "s"}`;
});

/** El texto en inglés británico, dicho como en Estados Unidos. */
export const inglesUS = (s) => {
  if (typeof s !== "string" || s.length < 3 || !RAPIDO.test(s)) return s;
  let t = cucharas(s);
  for (const [re, por] of REGLAS) t = t.replace(re, (...a) => alzar(a[0], por.replace(/\$(\d)/g, (_, n) => a[n] || "")));
  return t;
};

// Lo que se escribe en el buscador: las recetas inglesas están en británico (y unas pocas, ya en americano).
const EN_BRITANICO = {
  zucchini: "courgette", eggplant: "aubergine", cilantro: "coriander", shrimp: "prawn", arugula: "rocket", scallion: "spring onion",
  oatmeal: "porridge", cookie: "biscuit", cook: "biscuit", ground: "mince", cornstarch: "cornflour", fava: "broad bean", lima: "butter bean",
  tenderloin: "fillet", pickle: "gherkin", canned: "tinned", romaine: "cos",
  yogurt: "yoghurt", fiber: "fibre", molasses: "treacle", broiled: "grilled",
  "ground beef": "minced beef", "ground turkey": "minced turkey", "ground chicken": "minced chicken", "ground pork": "minced pork", "ground meat": "minced meat",
  "heavy cream": "double cream", "green onion": "spring onion", "powdered sugar": "icing sugar", "fava bean": "broad bean", "whole wheat": "wholemeal",
  "baking soda": "bicarbonate", "skim milk": "skimmed milk", "all-purpose flour": "plain flour", corn: "sweetcorn", beet: "beetroot",
};
/** «shrimp» → ["shrimp", "prawn"]. Llega ya en singular. */
export const buscarUS = (w) => {
  const t = w.toLowerCase().trim(), b = EN_BRITANICO[t] || EN_BRITANICO[t.replace(/s$/, "")];   // tambien «zucchinis»
  return b && b !== w ? [w, b] : [w];
};
