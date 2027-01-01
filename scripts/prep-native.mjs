/**
 * prep-native.mjs — parches sobre los proyectos nativos que `cap add` genera.
 *
 * POR QUÉ EXISTE: `android/` e `ios/` NO se versionan (ver .gitignore). Se
 * regeneran en cada build de CI, así que todo lo que Capacitor no sabe poner
 * por su cuenta se aplica aquí, de forma IDEMPOTENTE y en un solo sitio.
 *
 * Se ejecuta DESPUÉS de `cap add` y ANTES de `cap sync`.
 *
 * Uso:  node scripts/prep-native.mjs
 * Env:  BUILD_NUMBER  (entero incremental; Codemagic lo pasa como
 *       PROJECT_BUILD_NUMBER — el codemagic.yaml lo reexporta)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

const VERSION_NAME = pkg.version;                       // 1.0.0
const BUILD_NUMBER = String(parseInt(process.env.BUILD_NUMBER || "1", 10));

// Google Play exige API 36 (Android 16) para apps NUEVAS desde el 31-ago-2026.
// Fuente: support.google.com/googleplay/android-developer/answer/11926878
const TARGET_SDK = 36;
const COMPILE_SDK = 36;
// 26 desde el 30-sep-2026: Health Connect (@capgo/capacitor-health) lo exige. Medido ese día en los
// registros del gateway: la app de tienda solo corre en Android 14 y 15 (BRIEF_pasos.md §0).
const MIN_SDK = 26;

const log = (m) => console.log(`[prep-native] ${m}`);
const cambios = [];

function editar(ruta, fn) {
  if (!existsSync(ruta)) return false;
  const antes = readFileSync(ruta, "utf8");
  const despues = fn(antes);
  if (despues !== antes) { writeFileSync(ruta, despues, "utf8"); cambios.push(ruta); }
  return true;
}

/* ── ANDROID ──────────────────────────────────────────────────────────── */
const ANDROID = join(ROOT, "android");
if (existsSync(ANDROID)) {
  log("proyecto android detectado");

  // 1) Niveles de API. Se reescribe el valor exista o no el default de Capacitor.
  editar(join(ANDROID, "variables.gradle"), (t) => {
    let out = t;
    const fijar = (clave, valor) => {
      // \\s y \\d DOBLES: dentro de una plantilla `…`, «\s» vale «s» y la expresión no casaba nunca (hasta el
      // 30-sep-2026 se añadía otra línea encima y Gradle se quedaba con la de la plantilla, la última).
      const re = new RegExp(`(${clave}\\s*=\\s*)\\d+`);
      if (re.test(out)) out = out.replace(re, `$1${valor}`);
      else out = out.replace(/ext\s*\{/, `ext {\n    ${clave} = ${valor}`);
    };
    fijar("minSdkVersion", MIN_SDK);
    fijar("compileSdkVersion", COMPILE_SDK);
    fijar("targetSdkVersion", TARGET_SDK);
    return out;
  }) || log("AVISO: no hay android/variables.gradle");

  // 2) Versión y número de build. Play rechaza un versionCode repetido.
  editar(join(ANDROID, "app", "build.gradle"), (t) =>
    t.replace(/versionCode\s+\d+/, `versionCode ${BUILD_NUMBER}`)
     .replace(/versionName\s+"[^"]*"/, `versionName "${VERSION_NAME}"`)
  );

  // 2b) Firma de release con el keystore que inyecta Codemagic (android_signing).
  // Sin signingConfig, bundleRelease produce un AAB SIN FIRMAR que Play rechaza.
  // Idempotente: no vuelve a insertarlo si ya está.
  editar(join(ANDROID, "app", "build.gradle"), (t) => {
    if (t.includes("cmSigning")) return t;
    const bloque = `
    // cmSigning — inyectado por scripts/prep-native.mjs
    signingConfigs {
        release {
            if (System.getenv("CM_KEYSTORE_PATH")) {
                storeFile file(System.getenv("CM_KEYSTORE_PATH"))
                storePassword System.getenv("CM_KEYSTORE_PASSWORD")
                keyAlias System.getenv("CM_KEY_ALIAS")
                keyPassword System.getenv("CM_KEY_PASSWORD")
            }
        }
    }
`;
    let out = t.replace(/(android\s*\{)/, `$1${bloque}`);
    out = out.replace(/(buildTypes\s*\{\s*release\s*\{)/,
      `$1
            signingConfig signingConfigs.release`);
    return out;
  });

  // 3) Nada de tráfico en claro: todo va por HTTPS (Supabase, Stripe, Railway).
  editar(join(ANDROID, "app", "src", "main", "AndroidManifest.xml"), (t) =>
    t.includes("usesCleartextTraffic")
      ? t.replace(/android:usesCleartextTraffic="true"/g, 'android:usesCleartextTraffic="false"')
      : t.replace(/(<application\b)/, '$1\n        android:usesCleartextTraffic="false"')
  );

  // 4) Avisos fuera de la app (28-sep-2026, 07. App GBH/BRIEF_notificaciones.md §4.3).
  //  a) SIN alarmas exactas. @capacitor/local-notifications declara SCHEDULE_EXACT_ALARM en
  //     su manifiesto y, con isExactNotification a true (su valor por defecto), schedule()
  //     abriría en Android 12+ la pantalla «Alarmas y recordatorios». La app programa con
  //     isExactNotification:false (src/avisosNativos.js) y aquí se quita el permiso del
  //     manifiesto final: Play restringe USE_EXACT_ALARM a apps de alarma y calendario, y
  //     SCHEDULE_EXACT_ALARM viene denegado por defecto en Android 14. codemagic.yaml lo comprueba.
  editar(join(ANDROID, "app", "src", "main", "AndroidManifest.xml"), (t) => {
    let out = t;
    if (!/xmlns:tools=/.test(out)) out = out.replace(/<manifest\b/, '<manifest xmlns:tools="http://schemas.android.com/tools"');
    if (!out.includes("SCHEDULE_EXACT_ALARM")) {
      out = out.replace(/<\/manifest>\s*$/,
        '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />\n</manifest>\n');
    }
    return out;
  });
  //  a2) Cámara (28-nov-2026, anexo 13 de MAESTRO-2026-1629): el escáner de código de barras abre la
  //      cámara con getUserMedia, y el WebView de Capacitor solo la concede si CAMERA está en el
  //      manifiesto (BridgeWebChromeClient la pide en ese momento). La foto del plato y la de perfil
  //      van por el <input type=file> de siempre. uses-feature required=false: los móviles sin
  //      cámara siguen pudiendo instalar la app. codemagic.yaml lo comprueba en el APK.
  editar(join(ANDROID, "app", "src", "main", "AndroidManifest.xml"), (t) => {
    let out = t;
    if (!out.includes('"android.permission.CAMERA"')) {
      out = out.replace(/<\/manifest>\s*$/, '    <uses-permission android:name="android.permission.CAMERA" />\n</manifest>\n');
    }
    if (!out.includes('"android.hardware.camera"')) {
      out = out.replace(/<\/manifest>\s*$/, '    <uses-feature android:name="android.hardware.camera" android:required="false" />\n</manifest>\n');
    }
    // CAMERA da por EXIGIDO también el autoenfoque (Play: «Funciones obligatorias: 2» en el AAB 117): opcional.
    if (!out.includes('"android.hardware.camera.autofocus"')) {
      out = out.replace(/<\/manifest>\s*$/, '    <uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />\n</manifest>\n');
    }
    return out;
  });
  //  b) El icono pequeño de la barra de estado (capacitor.config.json → LocalNotifications.smallIcon):
  //     blanco sobre transparente. Sin él, Android pinta una «i» genérica del sistema.
  //     Es la campana de Material Icons («notifications», licencia Apache 2.0).
  const DRAWABLE = join(ANDROID, "app", "src", "main", "res", "drawable");
  if (!existsSync(DRAWABLE)) mkdirSync(DRAWABLE, { recursive: true });
  const ICONO = join(DRAWABLE, "ic_stat_gbh.xml");
  const icono = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#FFFFFFFF"
        android:pathData="M12,22c1.1,0 2,-0.9 2,-2h-4c0,1.1 0.89,2 2,2zM18,16v-5c0,-3.07 -1.64,-5.64 -4.5,-6.32V4c0,-0.83 -0.67,-1.5 -1.5,-1.5s-1.5,0.67 -1.5,1.5v0.68C7.63,5.36 6,7.92 6,11v5l-2,2v1h16v-1l-2,-2z"/>
</vector>
`;
  if (!existsSync(ICONO) || readFileSync(ICONO, "utf8") !== icono) { writeFileSync(ICONO, icono, "utf8"); cambios.push(ICONO); }

  // 5) Pasos del móvil (30-sep-2026, 07. App GBH/BRIEF_pasos.md).
  //  a) Health Connect: SOLO READ_STEPS. @capgo/capacitor-health declara en su manifiesto los
  //     permisos de leer y escribir de todo (47 en la 8.11.4), y Play exige justificar cada uno en
  //     la declaración de apps de salud: se quitan todos menos READ_STEPS con tools:node="remove".
  //     La lista se lee del manifiesto del complemento INSTALADO, así que si otra versión añade
  //     permisos también se quitan. codemagic.yaml lo comprueba en el manifiesto fusionado.
  //     ACTIVITY_RECOGNITION (el sensor de pasos en vivo) lo declara @capgo/capacitor-pedometer.
  const HC_MANIFEST = join(ROOT, "node_modules", "@capgo", "capacitor-health", "android", "src", "main", "AndroidManifest.xml");
  //     Los nombres se leen ENTEROS del atributo, sin suponer qué caracteres llevan: con [A-Z_]+,
  //     READ_VO2_MAX se cortaba en «READ_VO» (el 2 es un dígito) y el APK #41 salió pidiendo
  //     READ_VO2_MAX y WRITE_VO2_MAX (leído en su manifiesto el 30-sep).
  const HC_PERMISOS = existsSync(HC_MANIFEST)
    ? [...new Set([...readFileSync(HC_MANIFEST, "utf8").matchAll(/android:name="(android\.permission\.health\.[^"]+)"/g)].map((m) => m[1]))]
    : [];
  if (!HC_PERMISOS.length) log("AVISO: no encuentro el manifiesto de @capgo/capacitor-health; no se quita ningún permiso");
  editar(join(ANDROID, "app", "src", "main", "AndroidManifest.xml"), (t) => {
    let out = t;
    if (!/xmlns:tools=/.test(out)) out = out.replace(/<manifest\b/, '<manifest xmlns:tools="http://schemas.android.com/tools"');
    for (const p of HC_PERMISOS) {
      if (p === "android.permission.health.READ_STEPS" || out.includes(`"${p}" tools:node="remove"`)) continue;
      out = out.replace(/<\/manifest>\s*$/, `    <uses-permission android:name="${p}" tools:node="remove" />\n</manifest>\n`);
    }
    return out;
  });
  //  b) La política de privacidad que enseña Health Connect al pulsar «por qué pide esto» (la
  //     PermissionsRationaleActivity del complemento lee este recurso): la MISMA URL que la ficha
  //     de Play (FICHA_TIENDAS.md), que es lo que Google exige.
  editar(join(ANDROID, "app", "src", "main", "res", "values", "strings.xml"), (t) =>
    t.includes('name="health_connect_privacy_policy_url"') ? t
      : t.replace(/<\/resources>/, '    <string name="health_connect_privacy_policy_url">https://app.gbhnutricion.es/legal/</string>\n</resources>')
  ) || log("AVISO: no hay android/app/src/main/res/values/strings.xml");
  //  c) El nombre bajo el icono, en el idioma del teléfono (31-dic-2026): antes ponía «GBH
  //     Nutrición» en todos. Lo que no se traduce se marca, para que la revisión de Android no
  //     tumbe la compilación por textos sin traducir.
  const NOMBRES = { en: "GBH Nutrition", de: "GBH Ernährung", fr: "GBH Nutrition", it: "GBH Nutrition", pt: "GBH Nutrição", sv: "GBH Nutrition", fi: "GBH Nutrition" };
  const RES = join(ANDROID, "app", "src", "main", "res");
  editar(join(RES, "values", "strings.xml"), (t) =>
    t.replace(/<string name="(package_name|custom_url_scheme|health_connect_privacy_policy_url)">/g, '<string name="$1" translatable="false">'));
  for (const [l, n] of Object.entries(NOMBRES)) {
    mkdirSync(join(RES, `values-${l}`), { recursive: true });
    writeFileSync(join(RES, `values-${l}`, "strings.xml"),
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">${n}</string>\n    <string name="title_activity_main">${n}</string>\n</resources>\n`, "utf8");
  }
  log(`Android: nombre de la app en ${Object.keys(NOMBRES).length + 1} idiomas`);
}

/* ── iOS ──────────────────────────────────────────────────────────────── */
const PLIST = join(ROOT, "ios", "App", "App", "Info.plist");
if (existsSync(PLIST)) {
  log("proyecto ios detectado");

  // Claves que Capacitor NO pone y sin las cuales Apple rechaza o la app casca:
  //  - las dos NS*UsageDescription: el <input type="file" accept="image/*"> de
  //    la foto de perfil abre la cámara/carrete; sin el texto, iOS mata el proceso.
  //  - ITSAppUsesNonExemptEncryption=false: evita la pregunta de cumplimiento
  //    de exportación en CADA subida a TestFlight (la app solo usa HTTPS).
  const CLAVES = {
    CFBundleDisplayName: "GBH Nutrición",
    CFBundleShortVersionString: VERSION_NAME,
    CFBundleVersion: BUILD_NUMBER,
    NSCameraUsageDescription:
      "GBH usa la cámara cuando tú lo eliges: para tu foto de perfil, para hacerle una foto a tu plato y calcular sus calorías, o para leer el código de barras de un producto. La foto del plato se analiza y no se guarda.",
    NSPhotoLibraryUsageDescription:
      "GBH accede a tus fotos solo cuando eliges una: como foto de perfil o para calcular las calorías de un plato.",
    NSPhotoLibraryAddUsageDescription:
      "GBH guarda en tu carrete las imágenes que decides descargar desde la app.",
    // Pasos del móvil (30-sep-2026): el podómetro de CoreMotion (@capgo/capacitor-pedometer). Sin
    // esta clave iOS mata la app al leer los pasos. Es el texto del permiso «Movimiento y forma física».
    NSMotionUsageDescription:
      "GBH lee los pasos que cuenta tu iPhone para apuntarlos solos en tu misión diaria de 10.000 pasos. Solo el número de pasos, sin compartirlo con terceros.",
  };

  editar(PLIST, (t) => {
    let out = t;
    for (const [k, v] of Object.entries(CLAVES)) {
      // \\s DOBLE (ver fijar, arriba): sin él la clave se añadía repetida en vez de sustituirse.
      const re = new RegExp(`(<key>${k}</key>\\s*<string>)[^<]*(</string>)`);
      if (re.test(out)) out = out.replace(re, `$1${v}$2`);
      else out = out.replace(/\n<\/dict>\n<\/plist>/, `\n\t<key>${k}</key>\n\t<string>${v}</string>\n</dict>\n</plist>`);
    }
    if (!out.includes("ITSAppUsesNonExemptEncryption")) {
      out = out.replace(/\n<\/dict>\n<\/plist>/, "\n\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n</dict>\n</plist>");
    }
    // IDIOMA ESPAÑOL (15-nov-2026, MAESTRO-2026-1382). La 1.0 salió con «Idioma: English» en la
    // ficha: Capacitor deja CFBundleDevelopmentRegion = $(DEVELOPMENT_LANGUAGE) (= en) y no
    // declara localizaciones, y Apple saca el idioma de la compilación, no de la ficha.
    out = out.replace(/(<key>CFBundleDevelopmentRegion<\/key>\s*<string>)[^<]*(<\/string>)/, "$1es$2");
    if (!out.includes("CFBundleDevelopmentRegion")) {
      out = out.replace(/\n<\/dict>\n<\/plist>/, "\n\t<key>CFBundleDevelopmentRegion</key>\n\t<string>es</string>\n</dict>\n</plist>");
    }
    if (!out.includes("CFBundleLocalizations")) {
      out = out.replace(/\n<\/dict>\n<\/plist>/, "\n\t<key>CFBundleLocalizations</key>\n\t<array>\n\t\t<string>es</string>\n\t\t<string>es-MX</string>\n\t\t<string>en</string>\n\t\t<string>de</string>\n\t\t<string>fr</string>\n\t\t<string>pt</string>\n\t\t<string>sv</string>\n\t\t<string>fi</string>\n\t\t<string>it</string>\n\t</array>\n</dict>\n</plist>");
    }
    return out;
  });

  // SOLO iPHONE. Capacitor genera el proyecto con TARGETED_DEVICE_FAMILY = "1,2"
  // (iPhone + iPad). La app es de una columna: en un iPad de 13" se ve estirada,
  // y el revisor de Apple prueba en iPad — es rechazo habitual por la 4.0. Además,
  // declarar iPad obliga a subir un juego entero de capturas de iPad a la ficha.
  // Decisión de Alejandro del 12-sep-2026 (MAESTRO-2026-520). Para revertir:
  // quitar este bloque y el paso de comprobación del codemagic.yaml.
  // Idempotente: el valor se reescribe sea cual sea el que venga.
  const PBXPROJ = join(ROOT, "ios", "App", "App.xcodeproj", "project.pbxproj");
  const antesPbx = existsSync(PBXPROJ) ? readFileSync(PBXPROJ, "utf8") : "";
  if (!antesPbx) {
    console.error("[prep-native] ERROR: no existe ios/App/App.xcodeproj/project.pbxproj");
    process.exit(1);
  }
  if (!/TARGETED_DEVICE_FAMILY\s*=/.test(antesPbx)) {
    console.error("[prep-native] ERROR: el pbxproj no declara TARGETED_DEVICE_FAMILY; " +
                  "Capacitor ha cambiado la plantilla y el binario saldria tambien para iPad");
    process.exit(1);
  }
  editar(PBXPROJ, (t) => t.replace(/TARGETED_DEVICE_FAMILY = [^;]+;/g, 'TARGETED_DEVICE_FAMILY = "1";'));
  log("iOS: TARGETED_DEVICE_FAMILY = \"1\" (solo iPhone)");

  // Idioma del proyecto (mismo motivo que CFBundleDevelopmentRegion, arriba): región de
  // desarrollo «es» y «es» entre las regiones conocidas. Idempotente.
  editar(PBXPROJ, (t) => t
    .replace(/developmentRegion = [^;]+;/g, "developmentRegion = es;")
    .replace(/knownRegions = \(([^)]*)\);/g, (m, dentro) =>
      /(^|[\s,])es,/.test(dentro) ? m : `knownRegions = (${dentro.replace(/\s*$/, "")}\n\t\t\t\tes,\n\t\t\t);`));
  log("iOS: idioma de desarrollo = es");

  // LOS PERMISOS Y EL NOMBRE, EN EL IDIOMA DEL TELÉFONO (31-dic-2026). El Info.plist solo guarda
  // UN texto por clave: con él, los avisos de cámara, fotos y pasos salían en español en todos los
  // idiomas. iOS lee el del teléfono en <idioma>.lproj/InfoPlist.strings, y solo si el fichero
  // entra en la fase Resources del proyecto: por eso se escribe y además se registra en el pbxproj.
  const PERMISOS = {
    es: { n: CLAVES.CFBundleDisplayName, c: CLAVES.NSCameraUsageDescription, f: CLAVES.NSPhotoLibraryUsageDescription,
      g: CLAVES.NSPhotoLibraryAddUsageDescription, m: CLAVES.NSMotionUsageDescription },
    en: { n: "GBH Nutrition",
      c: "GBH uses the camera only when you choose to: for your profile photo, to take a photo of your plate and work out its calories, or to scan a product barcode. The photo of your plate is processed and never stored.",
      f: "GBH opens your photos only when you pick one: as your profile photo or to work out the calories in a dish.",
      g: "GBH saves to your photo library the images you choose to download from the app.",
      m: "GBH reads the steps your iPhone counts so they go straight into your daily 10,000-step mission. Only the number of steps, never shared with third parties." },
    de: { n: "GBH Ernährung",
      c: "GBH nutzt die Kamera nur, wenn du es möchtest: für dein Profilbild, um deinen Teller zu fotografieren und die Kalorien zu berechnen oder um den Barcode eines Produkts zu scannen. Das Foto des Tellers wird ausgewertet und nicht gespeichert.",
      f: "GBH greift nur dann auf deine Fotos zu, wenn du eines auswählst: als Profilbild oder um die Kalorien eines Gerichts zu berechnen.",
      g: "GBH speichert in deinen Fotos die Bilder, die du aus der App herunterlädst.",
      m: "GBH liest die Schritte, die dein iPhone zählt, und trägt sie automatisch in deine tägliche Mission mit 10.000 Schritten ein. Nur die Anzahl der Schritte, ohne Weitergabe an Dritte." },
    fr: { n: "GBH Nutrition",
      c: "GBH utilise l’appareil photo seulement quand tu le choisis : pour ta photo de profil, pour photographier ton assiette et calculer ses calories, ou pour lire le code-barres d’un produit. La photo de l’assiette est analysée et n’est pas conservée.",
      f: "GBH accède à tes photos seulement quand tu en choisis une : comme photo de profil ou pour calculer les calories d’un plat.",
      g: "GBH enregistre dans tes photos les images que tu choisis de télécharger depuis l’app.",
      m: "GBH lit les pas comptés par ton iPhone pour les ajouter automatiquement à ta mission quotidienne de 10 000 pas. Uniquement le nombre de pas, sans partage avec des tiers." },
    it: { n: "GBH Nutrition",
      c: "GBH usa la fotocamera solo quando lo scegli tu: per la foto del profilo, per fotografare il tuo piatto e calcolarne le calorie, o per leggere il codice a barre di un prodotto. La foto del piatto viene analizzata e non viene salvata.",
      f: "GBH accede alle tue foto solo quando ne scegli una: come foto del profilo o per calcolare le calorie di un piatto.",
      g: "GBH salva nelle tue foto le immagini che scegli di scaricare dall’app.",
      m: "GBH legge i passi contati dal tuo iPhone per aggiungerli da soli alla tua missione quotidiana di 10.000 passi. Solo il numero di passi, senza condividerlo con terzi." },
    pt: { n: "GBH Nutrição",
      c: "A GBH usa a câmara só quando tu escolhes: para a tua foto de perfil, para fotografares o teu prato e calcular as calorias, ou para ler o código de barras de um produto. A foto do prato é analisada e não é guardada.",
      f: "A GBH acede às tuas fotos só quando escolhes uma: como foto de perfil ou para calcular as calorias de um prato.",
      g: "A GBH guarda nas tuas fotos as imagens que decides transferir a partir da app.",
      m: "A GBH lê os passos que o teu iPhone conta para os registar automaticamente na tua missão diária de 10.000 passos. Só o número de passos, sem o partilhar com terceiros." },
    sv: { n: "GBH Nutrition",
      c: "GBH använder kameran bara när du väljer det: för din profilbild, för att fotografera din tallrik och räkna ut kalorierna eller för att läsa av streckkoden på en produkt. Bilden på tallriken analyseras och sparas inte.",
      f: "GBH öppnar dina bilder bara när du väljer en: som profilbild eller för att räkna ut kalorierna i en rätt.",
      g: "GBH sparar de bilder du väljer att ladda ner från appen i ditt bildbibliotek.",
      m: "GBH läser stegen som din iPhone räknar och för in dem automatiskt i ditt dagliga uppdrag på 10 000 steg. Bara antalet steg, utan att dela det med tredje part." },
    fi: { n: "GBH Nutrition",
      c: "GBH käyttää kameraa vain, kun itse valitset sen: profiilikuvaa varten, annoksesi kuvaamiseen ja sen kalorien laskemiseen tai tuotteen viivakoodin lukemiseen. Annoksen kuva analysoidaan, eikä sitä tallenneta.",
      f: "GBH käyttää kuviasi vain, kun valitset niistä yhden: profiilikuvaksi tai annoksen kalorien laskemiseen.",
      g: "GBH tallentaa kuviisi ne kuvat, jotka päätät ladata sovelluksesta.",
      m: "GBH lukee iPhonesi laskemat askeleet ja lisää ne automaattisesti päivittäiseen 10 000 askeleen tehtävääsi. Vain askelten määrän, eikä sitä jaeta kolmansille osapuolille." },
  };
  const LENGUAS = Object.keys(PERMISOS);
  const comillas = (s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  for (const [l, p] of Object.entries(PERMISOS)) {
    mkdirSync(join(ROOT, "ios", "App", "App", `${l}.lproj`), { recursive: true });
    writeFileSync(join(ROOT, "ios", "App", "App", `${l}.lproj`, "InfoPlist.strings"),
      [["CFBundleDisplayName", p.n], ["NSCameraUsageDescription", p.c], ["NSPhotoLibraryUsageDescription", p.f],
        ["NSPhotoLibraryAddUsageDescription", p.g], ["NSMotionUsageDescription", p.m]]
        .map(([k, v]) => `${k} = ${comillas(v)};\n`).join(""), "utf8");
  }
  editar(PBXPROJ, (t) => {
    if (t.includes("InfoPlist.strings")) return t;
    const id = (i) => `6B48A1000000000000000${String(i).padStart(3, "0")}`;   // 24 hexadecimales, fijos
    const poner = (texto, ancla, nuevo) => {
      if (texto.split(ancla).length !== 2) { console.error(`pbxproj: no encaja «${ancla.trim()}»`); process.exit(1); }
      return texto.replace(ancla, () => nuevo);
    };
    let o = poner(t, "/* End PBXBuildFile section */",
      `\t\t${id(1)} /* InfoPlist.strings in Resources */ = {isa = PBXBuildFile; fileRef = ${id(2)} /* InfoPlist.strings */; };\n/* End PBXBuildFile section */`);
    o = poner(o, "/* End PBXFileReference section */", LENGUAS.map((l, i) =>
      `\t\t${id(10 + i)} /* ${l} */ = {isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = ${l}; path = ${l}.lproj/InfoPlist.strings; sourceTree = "<group>"; };\n`).join("") + "/* End PBXFileReference section */");
    o = poner(o, "/* End PBXVariantGroup section */",
      `\t\t${id(2)} /* InfoPlist.strings */ = {\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = (\n${LENGUAS.map((l, i) => `\t\t\t\t${id(10 + i)} /* ${l} */,\n`).join("")}\t\t\t);\n\t\t\tname = InfoPlist.strings;\n\t\t\tsourceTree = "<group>";\n\t\t};\n/* End PBXVariantGroup section */`);
    o = poner(o, "/* Assets.xcassets */,\n", `/* Assets.xcassets */,\n\t\t\t\t${id(2)} /* InfoPlist.strings */,\n`);
    o = poner(o, "/* Assets.xcassets in Resources */,\n", `/* Assets.xcassets in Resources */,\n\t\t\t\t${id(1)} /* InfoPlist.strings in Resources */,\n`);
    return o.replace(/knownRegions = \(([^)]*)\);/g, (m, dentro) => {
      const hay = dentro.split(",").map((s) => s.trim()).filter(Boolean);
      return `knownRegions = (\n${[...hay, ...LENGUAS.filter((l) => !hay.includes(l))].map((l) => `\t\t\t\t${l},\n`).join("")}\t\t\t);`;
    });
  });
  log(`iOS: permisos y nombre en ${LENGUAS.length} idiomas`);
}

// ── Avatar del paciente en los avisos (26-dic-2026) ────────────────────────────
// @capacitor/local-notifications solo sabe poner imágenes del paquete (Android) o ficheros
// de la web local (iOS). La oveja la dibuja la app en PNG y viaja en `schedule({avatar})`;
// aquí se enseña al complemento a guardarla y usarla. Si el complemento cambia y un trozo
// ya no encaja, la build se PARA: mejor eso que avisos sin avatar sin que nadie se entere.
function parchear(ruta, marca, pares) {
  if (!existsSync(ruta)) { console.error(`[prep-native] ERROR: no existe ${ruta}`); process.exit(1); }
  const crudo = readFileSync(ruta, "utf8");
  if (crudo.includes(marca)) return;
  let t = crudo.replace(/\r\n/g, "\n");
  for (const [de, a] of pares) {
    if (t.split(de).length !== 2) {
      console.error(`[prep-native] ERROR: el parche del avatar no encaja en ${ruta}:\n${de}`);
      process.exit(1);
    }
    t = t.replace(de, () => a);
  }
  writeFileSync(ruta, t, "utf8");
  cambios.push(ruta);
}
const LN = join(ROOT, "node_modules", "@capacitor", "local-notifications");
const LN_KT = join(LN, "android", "src", "main", "kotlin", "com", "capacitorjs", "plugins", "localnotifications");
// Android: PNG en filesDir (sobrevive a cerrar la app y a reiniciar el móvil).
parchear(join(LN_KT, "LocalNotificationsPlugin.kt"), "gbh_avatar", [[
`    fun schedule(call: PluginCall) {
`,
`    fun schedule(call: PluginCall) {
        // GBH: avatar del paciente para los avisos
        try {
            val avatar = call.getString("avatar")
            if (!avatar.isNullOrEmpty()) {
                val bytes = android.util.Base64.decode(avatar, android.util.Base64.DEFAULT)
                java.io.File(context.filesDir, "gbh_avatar.png").writeBytes(bytes)
            }
        } catch (e: Exception) {
            com.getcapacitor.Logger.error("gbh_avatar", e)
        }
`]]);
parchear(join(LN_KT, "LocalNotification.kt"), "gbh_avatar", [[
`        largeIcon?.let {
`,
`        largeIcon?.let {
            if (it == "gbh_avatar") {
                return BitmapFactory.decodeFile(java.io.File(context.filesDir, "gbh_avatar.png").path)
            }
`]]);
// iOS: un PNG nuevo por aviso, porque el sistema MUEVE el fichero del adjunto.
parchear(join(LN, "ios", "Sources", "LocalNotificationsPlugin", "LocalNotificationsPlugin.swift"), "gbh-avatar", [[
`    @objc func schedule(_ call: CAPPluginCall) {
`,
`    @objc func schedule(_ call: CAPPluginCall) {
        // GBH: avatar del paciente para los avisos
        avatarGbh = Data(base64Encoded: call.getString("avatar") ?? "")
`], [
`    func makeAttachmentUrl(_ path: String) -> URL? {
`,
`    func makeAttachmentUrl(_ path: String) -> URL? {
        if path == "gbh-avatar" {
            guard let datos = avatarGbh, !datos.isEmpty else { return nil }
            let destino = FileManager.default.temporaryDirectory
                .appendingPathComponent("gbh-avatar-\\(UUID().uuidString).png")
            do { try datos.write(to: destino) } catch { return nil }
            return destino
        }
`], [
`public class LocalNotificationsPlugin: CAPPlugin, CAPBridgedPlugin {
`,
`public class LocalNotificationsPlugin: CAPPlugin, CAPBridgedPlugin {
    var avatarGbh: Data?
`]]);
log("avisos: el complemento guarda y pinta el avatar del paciente");

if (!existsSync(ANDROID) && !existsSync(PLIST)) {
  console.error("[prep-native] ERROR: no hay ni android/ ni ios/. ¿Falta `npx cap add`?");
  process.exit(1);
}

log(`version ${VERSION_NAME} (build ${BUILD_NUMBER})`);
log(cambios.length ? `ficheros tocados:\n  - ${cambios.join("\n  - ")}` : "nada que cambiar (ya estaba puesto)");
