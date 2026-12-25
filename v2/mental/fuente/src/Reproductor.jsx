import { useEffect, useMemo, useRef, useState } from 'react'
import { reloj, tituloFuente } from './canales'
import { Favorito, Tarjeta } from './Colecciones'
import { siguienteEn } from './escucha'
import { Boton, I } from './iconos'
import { cabeceraAudio, estadoPista, etiquetaVelocidad, segundoEnAro } from './reproductor.js'

const etiquetas = {
  error: 'Reintentar reproducción',
  fin: 'Reproducir de nuevo',
  cargando: 'Pausar',
  sonando: 'Pausar',
}
const avisos = {
  error: 'Audio no disponible',
  cargando: 'Cargando audio…',
  fin: 'Terminada',
}

function Reproducir({ pista, alternar, size }) {
  return <Boton className="principal" n={pista.activo ? 'pausa' : 'play'} size={size}
    label={etiquetas[pista.estado] || 'Reproducir'} onClick={alternar}/>
}

function Aro({ pista, saltar }) {
  const { duracion, posicion, estado } = pista
  const puntero = useRef(null)
  const control = useRef(null)
  const [previa, mostrar] = useState(null)
  const tiempo = Math.min(duracion || Infinity, previa ?? posicion)
  const avance = duracion ? tiempo / duracion : 0
  const angulo = avance * 2 * Math.PI
  const minutos = Math.floor(duracion / 60)
  const total = duracion % 60 ? reloj(duracion) : minutos + (minutos === 1 ? ' minuto' : ' minutos')

  function punto(evento) {
    const caja = evento.currentTarget.getBoundingClientRect()
    return {
      x: evento.clientX - caja.left - caja.width / 2,
      y: evento.clientY - caja.top - caja.height / 2,
      radio: caja.width * .46,
    }
  }

  function iniciar(evento) {
    if (!duracion || !evento.isPrimary || evento.button !== 0) return
    const { x, y, radio } = punto(evento)
    if (Math.abs(Math.hypot(x, y) - radio) > 22) return
    evento.preventDefault()
    control.current.focus({ preventScroll: true })
    puntero.current = evento.pointerId
    evento.currentTarget.setPointerCapture(evento.pointerId)
    mostrar(segundoEnAro(x, y, duracion))
  }

  function arrastrar(evento) {
    if (puntero.current !== evento.pointerId) return
    const { x, y } = punto(evento)
    mostrar(segundoEnAro(x, y, duracion))
  }

  function terminar(evento) {
    if (puntero.current !== evento.pointerId) return
    puntero.current = null
    mostrar(null)
    if (evento.type === 'pointerup') {
      const { x, y } = punto(evento)
      saltar(segundoEnAro(x, y, duracion))
    }
  }

  return (
    <div className="aro-audio" onPointerDown={iniciar} onPointerMove={arrastrar}
      onPointerUp={terminar} onPointerCancel={terminar} onLostPointerCapture={terminar}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="aro-fondo" cx="50" cy="50" r="46"/>
        {avance > 0 && <circle className="aro-avance" cx="50" cy="50" r="46" pathLength="100"
          strokeDasharray={100 * avance + ' 100'} transform="rotate(-90 50 50)"/>}
        {!!duracion && <circle className="aro-marca" cx={50 + 46 * Math.sin(angulo)}
          cy={50 - 46 * Math.cos(angulo)} r="2.2"/>}
      </svg>
      <div className="tiempo-del-aro">
        <strong>{duracion ? reloj(duracion - tiempo).padStart(5, '0') : '–:––'}</strong>
        <span>{duracion ? 'de ' + total : 'Tiempo restante'}</span>
        <small role="status">{avisos[estado]}</small>
      </div>
      <input ref={control} type="range" min="0" max={duracion} step="1" value={duracion ? tiempo : 0}
        disabled={!duracion} aria-label="Posición del audio"
        aria-valuetext={reloj(tiempo) + ' de ' + reloj(duracion) + ' · Quedan ' + reloj(duracion - tiempo)}
        onChange={evento => saltar(evento.currentTarget.valueAsNumber)}/>
    </div>
  )
}

function useSalida(ref) {
  const [hay, poner] = useState(
    () => typeof HTMLMediaElement !== 'undefined' &&
      'webkitShowPlaybackTargetPicker' in HTMLMediaElement.prototype,
  )
  useEffect(() => {
    const audio = ref.current
    if (!audio || !window.WebKitPlaybackTargetAvailabilityEvent) return
    const cambio = (evento) => {
      if (evento.availability === 'available') poner(true)
    }
    audio.addEventListener('webkitplaybacktargetavailabilitychanged', cambio)
    return () => audio.removeEventListener('webkitplaybacktargetavailabilitychanged', cambio)
  }, [ref])
  const elegir = () => {
    try {
      ref.current?.webkitShowPlaybackTargetPicker?.()
    } catch {}
  }
  return { hay, elegir }
}

