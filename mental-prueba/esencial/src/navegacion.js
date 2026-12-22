// La navegación de la app es local. Un único marcador permite usar el botón
// Atrás del navegador, sin escribir una entrada por pestaña ni por reproducción.
export function crearRetroceso(historial) {
  let liberando = false
  const etiqueta = 'oracion-mental-esencial:volver'
  function sincronizar(inicio) {
    if (!historial || liberando) return
    try {
      const dentro = historial.state?.app === etiqueta
      if (!inicio && !dentro) historial.pushState({ app: etiqueta }, '')
      if (inicio && dentro) {
        liberando = true
        historial.back()
      }
    } catch {
      // WebKit puede limitar el historial. Ninguna acción de la interfaz
      // depende de que pushState funcione ni de que llegue popstate.
      liberando = false
    }
  }
  function retroceso(inicio, volver) {
    if (!historial) return
    if (liberando) {
      liberando = false
      sincronizar(inicio)
      return
    }
    if (!inicio) volver()
  }
  return { sincronizar, retroceso }
}

export function entrar(pila, actual, destino, y) {
  // Pasar de Mi nota al reproductor y volver no debe acumular copias
  // de las mismas vistas. La primera entrada conserva la lista de origen.
  const nueva = pila.filter((p) => p.vista !== destino.vista || p.id !== destino.id)
  nueva.push({ ...actual, y })
  return nueva
}
export function sinReproductor(pila) {
  return pila.filter((v) => v.vista !== 'player')
}

export { indicadorLista } from './medidaLista.js'
