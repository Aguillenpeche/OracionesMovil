import { useEffect, useRef } from 'react'
import { BotonAa } from './menus/Menus'
import { Boton } from './iconos'
import './cabecera.css'

function Vela() {
  return (
    <svg className="vela" viewBox="14 2 36 60" aria-hidden="true" focusable="false">
      <path
        d="M32 3.5c-4.6 5.9-5.9 10.5-3.3 14.4 1.4 2 5.2 2 6.6 0 2.6-3.9 1.3-8.5-3.3-14.4Z"
        fill="var(--oro)"
      />
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 19.5v4" strokeWidth="3" />
        <rect x="22.8" y="25" width="18.4" height="29" rx="4" strokeWidth="5.4" />
        <path d="M16.4 59.3h31.2" strokeWidth="5.4" />
      </g>
    </svg>
  )
}

// Misma estructura, posiciones y umbral de desplazamiento que en el Misal.
export function Cabecera({ clave, titulo, volver, aa, toggle, reloj, player, cerrarAudio, enUso, children }) {
  const portada = clave === 'inicio'
  const ref = useRef(null);
  useEffect(() => {
    const mostrar = () => ref.current?.classList.toggle('sube', scrollY > 8);
    mostrar();
    window.addEventListener('scroll', mostrar, { passive: true });
    return () => window.removeEventListener('scroll', mostrar);
  }, [clave]);
  return (
    <header id="barra" className={'es-bar' + (portada ? ' es-marca' : '')} ref={ref}
      data-en-uso={enUso ? 'si' : undefined}>
      <div>
        {portada ? (
          <span className="identidad marca">
            <Vela />
            <span>Oración mental</span>
          </span>
        ) : (
          <>
            <Boton className="back" label={player ? 'Minimizar audio' : 'Volver'}
              n={player ? 'bajar' : 'volver'} size={23} onClick={volver} />
            <h1 className="es-titulo">{titulo}</h1>
          </>
        )}
        {player ? <span className="hueco" aria-hidden="true" /> : <BotonAa abierto={aa} abrir={toggle} />}
        {portada ? (
          <Boton label="Temporizador de oración" n="tiempo" size={23} onClick={reloj} aria-haspopup="dialog" />
        ) : player ? (
          <Boton n="cerrar" label="Cerrar audio" onClick={cerrarAudio} />
        ) : <span className="hueco" aria-hidden="true" />}
      </div>
      {children}
    </header>
  )
}
