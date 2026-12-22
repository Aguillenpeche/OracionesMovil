import { cloneElement, useLayoutEffect, useState } from 'react'
import './transiciones.css'

const reducir = matchMedia('(prefers-reduced-motion: reduce)')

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
