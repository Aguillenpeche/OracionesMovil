// Solo los archivos propios entran en la caché. Los audios y el directorio
// de pódcast se piden siempre al proveedor.
const base = self.registration.scope
const prefijo = 'oracion-mental-pruebas:' + base + ':'
const nombre = prefijo + '7b97050cc3e393ce'
const archivos = ["index.html","manifest.webmanifest","manrope.woff2","recursos/index-BUJmBua9.js","simbolo.svg","verde-180.png","verde-192.png","verde-512.png","verde-maskable-512.png"].map((ruta) => new URL(ruta, base).href)
const portadas = new Set([].map((ruta) => new URL(ruta, base).href))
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
