import { useState, useCallback, useEffect, useRef } from 'react'
import { canales, combinar, hoy, leerCanal } from './canales'
import inicial from './inicial.json'

export const prefijo = 'oracion-mental-v2:datos:'
export function leer(k, defecto) {
  try {
    return JSON.parse(localStorage.getItem(prefijo + k)) ?? defecto
  } catch {
    return defecto
  }
}
export function guardar(k, v) {
  try {
    localStorage.setItem(prefijo + k, JSON.stringify(v))
    return true
  } catch {
    // Dejar sitio a la nota o favorito antes de renunciar a guardarlo.
    if (k !== 'catalogo') {
      try {
        localStorage.removeItem(prefijo + 'catalogo')
        localStorage.setItem(prefijo + k, JSON.stringify(v))
        return true
      } catch {}
    }
    window.dispatchEvent(new Event('falloAlGuardar'))
    return false
  }
}
export function useDatos(nombre, inicial) {
  const [valor, pon] = useState(() => leer(nombre, inicial))
  const actual = useRef(valor)
  const cambiar = useCallback(
    (nuevo) => {
      actual.current = typeof nuevo === 'function' ? nuevo(actual.current) : nuevo
      pon(actual.current)
      return guardar(nombre, actual.current)
    },
    [nombre],
  )
  // Al restaurar, los tres campos ya se han escrito y comprobado juntos.
  function adoptar(dato) {
    actual.current = dato
    pon(dato)
  }
  return [valor, cambiar, adoptar]
}
export function useCatalogo() {
  const [lista, poner] = useState(() => combinar(leer('catalogo', []), inicial))
  const [fecha, ponerFecha] = useState(hoy)
  const [pendiente, cargando] = useState(false)
  const [fallos, fallar] = useState([])
  const ocupado = useRef(false)
  const ultima = useRef(0)
  const disponibles = useRef(lista)
  const actualizar = useCallback(async (manual = false) => {
    ponerFecha(hoy())
    if (ocupado.current || (!manual && Date.now() - ultima.current < 20 * 60000)) return
    ocupado.current = true
    cargando(true)
    const faltan = []
    try {
      await Promise.all(
        canales.map(async (c) => {
          try {
            const nuevos = await leerCanal(c)
            // Cada canal puede responder de forma independiente.
            disponibles.current = combinar(nuevos, disponibles.current).slice(0, 300 * canales.length)
            poner(disponibles.current)
          } catch {
            faltan.push(c.nombre)
          }
        }),
      )
      if (faltan.length < canales.length) guardar('catalogo', disponibles.current)
      ultima.current = faltan.length ? 0 : Date.now()
      fallar(faltan)
    } finally {
      ocupado.current = false
      cargando(false)
    }
  }, [])
  useEffect(() => {
    const comprobar = () => {
      if (!document.hidden) actualizar(fecha !== hoy())
    }
    const enLinea = () => actualizar(true)
    comprobar()
    document.addEventListener('visibilitychange', comprobar)
    window.addEventListener('online', enLinea)
    const id = setInterval(comprobar, 60000)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', comprobar)
      window.removeEventListener('online', enLinea)
    }
  }, [actualizar, fecha])
  return { lista, fecha, pendiente, fallos, actualizar }
}
