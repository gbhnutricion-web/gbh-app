// Alergias y rechazos escritos en otro idioma (MAESTRO, 30-dic-2026).
// El filtro de recetas (App.jsx interpretarRechazados y el servidor) busca en ESPAÑOL y solo lee la PRIMERA palabra
// de cada alimento: «peanut» guardado tal cual no quitaba ninguna receta. Aquí se guarda siempre en español
// y se enseña en el idioma de la pantalla. Columnas: es|en|de|fr|pt|it|sv|fi; «/» separa sinónimos, el 1.º se enseña.
// La clave española ha de ser UNA palabra o una categoría que el filtro sepa expandir («frutos secos»).
const COLS = ["es", "en", "de", "fr", "pt", "it", "sv", "fi"];
const TABLA = `
pescado|fish|Fisch/Fische|poisson|peixe|pesce/pesci|fisk/fiskar|kala/kalat
marisco|shellfish/seafood|Meeresfrüchte/Schalentiere/Krustentiere|fruits de mer/crustacés/coquillages|marisco|frutti di mare/crostacei|skaldjur|äyriäiset/merenelävät
gamba/gambas|shrimp/prawn|Garnele/Garnelen/Krabben|crevette|camarão/camarões|gambero/gamberi/gamberetti|räka/räkor|katkarapu/katkaravut
langostino|king prawn|Riesengarnelen|gambas|gambas|gamberoni|jätteräkor|jättikatkaravut
gambón/gambones|jumbo prawn|Rote Garnele|crevette rouge|gambão|gambero rosso|rödräka|punakatkarapu
mejillón/mejillones|mussel|Miesmuschel/Miesmuscheln/Muscheln|moule|mexilhão/mexilhões|cozza/cozze|mussla/musslor|simpukka/simpukat
almeja/almejas|clam|Venusmuscheln|palourde|amêijoa|vongola/vongole|venusmusslor|venussimpukat
calamar/calamares|squid/calamari|Tintenfisch/Kalmar|calamar/encornet|lula|calamaro/calamari|bläckfisk|kalmari/mustekala
pulpo|octopus|Krake/Oktopus|poulpe|polvo|polpo|åttaarmad bläckfisk|meritursas
huevo/huevos|egg|Ei/Eier|œuf/oeuf|ovo|uovo/uova|ägg|kananmuna/kananmunat/muna/munat
lácteos/lácteo|dairy/dairy products|Milchprodukte|produits laitiers/laitages|laticínios/lacticínios|latticini|mejeriprodukter/mejeri|maitotuotteet
lactosa|lactose|Laktose|lactose|lactose|lattosio|laktos|laktoosi
leche|milk/cow's milk|Milch/Kuhmilch|lait|leite|latte|mjölk/komjölk|maito/lehmänmaito
queso|cheese|Käse|fromage|queijo|formaggio/formaggi|ost|juusto
yogur|yogurt/yoghurt|Joghurt|yaourt/yogourt|iogurte|yogurt|yoghurt|jogurtti
mantequilla|butter|Butter|beurre|manteiga|burro|smör|voi
nata|cream|Sahne|crème|natas/nata|panna|grädde|kerma
gluten|gluten|Gluten|gluten|glúten|glutine|gluten|gluteeni
trigo|wheat|Weizen|blé|trigo|grano/frumento|vete|vehnä
centeno|rye|Roggen|seigle|centeio|segale|råg|ruis
cebada|barley|Gerste|orge|cevada|orzo|korn|ohra
avena|oats/oat/oatmeal|Hafer/Haferflocken|avoine|aveia|avena|havre|kaura
pan|bread|Brot|pain|pão|pane|bröd|leipä
arroz|rice|Reis|riz|arroz|riso|ris|riisi
pasta|pasta|Nudeln/Pasta|pâtes|massa|pasta|pasta|pasta
quinoa|quinoa|Quinoa|quinoa|quinoa|quinoa|quinoa|kvinoa
cuscús|couscous|Couscous|couscous|cuscuz|cous cous/couscous|couscous|kuskus
maíz|corn/sweetcorn|Mais|maïs|milho|mais|majs|maissi
frutos secos|nuts/tree nuts/nut|Nüsse/Schalenfrüchte|fruits à coque/fruits secs/noix|frutos secos|frutta secca/frutta a guscio|nötter/nöt|pähkinät/pähkinä
cacahuete/cacahuetes|peanut/peanut butter/groundnut|Erdnuss/Erdnüsse/Erdnussbutter|cacahuète/arachide/beurre de cacahuète|amendoim/manteiga de amendoim|arachidi/arachide/burro di arachidi|jordnöt/jordnötter/jordnötssmör|maapähkinä/maapähkinät/maapähkinävoi
almendra/almendras|almond|Mandel/Mandeln|amande|amêndoa|mandorla/mandorle|mandel/mandlar|manteli/mantelit
nuez/nueces|walnut|Walnuss/Walnüsse|noix de grenoble|noz/nozes|noce/noci|valnöt/valnötter|saksanpähkinä/saksanpähkinät
avellana/avellanas|hazelnut|Haselnuss/Haselnüsse|noisette|avelã/avelãs|nocciola/nocciole|hasselnöt/hasselnötter|hasselpähkinä/hasselpähkinät
anacardo/anacardos|cashew/cashew nut|Cashew/Cashewkerne/Cashewnüsse|cajou/noix de cajou|caju/castanha de caju|anacardi/anacardo|cashew/cashewnötter|cashew/cashewpähkinä
pistacho/pistachos|pistachio|Pistazie/Pistazien|pistache|pistácio|pistacchio/pistacchi|pistage/pistagenötter/pistasch|pistaasi/pistaasipähkinä
soja|soy/soya/soybean|Soja|soja|soja|soia|soja|soija
tofu|tofu|Tofu|tofu|tofu|tofu|tofu|tofu
sésamo|sesame/sesame seed|Sesam|sésame|sésamo/gergelim|sesamo|sesam/sesamfrön|seesami/seesaminsiemenet
mostaza|mustard|Senf|moutarde|mostarda|senape|senap|sinappi
apio|celery/celeriac|Sellerie|céleri|aipo|sedano|selleri|selleri
altramuz/altramuces|lupin|Lupine/Lupinen|lupin|tremoço/tremoços|lupino/lupini|lupin|lupiini
legumbres|legumes/pulses|Hülsenfrüchte|légumineuses/légumes secs|leguminosas|legumi|baljväxter|palkokasvit
garbanzos|chickpeas/chickpea|Kichererbsen|pois chiches|grão-de-bico/grão de bico|ceci|kikärtor|kikherneet
lentejas|lentils/lentil|Linsen|lentilles|lentilhas|lenticchie|linser|linssit
alubias|beans/kidney beans|Bohnen|haricots|feijão/feijões|fagioli|bönor|pavut
judías|green beans/french beans|grüne Bohnen|haricots verts|feijão verde|fagiolini|haricots verts/gröna bönor|vihreät pavut
guisantes|peas/pea|Erbsen|petits pois/pois|ervilhas|piselli|ärtor/ärter|herneet
carne|meat|Fleisch|viande|carne|carne|kött|liha
cerdo|pork|Schweinefleisch/Schwein|porc|porco|maiale|fläsk/fläskkött|sianliha/porsas
ternera|beef/veal|Rindfleisch/Rind/Kalbfleisch|bœuf/boeuf/veau|vaca/carne de vaca/vitela|manzo/vitello|nötkött/kalv|naudanliha/nauta/vasikka
cordero|lamb|Lamm/Lammfleisch|agneau|borrego/cordeiro|agnello|lamm|lammas/karitsa
pollo|chicken|Hähnchen/Huhn/Hühnchen|poulet|frango/galinha|pollo|kyckling|kana/broileri
pavo|turkey|Pute/Truthahn|dinde|peru|tacchino|kalkon|kalkkuna
conejo|rabbit|Kaninchen|lapin|coelho|coniglio|kanin|kani
jamón|ham|Schinken|jambon|presunto/fiambre|prosciutto|skinka|kinkku
atún|tuna|Thunfisch|thon|atum|tonno|tonfisk|tonnikala
salmón|salmon|Lachs|saumon|salmão|salmone|lax|lohi
bacalao|cod|Kabeljau/Dorsch|cabillaud/morue|bacalhau|merluzzo/baccalà|torsk|turska
sardina/sardinas|sardine|Sardine/Sardinen|sardine|sardinha|sardina/sardine|sardin/sardiner|sardiini/sardiinit
anchoa/anchoas|anchovy/anchovies|Sardelle/Sardellen|anchois|anchova|acciuga/acciughe/alici|sardell/ansjovis|anjovis
caballa|mackerel|Makrele|maquereau|cavala|sgombro|makrill|makrilli
setas|mushrooms/mushroom|Pilze|champignons/champignon|cogumelos|funghi|svamp/svampar|sienet/sieni
champiñones|button mushrooms|Champignons|champignons de paris|champignons|champignon|champinjoner/champinjon|herkkusienet/herkkusieni
berenjena|aubergine/eggplant|Aubergine/Auberginen|aubergine|beringela|melanzana/melanzane|aubergine|munakoiso
calabacín|courgette/zucchini|Zucchini|courgette|curgete/courgette|zucchina/zucchine|zucchini/squash|kesäkurpitsa
calabaza|pumpkin/squash/butternut squash|Kürbis|courge/potiron|abóbora|zucca|pumpa|kurpitsa
coliflor|cauliflower|Blumenkohl|chou-fleur|couve-flor|cavolfiore|blomkål|kukkakaali
brócoli|broccoli|Brokkoli|brocoli|brócolos/brócolis|broccoli|broccoli|parsakaali
espinacas|spinach|Spinat|épinards|espinafres|spinaci|spenat|pinaatti
col|cabbage|Kohl|chou|couve/repolho|cavolo|kål/vitkål|kaali
coles|brussels sprouts/brussels sprout|Rosenkohl|choux de bruxelles|couves de bruxelas|cavoletti di bruxelles|brysselkål|ruusukaali
zanahoria|carrot|Karotte/Karotten/Möhren|carotte|cenoura|carota/carote|morot/morötter|porkkana
remolacha|beetroot/beet|Rote Bete|betterave|beterraba|barbabietola|rödbeta/rödbetor|punajuuri
cebolla|onion|Zwiebel/Zwiebeln|oignon|cebola|cipolla/cipolle|lök|sipuli
puerro|leek|Lauch/Porree|poireau|alho-francês/alho francês|porro|purjolök|purjo
ajo|garlic|Knoblauch|ail|alho|aglio|vitlök|valkosipuli
pimiento|pepper/bell pepper|Paprika|poivron|pimento/pimentos|peperone/peperoni|paprika|paprika
pimienta|black pepper|Pfeffer|poivre|pimenta|pepe|peppar|pippuri
tomate|tomato/tomatoes|Tomate/Tomaten|tomate|tomate|pomodoro/pomodori|tomat/tomater|tomaatti
pepino|cucumber|Gurke/Gurken|concombre|pepino|cetriolo/cetrioli|gurka|kurkku
lechuga|lettuce|Kopfsalat|laitue|alface|lattuga|sallat|salaatti
alcachofa/alcachofas|artichoke|Artischocke/Artischocken|artichaut|alcachofra|carciofo/carciofi|kronärtskocka|artisokka
espárragos|asparagus|Spargel|asperges/asperge|espargos|asparagi|sparris|parsa
patata|potato/potatoes|Kartoffel/Kartoffeln|pomme de terre/pommes de terre|batata|patata/patate|potatis|peruna
boniato|sweet potato/sweet potatoes|Süßkartoffel/Süßkartoffeln|patate douce/patates douces|batata-doce/batata doce|patata dolce/patate dolci|sötpotatis|bataatti
aceitunas|olives/olive|Oliven|olives|azeitonas|olive|oliver|oliivit
fruta|fruit|Obst/Früchte|fruits|fruta|frutta|frukt|hedelmät
aguacate|avocado|Avocado|avocat|abacate|avocado|avokado|avokado
plátano|banana|Banane/Bananen|banane|banana|banana/banane|banan|banaani
manzana|apple|Apfel/Äpfel|pomme|maçã/maçãs|mela/mele|äpple/äpplen|omena
pera|pear|Birne/Birnen|poire|pêra|pera/pere|päron|päärynä
melocotón|peach/peaches|Pfirsich/Pfirsiche|pêche|pêssego|pesca/pesche|persika|persikka
fresa/fresas|strawberry/strawberries|Erdbeere/Erdbeeren|fraise|morango|fragola/fragole|jordgubbe/jordgubbar|mansikka/mansikat
kiwi|kiwi|Kiwi|kiwi|kiwi|kiwi|kiwi|kiivi
piña|pineapple|Ananas|ananas|ananás/abacaxi|ananas|ananas|ananas
mango|mango|Mango|mangue|manga|mango|mango|mango
naranja|orange|Orange/Orangen|orange|laranja|arancia/arance|apelsin|appelsiini
limón|lemon|Zitrone/Zitronen|citron|limão|limone/limoni|citron|sitruuna
melón|melon|Melone|melon|melão|melone|melon|meloni
sandía|watermelon|Wassermelone|pastèque|melancia|anguria|vattenmelon|vesimeloni
uva/uvas|grapes/grape|Trauben/Weintrauben|raisin|uva|uva|vindruvor|viinirypäleet
coco|coconut/coconut milk|Kokos/Kokosnuss|noix de coco/coco|coco|cocco|kokos/kokosnöt|kookos/kookospähkinä
picante|spicy/chilli/chili|scharf/Chili|épicé/piment|picante|piccante/peperoncino|stark mat/chili|tulinen/chili
cilantro|coriander/cilantro|Koriander|coriandre|coentros/coentro|coriandolo|koriander|korianteri
canela|cinnamon|Zimt|cannelle|canela|cannella|kanel|kaneli
miel|honey|Honig|miel|mel|miele|honung|hunaja
chocolate|chocolate|Schokolade|chocolat|chocolate|cioccolato|choklad|suklaa
cacao|cocoa/cacao|Kakao|cacao|cacau|cacao|kakao|kaakao`.trim().split("\n").map((l) => l.split("|").map((c) => c.split("/")));

