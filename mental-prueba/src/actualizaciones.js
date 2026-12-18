// Una solicitud caducada nunca deja un diálogo bloqueado ni recarga la página.
export function consultar(servicio, datos, espera = 5500) {
  if (!servicio) return Promise.resolve(null)
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel()
    function terminar(respuesta) {
      clearTimeout(limite)
      port1.close()
      resolve(respuesta)
    }
    const limite = setTimeout(() => terminar(null), espera)
    port1.onmessage = (evento) => terminar(evento.data)
    port1.onmessageerror = () => terminar(null)
    try {
      servicio.postMessage(datos, [port2])
    } catch {
      terminar(null)
    }
  })
}

// No consultar reg.waiting al volver de segundo plano. La versión descargada
// y la que se está usando son independientes, igual que en Libro de Oraciones.
export function vigilar(registro, ofrecer) {
  if (!registro) return () => {}
  const sw = navigator.serviceWorker
  let ofrecida = false,
    cerrado = false,
    interaccion = false
  const ocupada = () =>
    cerrado ||
    ofrecida ||
    interaccion ||
    document.hidden ||
    document.querySelector('dialog[open], [data-en-uso]') ||
    document.activeElement?.matches('input,textarea,[contenteditable=true]')
  async function comprobar() {
    const servicio = registro.active
    if (!servicio || ocupada()) return
    const datos = await consultar(servicio, { tipo: 'consultar-version' })
    if (!datos?.version || servicio !== registro.active || ocupada()) return
    ofrecida = true
    ofrecer(async () => {
      if (registro.active !== servicio) return false
      const r = await consultar(servicio, { tipo: 'instalar-version', version: datos.version })
      return r?.ok === true
    })
  }
  function buscar() {
    if (document.hidden || cerrado || ofrecida) return
    void comprobar()
    if (navigator.onLine && !registro.installing) registro.update().catch(() => {})
  }
  function volver() {
    if (document.hidden) return
    interaccion = false
    buscar()
  }
  const actividad = () => {
    interaccion = true
  }
  const eventos = ['pointerdown', 'keydown', 'input', 'wheel']
  eventos.forEach((tipo) => window.addEventListener(tipo, actividad, true))
  document.addEventListener('visibilitychange', volver)
  sw.addEventListener('controllerchange', comprobar)
  window.addEventListener('online', buscar)
  buscar()
  return () => {
    cerrado = true
    eventos.forEach((tipo) => window.removeEventListener(tipo, actividad, true))
    document.removeEventListener('visibilitychange', volver)
    sw.removeEventListener('controllerchange', comprobar)
    window.removeEventListener('online', buscar)
  }
}
