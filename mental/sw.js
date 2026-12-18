// Solo los archivos propios entran en la caché. Los audios y el directorio
// de pódcast se piden siempre al proveedor.
const base = self.registration.scope
const prefijo = 'oracion-mental:' + base + ':'
const nombre = prefijo + '08c71482a766767d'
const archivos = ["colinas.svg","index.html","iphone-180.png","iphone-192.png","iphone-512.png","iphone-maskable-512.png","lago.svg","manifest.webmanifest","manrope.woff2","recursos/index-YIff4kVJ.js","simbolo.svg"].map((ruta) => new URL(ruta, base).href)
const portadas = new Set(["arranque/logo-1125x2001.png","arranque/logo-1125x2436.png","arranque/logo-1136x640.png","arranque/logo-1170x2532.png","arranque/logo-1179x2556.png","arranque/logo-1206x2622.png","arranque/logo-1242x2208.png","arranque/logo-1242x2688.png","arranque/logo-1260x2736.png","arranque/logo-1284x2778.png","arranque/logo-1290x2796.png","arranque/logo-1320x2868.png","arranque/logo-1334x750.png","arranque/logo-1488x2266.png","arranque/logo-1536x2048.png","arranque/logo-1620x2160.png","arranque/logo-1624x750.png","arranque/logo-1640x2360.png","arranque/logo-1668x2224.png","arranque/logo-1668x2388.png","arranque/logo-1668x2420.png","arranque/logo-1792x828.png","arranque/logo-2001x1125.png","arranque/logo-2048x1536.png","arranque/logo-2048x2732.png","arranque/logo-2064x2752.png","arranque/logo-2079x960.png","arranque/logo-2082x960.png","arranque/logo-2160x1620.png","arranque/logo-2208x1242.png","arranque/logo-2224x1668.png","arranque/logo-2266x1488.png","arranque/logo-2360x1640.png","arranque/logo-2388x1668.png","arranque/logo-2420x1668.png","arranque/logo-2436x1125.png","arranque/logo-2532x1170.png","arranque/logo-2556x1179.png","arranque/logo-2622x1206.png","arranque/logo-2688x1242.png","arranque/logo-2732x2048.png","arranque/logo-2736x1260.png","arranque/logo-2752x2064.png","arranque/logo-2778x1284.png","arranque/logo-2796x1290.png","arranque/logo-2868x1320.png","arranque/logo-640x1136.png","arranque/logo-750x1334.png","arranque/logo-750x1624.png","arranque/logo-828x1792.png","arranque/logo-960x2079.png","arranque/logo-960x2082.png"].map((ruta) => new URL(ruta, base).href))
const versiones = gestionarVersiones(prefijo, nombre, archivos)
async function instalar() {
  const cache = await caches.open(nombre)
  await cache.addAll(archivos.map((href) => new Request(href, { cache: 'reload' })))
  // La primera versión solo sabe aceptar una actualización que esté en espera.
  // Las siguientes pueden activar el servicio conservando la interfaz elegida.
  const antigua = self.registration.active && !(await caches.keys()).includes(prefijo + 'seleccion')
  if (!antigua) await self.skipWaiting()
}
self.addEventListener('install', (e) => e.waitUntil(instalar()))
self.addEventListener('message', (e) => {
  if (e.data === 'activar') return e.waitUntil(self.skipWaiting())
  versiones.mensaje(e)
})
self.addEventListener('activate', (e) => e.waitUntil(versiones.activar()))
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || !req.url.startsWith(base)) return
  const url = new URL(req.url)
  url.search = ''
  url.hash = ''
  const href = url.href === base ? base + 'index.html' : url.href
  if (portadas.has(href)) {
    e.respondWith(servirPortada(req, href))
    return
  }
  if (!archivos.includes(href) && !href.startsWith(base + 'recursos/')) return
  e.respondWith(
    (async () => {
      try {
        const actual = await versiones.elegida()
        const guardado = await (await caches.open(actual.nombre)).match(href)
        if (guardado) return guardado
      } catch {
        /* Si el dispositivo ha vaciado la caché queda la red. */
      }
      return fetch(req)
    })(),
  )
})

// Los PNG de lanzamiento se guardan bajo demanda y nunca condicionan
// la activación del paquete, ni siquiera si el dispositivo está sin espacio.
async function servirPortada(req, href) {
  let cache
  try {
    const actual = await versiones.elegida()
    cache = await caches.open(actual.nombre)
    const guardada = await cache.match(href)
    if (guardada) return guardada
  } catch {}
  const respuesta = await fetch(req)
  if (cache && respuesta.ok && respuesta.headers.get('content-type')?.startsWith('image/png')) {
    try {
      await cache.put(href, respuesta.clone())
    } catch {}
  }
  return respuesta
}

// El navegador puede activar un servicio nuevo en cuanto se cierran las ventanas.
// La versión que se abre se elige aparte, también tras cerrar la app o reiniciar iOS.
function gestionarVersiones(prefijo, nombre, archivos, lector = '') {
  const publicada = { nombre, archivos, lector }
  const registro = prefijo + 'seleccion'
  const clave = self.registration.scope + '__version-local__'
  let seleccion

  async function guardar(version) {
    const cache = await caches.open(registro)
    await cache.put(clave, new Response(JSON.stringify(version)))
    seleccion = Promise.resolve(version)
    return version
  }

  async function leer() {
    const cache = await caches.open(registro)
    const guardada = await cache.match(clave)
    if (guardada) {
      const datos = await guardada.json().catch(() => null)
      if (
        datos?.nombre?.startsWith(prefijo) &&
        Array.isArray(datos.archivos) &&
        (await caches.keys()).includes(datos.nombre)
      )
        return datos
    }
    // Primer uso o almacenamiento eliminado por el dispositivo.
    return guardar(publicada)
  }

  function elegida() {
    if (!seleccion)
      seleccion = leer().catch((error) => {
        seleccion = null
        throw error
      })
    return seleccion
  }

  async function activar() {
    const anterior = await elegida()
    const conservar = [registro, nombre, lector, anterior.nombre, anterior.lector]
    const obsoletas = (await caches.keys()).filter(
      (k) => k.startsWith(prefijo) && !conservar.includes(k),
    )
    await Promise.all(obsoletas.map((k) => caches.delete(k)))
    await self.clients.claim()
  }

  async function completa(version) {
    const cache = await caches.open(version.nombre)
    const disponibles = new Set((await cache.keys()).map((r) => r.url))
    return version.archivos.every((url) => disponibles.has(url))
  }

  async function responder(datos) {
    const actual = await elegida()
    if (datos.tipo === 'instalar-version') {
      // Una confirmación pendiente no autoriza otra publicación posterior.
      if (datos.version !== nombre || !(await completa(publicada))) return { ok: false }
      await guardar(publicada)
      return { ok: true }
    }
    if (actual.nombre !== nombre && (await completa(publicada))) return { version: nombre }
    return {}
  }

  function mensaje(e) {
    if (!['consultar-version', 'instalar-version'].includes(e.data?.tipo) || !e.ports[0]) return false
    e.waitUntil(
      responder(e.data)
        .catch(() => ({ ok: false }))
        .then((datos) => e.ports[0].postMessage(datos)),
    )
    return true
  }
  return { activar, elegida, completa, mensaje }
}
