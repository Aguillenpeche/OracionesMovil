import { episodio as validarEpisodio } from './copias.js'

// Es independiente del historial. Cerrar la barra no borra el punto de escucha
// y haber escuchado algo en el pasado no basta para volver a abrir la barra.
export function recuperarAudio(datos) {
  try {
    if (!datos || !Number.isSafeInteger(datos.segundo) || datos.segundo < 0) return null
    const e = validarEpisodio(datos.e.id, datos.e)
    const duracion = Number.isFinite(datos.duracion) && datos.duracion > 0
      ? datos.duracion
      : e.duracion
    if (duracion && datos.segundo >= duracion) return null
    return { e, segundo: datos.segundo, duracion }
  } catch {
    return null
  }
}

// En un cierre brusco puede no haber un último evento de pausa o de salida.
// Se guarda localmente durante la escucha, una sola vez por segundo de audio.
export function memoriaAudio(inicial, escribir) {
  let anterior = inicial
  function registrar(e, tiempo, duracion) {
    if (!e || !Number.isFinite(tiempo) || tiempo < 0) return
    const segundo = Math.floor(tiempo)
    const previa = anterior?.e.id === e.id ? anterior.duracion : e.duracion
    const total = Number.isFinite(duracion) && duracion > 0 ? duracion : previa
    if (total && segundo >= total) return
    if (anterior?.e.id === e.id && anterior.segundo === segundo && anterior.duracion === total) return
    const datos = { e, segundo, duracion: total }
    if (escribir('reproductor', datos)) anterior = datos
  }
  function quitar() {
    if (escribir('reproductor', null)) anterior = null
  }
  return { registrar, quitar }
}