const llano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/œ/g, "oe").replace(/ß/g, "ss").replace(/[’´`]/g, "'").replace(/\s+/g, " ").trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const indices = {};
const indice = (idioma) => {
  if (indices[idioma]) return indices[idioma];
  const m = new Map();
  // manda el idioma de la pantalla; después inglés y español
  for (const c of [...new Set([COLS.indexOf(idioma), 1, 0])]) for (const f of TABLA) for (const t of f[c]) for (const suf of ["", "s", "es"]) {
    const k = llano(t) + suf;
    if (!m.has(k)) m.set(k, f[0][0]);
  }
  const claves = [...m.keys()].sort((a, b) => b.length - a.length).map(esc);
  return (indices[idioma] = { m, re: new RegExp("(^|[^a-z0-9])(" + claves.join("|") + ")(?![a-z0-9])", "g") });
};

/** Alimentos en español que hay que guardar; [] si, escrito en otro idioma, no se reconoce ninguno. */
export const alergiaEspana = (texto, idioma, tipo) => {
  // «peanut, xyz»: si una parte no se reconoce, no se guarda nada a medias en silencio
  const partes = idioma === "es" ? [] : String(texto || "").split(/[,;/]/).filter((x) => x.trim());
  if (partes.length > 1) {
    const l = partes.map((x) => alergiaEspana(x, idioma, tipo));
    return l.every((x) => x.length) ? [...new Set(l.flat())] : [];
  }
  const n = llano(texto), { m, re } = indice(COLS.includes(idioma) ? idioma : "es");
  if (!n) return [];
  let r;
  const enteros = m.get(n);
  if (idioma === "es") {
    // En español se respeta lo escrito. «Crema de cacahuete»: el filtro solo lee «crema», así que la alergia se añade aparte.
    const de = tipo === "alergia" && !enteros ? / (?:de|con|al|a la) (.+)$/.exec(n) : null;
    r = [String(texto).trim(), ...(de && m.has(de[1]) ? [m.get(de[1])] : [])];
  } else if (enteros) r = [enteros];
  else {
    r = [];
    n.replace(/,/g, " , ").replace(re, (_, a, t) => { r.push(m.get(t)); return a + " "; });
  }
  // Una alergia arrastra a los suyos: gamba → langostino y gambón; leche → queso, yogur, nata…
  if (tipo === "alergia" && r.some((x) => /^gambas?$/i.test(x))) r.push("langostino", "gambón");
  if (tipo === "alergia" && r.some((x) => /^leche$/i.test(x))) r.push("lácteos");
  // El hummus y el tahini son sésamo aunque la receta no lo diga
  if (tipo === "alergia" && r.some((x) => /^s[eé]samo$/i.test(x))) r.push("tahini", "hummus");
  return [...new Set(r)];
};

/** El alimento guardado (en español) dicho en el idioma de la pantalla. */
export const alergiaIdioma = (es, idioma) => {
  const c = COLS.indexOf(idioma);
  if (c <= 0) return es;
  const n = llano(es), f = TABLA.find((x) => x[0].some((t) => llano(t) === n));
  return f ? f[c][0].toLowerCase() : es;
};
