import { cloneElement, useLayoutEffect, useRef, useState } from 'react'
import './transiciones.css'

const reducir = matchMedia('(prefers-reduced-motion: reduce)')
// El estado cambia con el toque. El efecto se aplica solo al contenido
// visible y nunca espera a una captura, a que termine el audio o a un temporizador.
export function usePaso(contenido, ruta) {
  const antes = useRef(null)
  useLayoutEffect(() => {
    const anterior = antes.current
    antes.current = ruta
    const el = contenido.current
    if (!el?.animate || reducir.matches || document.hidden) return
    const entrePestanas = !anterior || (!ruta.nivel && !anterior.nivel)
    const atras = anterior && (ruta.nivel || 0) < (anterior.nivel || 0)
    const origen = entrePestanas ? 'translateY(7px)' : atras ? 'translateX(-28px)' : 'translateX(34px)'
    const animacion = el.animate(
      [
        { opacity: 0.22, transform: origen },
        { opacity: 1, transform: 'none' },
      ],
      { duration: entrePestanas ? 220 : 280, easing: 'cubic-bezier(.22,.75,.22,1)' },
    )
    const parar = () => animacion.cancel()
    const limpiar = () => {
      for (const tipo of ['pointerdown', 'wheel', 'keydown'])
        window.removeEventListener(tipo, parar, true)
      reducir.removeEventListener('change', parar)
    }
    for (const tipo of ['pointerdown', 'wheel', 'keydown'])
      window.addEventListener(tipo, parar, { passive: true, capture: true })
    reducir.addEventListener('change', parar)
    animacion.onfinish = animacion.oncancel = limpiar
    return () => {
      limpiar()
      parar()
    }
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
