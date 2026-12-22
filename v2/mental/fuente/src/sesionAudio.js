// Cada sesión pertenece a un único reproductor. Abrir la app no reserva el audio.
export function crearSesion(entorno) {
  let sesion = null
  let propia = false
  let interrumpida = false
  let reproduciendo = false
  let espera = null

  function cancelarEspera() {
    clearTimeout(espera)
    espera = null
  }

  function informar(estado) {
    try {
      if (entorno.mediaSession) entorno.mediaSession.playbackState = estado
    } catch {}
  }

  function preparar() {
    cancelarEspera()
    reproduciendo = false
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
    cancelarEspera()
    reproduciendo = true
    interrumpida = false
    informar('playing')
  }

  function liberar(estado = 'paused') {
    cancelarEspera()
    reproduciendo = false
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
    if (!sesion || !reproduciendo) return liberar()
    informar('paused')
    cancelarEspera()
    if (sesion.state === 'interrupted' || interrumpida) interrumpida = true
    else {
      // La pausa del elemento y el aviso de interrupción son eventos distintos.
      // Si llegan en orden inverso, esperar brevemente el segundo. El plazo
      // solo libera la sesión, nunca inicia la reproducción.
      espera = setTimeout(() => liberar(), 750)
    }
  }

  function escuchar(audio, reanudar) {
    function cambio() {
      if (!sesion || !reproduciendo) return
      if (sesion.state === 'interrupted' && (espera !== null || audio.paused)) {
        cancelarEspera()
        interrumpida = true
        return
      }
      if (!interrumpida || sesion.state !== 'active') return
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
