import { cloneElement, useLayoutEffect, useRef, useState } from 'react'
import './transiciones.css'

const reducir = matchMedia('(prefers-reduced-motion: reduce)')
// Se mueve solo el contenido. Las barras y la región táctil del menú
// permanecen quietas. No se espera al final del efecto para admitir otro toque.
const orden = ['inicio', 'especiales', 'estrella', 'ajustes']
export function usePaso(contenido, ruta) {
  const antes = useRef(null)
  useLayoutEffect(() => {
    const anterior = antes.current
    antes.current = ruta
    const el = contenido.current
    if (!el) return
    let paso = 'entrada'
    if (anterior) {
      const atras = (ruta.nivel || 0) < (anterior.nivel || 0)
      if (!ruta.nivel && !anterior.nivel) {
        paso = orden.indexOf(ruta.vista) < orden.indexOf(anterior.vista) ? 'izquierda' : 'derecha'
      } else if (ruta.vista === 'player' && !atras) paso = 'subir'
      else if (anterior.vista === 'player' && atras) paso = 'bajar'
      else paso = atras ? 'volver' : 'avanzar'
    }
    el.dataset.paso = paso
  }, [contenido, ruta])
}

// La salida es solo visual. El diálogo ya está cerrado, sin foco ni eventos.
// Volver a abrirlo interrumpe la salida anterior.
export function Presencia({ children }) {
  const [ultimo, guardar] = useState(null)
  useLayoutEffect(() => {
    if (children) {
      guardar(children.props.clase === 'actualizar' ? null : children)
      return
    }
    if (!ultimo) return
    if (reducir.matches || document.hidden) {
      guardar(null)
      return
    }
    const id = setTimeout(() => guardar(null), 175)
    return () => clearTimeout(id)
  }, [children, ultimo])
  if (children) return children
  return ultimo ? cloneElement(ultimo, { retirando: true }) : null
}
