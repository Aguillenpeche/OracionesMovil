import { useEffect, useRef } from 'react'
import { indicadorLista } from './navegacion'

// Es una referencia visual. Los gestos, la inercia y el teclado siguen
// en manos del navegador. La posición se actualiza sin repintar la lista.
export function IndicadorLista({ contenido }) {
  const marca = useRef(null)
  useEffect(() => {
    const lista = contenido.current
    const barra = marca.current
    let frame = 0, fin
    const ocultar = () => barra.removeAttribute('data-visible')
    function pintar() {
      frame = 0
      const medida = indicadorLista(lista.clientHeight, lista.scrollHeight, lista.scrollTop)
      clearTimeout(fin)
      if (!medida) return ocultar()
      const y = lista.offsetTop + medida.inicio
      barra.style.height = medida.alto + 'px'
      barra.style.transform = 'translateY(' + y + 'px)'
      barra.setAttribute('data-visible', '')
      fin = setTimeout(ocultar, 600)
    }
    function mover() {
      if (!frame) frame = requestAnimationFrame(pintar)
    }
    const tamano = new ResizeObserver(ocultar)
    tamano.observe(lista)
    lista.addEventListener('scroll', mover, { passive: true })
    return () => {
      lista.removeEventListener('scroll', mover)
      tamano.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(fin)
    }
  }, [contenido])
  return <span ref={marca} className="indicador-lista" aria-hidden="true" />
}
