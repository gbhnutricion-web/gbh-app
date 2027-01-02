// ─────────────────────────────────────────────────────────────────────────────
//  GBH Nutrición · Service Worker (PWA)
//  CACHE_VERSION se actualiza en CADA entrega de cambios al JSX.
//  Formato: gbh-vYYYY-MM-DD
// ─────────────────────────────────────────────────────────────────────────────
//  PUSH: retiradas (decisión del operador, 6-ago-2026). Aquí vivía el
//  importScripts del worker de OneSignal; se elimina junto con la
//  inicialización del SDK en App.jsx. Este worker ya solo hace caché/PWA.
//  No reintroducir sin decisión expresa.

// 27a: la app entera en alemán (idioma del móvil, bandera en Tú o ?lang=de); español e inglés no descargan nada nuevo.
const CACHE_VERSION = "gbh-v2027-01-02a";  // 01-01c: alta y guía con Bo en 3D a pantalla completa, dibujos propios en 3D en lugar de los emojis, programación, semáforo y duelo en 3D, fuentes al final de Tú y fuera el lector de código de barras. 01-01b: la primera apertura sale también en sueco, finés e italiano si el móvil está en ese idioma. 01-01a: política de privacidad versión 8 (también según la zona horaria), página /baja/ e idioma guardado en el alta. 12-31c: tarifa, socios y federaciones de gimnasio con precio propio, QR y cartel; recetas en unidades americanas. 12-30r: buscador de país bajo las federaciones y logo de Suiza. 12-29b: Haltero en Progreso, ranking Sinclair, botones del plato y Siguiente en duelos · 12-29a: fuera de los 10 primeros el ranking enseña «+10», no el puesto exacto. 12-28b: favoritas y descartadas por ID y nombre; aviso de versión nueva en las tiendas. 12-28a: «¡Seguimos!» en el duelo y escarcha de Témpano que no se borra. 12-27h: recuento de recetas sumado por la base, recetario guardado 24 h en el dispositivo y espera extra si el menú tarda más de 75 s. 12-27g: editor de Bo nuevo (Bo en el centro, partes en arco, conjuntos en galería por temáticas). 12-27f: «Duelo de Ovejas» sustituye a todos los juegos; «Jugar» (⚔️) abre el selector de héroe. 12-27e: la app entera en francés. 12-27d: X para quitar el bocadillo de Bo en Inicio. 12-27c: el primer dibujo de Bo sale ya colocado. 12-27b: seis conjuntos nuevos de héroes y villanos propios de GBH para la oveja, abiertos a todos. 12-26j: avisos con Bo centrados; el de registro se retira si el día ya está hecho y el de racha pregunta al servidor antes de gastar escudo o gemas. 12-26i: fuera el espejo del día; la semana pasada es una escena de Bo y los avisos llevan su oveja. 12-26h: el aviso de PIN bloqueado dice los minutos que faltan. 12-26g: los avisos del móvil llevan la cara de la oveja de cada paciente. 12-26f: Bo articulado en toda la app, escenas de racha, misiones, cofre y nivel con el avatar de cada paciente, sonidos nuevos. 12-26e: volumen — Bo gira con el dedo, cofres y medallas en 3D; sin desenfoques de fondo. 12-26d: el peso objetivo lleva plazo, con su ritmo por semana y corrección; portada con tres colores. 12-26c: ese enlace pasa a ser el tercer botón. 12-26b: la portada enlaza a la web del servicio. 12-26a: el lema en inglés pasa a Growth Builds Habits. 12-25g: en inglés la marca es GBH Nutrition con su lema. 12-25b: las cantidades escritas como rango (100-150 g, 1 o 2 huevos) se leen por el punto medio en el precio y la lista de la compra. 12-25a: 12-24h: el atrás del móvil cierra la ventana o vuelve a la pantalla anterior en vez de salir de la app, y toda pantalla tiene salida a la vista. 12-24g: objetivo desfasado (aviso y renovacion guiada). 12-24e: aviso de peso para estándar (propone cambiar las calorías al preparar la semana) y consejos del carnero, uno al día y cada uno una sola vez. 12-24d: alta y tutorial más cortos (una cosa cada vez), página de gimnasios con día de ejemplo y «¿cuántas veces entrenas a la semana?» en lugar de las categorías de actividad. 12-24c: ranking por gimnasio (pestañas Global y Mi gimnasio en Progreso). 12-24b: páginas de gimnasios (/gimnasios y /g/) en fondo oscuro, sin el marco blanco. 12-24a: tarifa Estándar de 9,99 €/mes o 79,99 €/año para altas nuevas. 12-23a: gimnasios (página /gimnasios, invitación nominal gratis, pestaña Afiliados, código de socio en el alta y en el perfil), aviso contra el doble pago Stripe/tienda y responsable de datos UE/RU en legal.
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
