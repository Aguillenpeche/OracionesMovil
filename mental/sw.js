// Esta caché solo cubre la interfaz, las ilustraciones y el índice inicial.
// Los audios y la búsqueda en el directorio quedan fuera del service worker.
const base = self.registration.scope
const prefijo = 'oracion-mental:' + base + ':'
const nombre = prefijo + '53db5cd03ff5e267'
const archivos = ["colinas.svg","icono-180.png","icono-192.png","icono-512.png","index.html","lago.svg","manifest.webmanifest","manrope.woff2","recursos/index-9y1KbJAQ.css","recursos/index-MVpb4Pec.js","simbolo.svg"].map((ruta) => new URL(ruta, base).href)
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(nombre)
      await cache.addAll(archivos.map((href) => new Request(href, { cache: 'reload' })))
    })(),
  )
})
self.addEventListener('message', (e) => {
  if (e.data === 'activar') e.waitUntil(self.skipWaiting())
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefijo) && k !== nombre) await caches.delete(k)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(base)) return
  const url = new URL(req.url)
  url.search = ''
  url.hash = ''
  const href = url.href === base ? base + 'index.html' : url.href
  if (!archivos.includes(href)) return
  event.respondWith(caches.open(nombre).then(async (cache) => (await cache.match(href)) || fetch(req)))
})
