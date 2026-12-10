// ─────────────────────────────────────────────────────────────────────────────
//  GBH Nutrición · Service Worker (PWA)
//  CACHE_VERSION se actualiza en CADA entrega de cambios al JSX.
//  Formato: gbh-vYYYY-MM-DD
// ─────────────────────────────────────────────────────────────────────────────
//  PUSH: retiradas (decisión del operador, 6-ago-2026). Aquí vivía el
//  importScripts del worker de OneSignal; se elimina junto con la
//  inicialización del SDK en App.jsx. Este worker ya solo hace caché/PWA.
//  No reintroducir sin decisión expresa.

const CACHE_VERSION = "gbh-v2026-12-04a";  // 12-04a: «desayuno sin huevo» en rechazados veta esa toma y no el huevo en todo el plan (PEND-2026-417); kéfir, té, uvas, gazpacho, hummus, crema de cacao y palomitas en la hoja; los fallos de la App se anotan en app_errores (PEND-2026-479). 12-03e: 12-03e: «¿Qué comiste?» suma «Lo de siempre» (lo de ayer y lo más repetido en esa toma, un toque), lee frases sin IA («2 huevos y una tostada» → alimentos de la hoja) y el escáner enseña Nutri-Score/NOVA con una receta GBH parecida si la nota es mala (anexo 10 de MAESTRO-2026-1685, por orden de Alejandro) · 12-03d: Progreso › 🎯 Objetivo dice cuándo llegarás («Llegarás a 75 kg hacia el 10 de enero», al ritmo de las 8 últimas semanas, con techo de 1 kg/semana); sin fecha si no hay ritmo hacia el objetivo, y «Pésate esta semana» si el último pesaje tiene más de 21 días (anexo 8 de MAESTRO-2026-1685, por orden de Alejandro) · 12-03c: la búsqueda por ingrediente lleva el mismo cribado: «¿Para qué comida?» (desayuno y merienda / comida y cena, con su cuenta), calorías por ración y orden por macros, de 24 en 24 (antes cortaba en 60) (anexo 6 de MAESTRO-2026-1685, por orden de Alejandro) · 12-03b: el botón «Recetario completo» y el aviso para cuentas gratis dicen lo que hay (más de 8.500 recetas, filtros por calorías y macros; decía «571, ordenadas por calorías») · 12-03a: 12-03a: Recetas › categorías: «🎯 Encuentra tu plato» filtra por calorías por ración (4 tramos con su cuenta) y ordena por kcal o por proteína, hidratos o grasa; barra de macros en cada tarjeta; la lista se pinta de 24 en 24 y baja sin las instrucciones, que se piden al abrir la receta (anexo 5 de MAESTRO-2026-1685, por orden de Alejandro) · 12-02c: el «sí» de la foto se guarda aunque ya se haya salido de Inicio (el tour retomado perdía sus textos de 📸) (MAESTRO-2026-1682) · 12-02b: el tour de las cuentas nuevas enseña el botón 📸 de Inicio (solo a quien lo tiene), las comidas con plato + guarnición o primero y segundo, «la cambié» con buscador, escáner 📷 y foto, y «Mis platos de fotos»; textos de guardar puestos al día («📖 Guardar», «Mi recetario») (MAESTRO-2026-1682) · 12-02a: Cambio de receta: en una comida «Plato + Guarnición» la guarnición se cambia por otra guarnición y el plato por otro plato (guarniciones encendidas, anexo 2 de MAESTRO-2026-1681, por orden de Alejandro) · 11-28e: el lector del escáner (ZXing en WebAssembly) va dentro de la app en vez de bajarse de un CDN (anexo 15 de MAESTRO-2026-1629) · 11-28d: la foto del plato y el escáner de código de barras dejan de apagarse en las apps de las tiendas (para su próxima versión; en la web no cambia nada; por orden de Alejandro, anexo 13 de MAESTRO-2026-1629) · 11-28c: «📸 Mis platos de fotos» en Recetas, aparte de las recetas guardadas (no entran en el plan); ⭐ «La quiero como receta» y «Quitar» (por orden de Alejandro, anexo 11 de MAESTRO-2026-1629) · 11-28b: la foto desde Inicio enseña una ficha (nombre editable, kcal, macros y alimentos) y un botón por comida de hoy para sustituirla; «Solo guardarlo en Mis platos» (por orden de Alejandro, anexo 10 de MAESTRO-2026-1629) · 11-28a: el botón 📸 de Inicio vuelve a preguntar al entrar en Inicio (si al abrir la app aún no había sesión, no salía nunca) · 11-26e: el permiso de la foto, en tono cercano («¿Te ayudamos a descifrar tu plato?»), con lo mismo dentro (por orden de Alejandro, anexo 6 de MAESTRO-2026-1629) · 11-26d: la foto aprende: permiso nuevo (se guarda el resultado en texto, nunca la foto), al guardar se avisa al servidor de lo corregido y «📸 Mis platos» repite un plato sin otra foto; política de privacidad v6 con la sección 2.6 (anexo 5 de MAESTRO-2026-1629, por orden de Alejandro) · 11-26c: botón grande «📸 Hazle una foto a tu plato» en Inicio, debajo de las comidas: abre la comida de esa hora con la cámara ya puesta y, al guardar, la marca como «la cambié» (por orden de Alejandro, anexo 4 de MAESTRO-2026-1629) · 11-26b: «¿Qué comiste?» calcula con una foto del plato (📸, solo en la web y, de momento, solo en cuentas de administración): la foto va a Anthropic (Claude), que dice qué alimentos de la tabla hay y cuántos gramos; las kcal salen de nuestra tabla, todo se marca «estimado» y se corrige antes de guardar; la primera vez pide permiso; la foto no se guarda (MAESTRO-2026-1629, por orden de Alejandro) · 11-26a: «¿Qué comiste?» escanea el código de barras de un producto envasado (📷 junto al buscador, solo en la web; también se puede teclear el número): kcal y macros de Open Food Facts por los gramos que pongas (MAESTRO-2026-1627, por orden de Alejandro) · 11-18a: la app guarda de dónde llega cada alta nueva (?from= en el enlace; el enlace de invitación lleva ?from=ref), una vez por cuenta y solo en cuentas de menos de 7 días (B de wiki/inversiones-2026-11.md, por orden de Alejandro) · 11-11b: compra de Apple del Estándar en la app de iOS (en la web, inerte) y política de privacidad v5 con Apple (PEND-2026-319, MAESTRO-2026-1246). 11-11a: «Fuentes científicas» se abre por encima de la ficha de perfil (desde «Tú» salía debajo y parecía que el botón no hacía nada; Apple 2.1(a), revisión de la 111). 11-10a: la app abre más ligera: las gráficas, el ciclo, la cafeína y la creatina se cargan aparte; los ficheros con huella se guardan para siempre y no se vuelven a pedir; el panel de administración se abre con la sesión de su cuenta y ya no lleva un PIN dentro; las lecturas sin respuesta se cortan a los 20 s; si un cambio no se puede guardar, la app lo dice (MAESTRO-2026-1234, por orden de Alejandro) · 11-07a: App Store (rechazo del 4-nov): en iOS el Estándar se ve como gratis, sin semana de prueba, sin código de invitación ni referidos, y el Premium 1:1 sigue entero; pantalla «📚 Fuentes científicas» con enlace a cada fuente (1.4.1), abierta desde Tú y desde cada recomendación · 11-03c: «¿Qué comiste?» suma 30 alimentos que el recetario ya sabía leer: mozzarella, cottage, requesón y otros quesos, yogur vegetal, tomate frito, hojaldre, muslo sin piel, brócoli, papaya, proteína en polvo, ricotta…; nutriIng.js regenerado (MAESTRO-2026-1128, por orden de Alejandro) · 11-03b: «¿Qué comiste?» lee los alimentos como el recetario: guisantes, maíz, wraps y caldo con su valor de verdad, la mayonesa light con su nombre, el bote de legumbre en crudo, y pechuga, leches semi y desnatada, yogur natural, queso en lonchas, atún en aceite y bebidas vegetales con entrada propia; nutriIng.js regenerado (MAESTRO-2026-1126, por orden de Alejandro) · 11-03a: Cambio de receta: quien rechaza «guisantes» tampoco recibe una receta con «guisante» (MAESTRO-2026-1119, por orden de Alejandro) · 11-01b: Lista de la compra: cacahuetes enteros, falafel y sirope de agave con canónico y precio propios; _CANON y _PRECIOS_ING regenerados (MAESTRO-2026-1074, por orden de Alejandro) · 10-31b: La bebida vegetal se compra en brick de 1 L, como la leche (anexo de MAESTRO-2026-1042, por orden de Alejandro) · 10-31a: Lista de la compra sin fusiones: harina de garbanzo, leche de coco o pechuga de pavo ya no salen como harina de trigo, leche o pollo; _CANON y _PRECIOS_ING regenerados (MAESTRO-2026-1042, por orden de Alejandro) · 10-28a: El perfil se busca con el correo codificado: un «+» ya no rompe la entrada (Apple 2.1(a), cuenta demo) · 10-27a: Pliegues en casa: una medida por pliegue, sin doble toma (MAESTRO-2026-1020, por orden de Alejandro) · 10-18d: Bo: la fila «consulta» cita el tutorial B7 de hoy y _BO_SENSIBLE es el SENSIBLE_RE de la 330 (PEND-2026-330). Antes 10-18c: «fruta» en _RECH_EXP (PEND-2026-363)
const APP_SHELL = ["/", "/index.html", "/manifest.json"];

