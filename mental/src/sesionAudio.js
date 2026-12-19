// Cada sesión pertenece a un único reproductor. Abrir la app no reserva el audio.
export function crearSesion(entorno) {
  let sesion = null
  let propia = false
  let interrumpida = false

  function informar(estado) {
    try {
      if (entorno.mediaSession) entorno.mediaSession.playbackState = estado
    } catch {}
  }

  function preparar() {
    interrumpida = false
    if (sesion) return
    try {
      const actual = entorno.audioSession
      if (!actual) return
      if (actual.type === 'auto') {
        actual.type = 'playback'
        propia = true
      }
      sesion = actual
    } catch {}
  }

  function sonando() {
    interrumpida = false
    informar('playing')
  }

  function liberar(estado = 'paused') {
    const anterior = sesion
    sesion = null
    interrumpida = false
    try {
      if (propia && anterior?.type === 'playback') anterior.type = 'auto'
    } catch {}
    propia = false
    informar(estado)
  }

  function pausaExterna() {
    // Solo una interrupción identificada por el sistema permite recuperar el audio.
    // Una pausa normal o la desconexión de los auriculares se respetan.
    if (sesion?.state === 'interrupted') {
      interrumpida = true
      informar('paused')
    } else liberar()
  }

  function escuchar(audio, reanudar) {
    function cambio() {
      if (!interrumpida || sesion?.state !== 'active') return
      interrumpida = false
      // WebKit suele reanudar el elemento por su cuenta. Si sigue pausado,
      // permitir un único intento sin volver a cargar la pista ni moverla.
      if (audio.paused && !audio.ended && !audio.error && audio.getAttribute('src')) reanudar()
    }
    try {
      const actual = entorno.audioSession
      actual?.addEventListener?.('statechange', cambio)
      return () => actual?.removeEventListener?.('statechange', cambio)
    } catch {
      return () => {}
    }
  }

  return { preparar, sonando, liberar, pausaExterna, escuchar }
}
