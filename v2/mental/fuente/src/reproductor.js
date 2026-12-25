import { fechaLarga } from './canales.js'

const tituloPalabra = /^(.+?)\s+[-–—]\s+((?:Mateo|Marcos|Lucas|Juan) \d+,\s*\d+(?:[-–]\d+)?(?:\.\s+\d+[-–]\d+)*)\.\s+(\S.*)$/u

export function cabeceraAudio(episodio) {
  const partes = episodio.canal === 'palabra' && tituloPalabra.exec(episodio.titulo)
  if (partes) return { titulo: partes[3], referencia: partes[2], detalle: partes[1] + ' · ' + partes[2] }
  return {
    titulo: episodio.titulo,
    detalle: episodio.fecha ? fechaLarga(episodio.fecha, true) : '',
  }
}

export function segundoEnAro(x, y, duracion) {
  const vuelta = Math.atan2(x, -y) / (2 * Math.PI)
  return Math.round((vuelta < 0 ? vuelta + 1 : vuelta) * Math.floor(duracion))
}

export function estadoPista(episodio, reproductor) {
  const actual = reproductor.episodio?.id === episodio.id
  const duracion = Math.max(0, (actual && reproductor.duracion) || episodio.duracion || 0)
  const tiempo = actual ? reproductor.posicion : reproductor.progreso[episodio.id] || 0
  return {
    duracion,
    posicion: Math.min(duracion || Infinity, Math.max(0, tiempo)),
    estado: actual ? reproductor.estado : 'pausa',
    activo: actual && reproductor.activo,
  }
}

export function etiquetaVelocidad(velocidad) {
  return String(velocidad).replace('.', ',') + '×'
}