// ── Install: precachea el app shell y activa la versión nueva de inmediato ─────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      cache.addAll(APP_SHELL).catch(() => {})
    )
  );
  self.skipWaiting();
});

// ── Mensaje desde la app: forzar activación de la versión en espera ────────────
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// ── Activate: borra cachés viejas, toma control y AVISA a las pestañas ─────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
      .then(() =>
        // Avisar a todas las pestañas abiertas de que hay versión nueva activa,
        // para que recarguen una sola vez y carguen el JS nuevo.
        self.clients.matchAll({ type: "window" }).then((clients) => {
          clients.forEach((client) =>
            client.postMessage({ type: "SW_UPDATED", version: CACHE_VERSION })
          );
        })
      )
  );
});

// ── Fetch ──────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // 1) Nunca tocar escrituras (POST/PATCH/DELETE → Supabase, cola offline).
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // 2) Dejar pasar TODO lo que no sea de nuestro propio origen
  //    (Supabase, fuentes de Google, etc.) sin cachear ni interceptar.
  if (url.origin !== self.location.origin) return;

  // 3) Navegación / HTML → network-first: si hay red, sirve la versión más reciente.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() =>
          caches.match(req).then((r) => r || caches.match("/index.html"))
        )
    );
    return;
  }

  // 3b) /assets/ de Vite: el nombre lleva la huella del contenido, así que un fichero con ese nombre
  //     no cambia NUNCA → cache-first (MAESTRO-2026-1234). Antes era network-first y cada apertura
  //     volvía a pedir 1,7 MB. Una versión nueva trae nombres nuevos (los pide el index.html, que
  //     sigue siendo network-first) y el activate de su worker borra las cachés viejas.
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }))
    );
    return;
  }

  // 4) Bundles JS/CSS con hash en el nombre (Vite) → network-first.
  //    Esto garantiza que SIEMPRE se descargue el código más reciente cuando
  //    hay conexión, evitando que un bundle viejo cacheado se sirva para siempre.
  //    El hash en el nombre hace que sea seguro (cada versión tiene su propio
  //    archivo), pero network-first añade una capa extra de frescura.
  const esBundle = /\.(js|css)$/.test(url.pathname);
  if (esBundle) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // 5) Resto de estáticos del propio origen (imágenes, fuentes, iconos) →
  //    cache-first con relleno en segundo plano.
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
    })
  );
});
