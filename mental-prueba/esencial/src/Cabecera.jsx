import { CabeceraComun } from './menus/Cabecera'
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

export function Cabecera({ clave, titulo, volver, aa, toggle, reloj, player, cerrarAudio, enUso, children }) {
  const portada = clave === 'inicio'
  return (
    <CabeceraComun
      clase={portada ? 'es-bar es-marca' : 'es-bar'}
      enUso={enUso}
      marca={portada && <><Vela /><span>Oración mental</span></>}
      volver={<Boton className="back" label={player ? 'Minimizar audio' : 'Volver'}
        n={player ? 'bajar' : 'volver'} size={24} onClick={volver} />}
      titulo={<h1 className="em-titulo">{titulo}</h1>}
      aa={player ? undefined : { abierto: aa, abrir: toggle }}
      accion={portada ? (
        <Boton label="Temporizador de oración" n="tiempo" size={22} onClick={reloj} aria-haspopup="dialog" />
      ) : player ? (
        <Boton n="cerrar" label="Cerrar audio" onClick={cerrarAudio} />
      ) : null}
    >
      {children}
    </CabeceraComun>
  )
}