export function Reproductor({ a, e }) {
  const { p, r } = a
  const { titulo, referencia } = cabeceraAudio(e)
  const pista = estadoPista(e, p)
  const saltar = (tiempo) => p.preparar(e, tiempo)
  const siguiente = useMemo(
    () => siguienteEn(e.serie ? a.biblioteca.filter(x => x.serie === e.serie) : a.lista, e).siguiente,
    [a.biblioteca, a.lista, e],
  )
  const salida = useSalida(p.audio)

  return (
    <>
      <section className="sonido" aria-label="Reproductor">
        <p className="referencia-audio">{referencia || tituloFuente(e)}</p>
        <div className="titulo-con-favorita">
          <h2 className="titulo-audio">{titulo}</h2>
          <Favorito e={e} a={a}/>
        </div>
        <div className="aro-con-saltos" role="group" aria-label="Posición y saltos del audio">
          <Boton n="menos" size={24} label="Retroceder 15 segundos" onClick={() => saltar(pista.posicion - 15)}/>
          <Aro key={e.id} pista={pista} saltar={saltar}/>
          <Boton n="mas" size={24} label="Avanzar 15 segundos" onClick={() => saltar(pista.posicion + 15)}/>
        </div>
        <div className="mandos-audio" role="group" aria-label="Controles de reproducción">
          <button type="button" className="principal primario" onClick={() => p.alternar(e)}>
            <I n={pista.activo ? 'pausa' : 'play'} size={19}/>
            {etiquetas[pista.estado] || 'Reproducir'}
          </button>
          <button type="button" className="sec" onClick={a.cerrarAudio}>Terminar</button>
        </div>
        <div className="accesos-escucha" role="group" aria-label="Accesos del reproductor">
          <button type="button" onClick={() => a.panel('reloj')} aria-haspopup="dialog"
            aria-label={r.t ? 'Temporizador · ' + reloj(r.queda) : undefined}>
            <I n="reloj" size={18}/>
            <span>{r.t ? 'Temporizador · ' + reloj(r.queda) : 'Temporizador'}</span>
          </button>
          <button type="button" onClick={() => a.panel('velocidad')} aria-haspopup="dialog">
            <I n="ondas" size={18}/><span>Velocidad {etiquetaVelocidad(p.velocidad)}</span>
          </button>
          <button type="button" onClick={() => a.nota(e)}>
            <I n="nota" size={18}/><span>{a.notas[e.id] ? 'Ver mi nota' : 'Mi nota'}</span>
          </button>
          <button type="button" onClick={() => a.opciones(e)} aria-haspopup="dialog">
            <I n="opciones" size={18}/><span>Opciones</span>
          </button>
        </div>
        {pista.estado === 'error' && (
          <p className="aviso error-audio">
            No se pudo reproducir. Puedes reintentarlo o <a href={e.origen} target="_blank"
              rel="noreferrer">abrir {e.serie ? 'SoundCloud' : 'el pódcast'}</a>.
          </p>
        )}
      </section>

      <section className="bloque-inicio cola-audio" aria-labelledby="titulo-cola-audio">
        <div className="titulo-lista">
          <h2 id="titulo-cola-audio">A continuación</h2>
        </div>
        {siguiente
          ? <Tarjeta e={siguiente} a={{ ...a, escuchar: med => a.cambiarPista(med, true) }} soloEscuchar/>
          : <p className="intro">Has llegado al final de la lista.</p>}
      </section>
      {salida.hay && <button className="enlace salida" onClick={salida.elegir}><I n="salida" size={20}/>Salida de audio</button>}
    </>
  )
}

export function Mini({ a }) {
  const { p } = a
  const e = p.episodio
  const { titulo } = cabeceraAudio(e)
  const pista = estadoPista(e, p)
  const { posicion, duracion, estado } = pista
  const tiempo = reloj(posicion) + (duracion ? ' / ' + reloj(duracion) : '')

  return (
    <section className="mini" aria-label="Minirreproductor">
      <button className="abrir-mini" type="button" onClick={() => a.abrir(e)}
        aria-label={'Volver al reproductor · ' + titulo}>
        <strong>{titulo}</strong>
        <small>{avisos[estado] || tiempo}</small>
      </button>
      <Boton n="mas" size={21} label="Avanzar 15 segundos" onClick={() => p.preparar(e, posicion + 15)}/>
      <Reproducir pista={pista} size={22} alternar={() => p.alternar(e)}/>
      <Boton label="Cerrar audio" n="cerrar" size={21} className="cerrar-audio" onClick={a.cerrarAudio}/>
      <span className="pista-mini" aria-hidden="true">
        <span style={{ transform: 'scaleX(' + (duracion ? posicion / duracion : 0) + ')' }}/>
      </span>
    </section>
  )
}
