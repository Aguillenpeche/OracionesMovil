import { porId } from './especiales.js'
import { crearHistorial } from './historial.js'
import { autor, dia, fechaLocal } from './canales.js'

export const historial = crearHistorial('oracion-mental-esencial:v1')
export function resumen(datos) {
  const n = Object.keys(datos.notas).length,
    f = Object.keys(datos.favoritas).length
  return n + (n === 1 ? ' nota' : ' notas') + ' · ' + f + (f === 1 ? ' favorita' : ' favoritas')
}
export function guardarCopia(tipo, datos) {
  return historial.guardar(tipo, JSON.stringify(datos), resumen(datos))
}
function verificar(condicion) {
  if (!condicion) throw Error('La copia contiene datos incorrectos.')
}
function mapa(objeto, convertir) {
  verificar(objeto && typeof objeto === 'object' && !Array.isArray(objeto))
  return Object.fromEntries(Object.entries(objeto).map(([id, fila]) => [id, convertir(id, fila)]))
}
export function episodio(id, e) {
  if (e.canal === 'especial') {
    // Solo se permiten las publicaciones conocidas. Recuperar la referencia
    // del catálogo en lugar de confiar en URLs almacenadas en el archivo.
    const original = porId.get(id)
    verificar(original && e.id === id)
    return original
  }
  const c = autor(e.canal)
  const [canal, num] = id.split('-')
  verificar(c && c.id === canal && /^\d+$/.test(num) && id === canal + '-' + num && id === e.id)
  const u = new URL(e.audio)
  verificar(u.protocol === 'https:' && u.host === c.host && !u.username && !u.password)
  verificar(
    typeof e.titulo === 'string' &&
      e.titulo.length &&
      Array.isArray(e.temas) &&
      e.temas.every((t) => typeof t === 'string'),
  )
  verificar(
    typeof e.fecha === 'string' &&
      fechaLocal(dia(e.fecha)) === e.fecha &&
      Number.isFinite(e.duracion) &&
      e.duracion >= 0,
  )
  return {
    id,
    canal,
    fecha: e.fecha,
    titulo: e.titulo,
    duracion: e.duracion,
    audio: u.href,
    origen: 'https://podcasts.apple.com/es/podcast/id' + c.coleccion + '?i=' + num,
    temas: e.temas,
  }
}
export function validarCopia(d) {
  const { letra, tema } = d.aspecto
  verificar([0, 1, 2].includes(letra) && [0, 1, 2, 3].includes(tema))
  const aspecto = { letra, tema }
  const { tamano, justificado, linea } = d.aspecto
  if (tamano !== undefined) {
    verificar(Number.isInteger(tamano) && tamano >= 18 && tamano <= 31)
    aspecto.tamano = tamano
  }
  if (justificado !== undefined) {
    verificar(typeof justificado === 'boolean')
    aspecto.justificado = justificado
  }
  if (linea !== undefined) {
    verificar([1.45, 1.62, 1.85].includes(linea))
    aspecto.linea = linea
  }
  const favoritas = mapa(d.favoritas, episodio)
  const notas = mapa(d.notas, (id, n) => {
    verificar(typeof n.texto === 'string' && Number.isSafeInteger(n.cuando) && n.cuando > 0)
    return { e: episodio(id, n.e), texto: n.texto, cuando: n.cuando }
  })
  return { notas, favoritas, aspecto }
}

// Se escribe primero una copia de seguridad. Si no queda espacio para el
// conjunto completo, se vuelven a poner los tres valores originales.
export function reemplazar(almacen, prefijo, datos) {
  const cambios = Object.entries(validarCopia(datos)).map(([k, v]) => [
    prefijo + k,
    JSON.stringify(v),
    almacen.getItem(prefijo + k),
  ])
  const escritos = []
  try {
    for (const fila of cambios) {
      almacen.setItem(fila[0], fila[1])
      escritos.push(fila)
    }
  } catch (error) {
    for (const [k, , anterior] of escritos.reverse()) {
      if (anterior === null) almacen.removeItem(k)
      else almacen.setItem(k, anterior)
    }
    throw error
  }
}
