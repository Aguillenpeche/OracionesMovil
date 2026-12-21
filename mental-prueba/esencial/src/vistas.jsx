import { useMemo, useState, useEffect } from 'react'
import { buscar, canales, fechaLarga, hoy, reloj, tituloFuente } from './canales'
import { Cantidad, Tarjeta } from './Colecciones'
import { I, Boton } from './iconos'

function Vacio({ titulo, children, icono }) {
  return (
    <div className="vacio">
      <I n={icono} size={34} />
      <h2>{titulo}</h2>
      <p>{children}</p>
    </div>
  )
}

export function Catalogo({ a, favoritas = false }) {
  const { filtro, cambiarFiltro } = a
  const guardadas = useMemo(() => a.biblioteca.filter((e) => a.favs[e.id]), [a.biblioteca, a.favs])
  const resultados = useMemo(
    () => buscar(favoritas ? guardadas : a.biblioteca, filtro),
    [filtro, guardadas, a.biblioteca, favoritas],
  )
  const { limite, ampliar } = a
  const cambio = (datos) => {
    cambiarFiltro({ ...filtro, ...datos })
    ampliar(20)
  }
  const acotado = filtro.canal || filtro.fecha || filtro.texto
  if (favoritas && !guardadas.length)
    return (
      <Vacio titulo="Tus meditaciones favoritas" icono="estrella">
        Toca el corazón de una meditación para volver a escucharla cuando quieras.
      </Vacio>
    )
  return (
    <>
      <div className="buscador">
        <label className="texto">
          <I n="buscar" size={20} />
          <input
            aria-label="Buscar por título, autor o tema"
            type="search"
            enterKeyHint="search"
            onKeyDown={(evento) => {
              if (evento.key === 'Enter' && !evento.nativeEvent.isComposing) evento.currentTarget.blur()
            }}
            autoComplete="off"
            placeholder="Título, autor o tema"
            value={filtro.texto}
            onChange={(e) => cambio({ texto: e.target.value })}
          />
        </label>
        <button
          className={'icono elegir-dia' + (filtro.fecha ? ' marcado' : '')}
          aria-label="Buscar por fecha"
          onClick={() => a.panel('calendario')}
        >
          <I n="calendario" />
        </button>
      </div>
      <div className="filtros">
        {[{ id: '', nombre: 'Todos' }, ...canales, { id: 'especial', nombre: 'Especiales' }].map((c) => (
          <button
            aria-pressed={filtro.canal === c.id}
            key={c.id}
            onClick={() => cambio({ canal: c.id, fecha: c.id === 'especial' ? '' : filtro.fecha })}
          >
            {c.nombre}
          </button>
        ))}
      </div>
      {filtro.fecha && (
        <button className="quitar" onClick={() => cambio({ fecha: '' })}>
          {fechaLarga(filtro.fecha, true, true)} <I n="cerrar" size={16} />
        </button>
      )}
      <div className="titular resumen">
        <h2>
          <Cantidad numero={resultados.length} conTexto/> {resultados.length === 1 ? 'meditación' : 'meditaciones'}
        </h2>
        {acotado && (
          <button className="enlace" onClick={() => cambio({ texto: '', canal: '', fecha: '' })}>
            Limpiar
          </button>
        )}
      </div>
      {!resultados.length && (
        <Vacio titulo="Sin resultados" icono="buscar">
          Prueba con otro tema o cambia los filtros.
        </Vacio>
      )}
      {resultados.slice(0, limite).map((e, i) => (
        <div className="resultado" key={e.id}>
          {e.fecha && resultados[i - 1]?.fecha !== e.fecha && (
            <h3>{fechaLarga(e.fecha, true, e.fecha.slice(0, 4) !== hoy().slice(0, 4))}</h3>
          )}
          <Tarjeta e={e} a={a} />
        </div>
      ))}
      {limite < resultados.length && (
        <button className="sec todo" onClick={() => ampliar(limite + 30)}>
          Mostrar más
        </button>
      )}
    </>
  )
}
export function MisNotas({ a }) {
  const lista = Object.values(a.notas).sort((a, b) => b.cuando - a.cuando)
  if (!lista.length)
    return (
      <Vacio titulo="Tu cuaderno de oración" icono="notas">
        Al escuchar una meditación, pulsa «Mi nota» para escribir una idea o un propósito. Se guardará
        solo en este dispositivo.
      </Vacio>
    )
  return (
    <>
      <p className="intro">Guardadas en este dispositivo</p>
      {lista.map(({ e, texto }) => (
        <button key={e.id} className="apunte" onClick={() => a.nota(e)}>
          <span className="autor">
            {tituloFuente(e)}{e.fecha && ' · ' + fechaLarga(e.fecha, false)}
          </span>
          <strong>{e.titulo}</strong>
          <span>{texto}</span>
          <I n="ir" size={18} />
        </button>
      ))}
    </>
  )
}
export function Editor({ e, a }) {
  const n = a.notas[e.id]
  return (
    <div className="editor">
      <span className="autor">{tituloFuente(e)}</span>
      <h2>{e.titulo}</h2>
      {e.fecha && <span className="intro">{fechaLarga(e.fecha, true, true)}</span>}
      <textarea
        aria-label="Mi nota"
        value={n?.texto || ''}
        placeholder="Una idea, un propósito…"
        onChange={(ev) => a.apuntar(e, ev.target.value)}
      />
      <div className="titular">
        <span role="status" className="intro">
          {a.fallo
            ? 'No se ha podido guardar'
            : n
              ? 'Guardada en este dispositivo'
              : 'Se guarda al escribir'}
        </span>
        {n && (
          <Boton label="Eliminar nota" className="rojo" n="borrar" onClick={() => a.panel('borrar')} />
        )}
      </div>
      {a.p.episodio?.id !== e.id && (
        <button className="sec todo" onClick={() => a.escuchar(e)}>
          <I n="play" size={18} />
          Escuchar meditación
        </button>
      )}
    </div>
  )
}

// Selector de salida de audio del iPhone (AirPlay y Bluetooth emparejados).
// Solo se muestra cuando el sistema avisa de que hay otra salida disponible.
export function useSalida(ref) {
  // En la app instalada no siempre llega el aviso de salidas disponibles.
  // Si el navegador tiene el selector, mostrar el icono.
  const [hay, poner] = useState(
    () =>
      typeof HTMLMediaElement !== 'undefined' &&
      'webkitShowPlaybackTargetPicker' in HTMLMediaElement.prototype,
  )
  useEffect(() => {
    const a = ref.current
    if (!a || !window.WebKitPlaybackTargetAvailabilityEvent) return
    const cambio = (ev) => {
      if (ev.availability === 'available') poner(true)
    }
    a.addEventListener('webkitplaybacktargetavailabilitychanged', cambio)
    return () => a.removeEventListener('webkitplaybacktargetavailabilitychanged', cambio)
  }, [ref])
  const elegir = () => {
    try {
      ref.current?.webkitShowPlaybackTargetPicker?.()
    } catch {}
  }
  return { hay, elegir }
}

export function Mini({ a }) {
  const p = a.p,
    e = p.episodio
  return (
    <div className="mini">
      <button onClick={() => a.abrir(e)} aria-label={'Volver al reproductor · ' + e.titulo}>
        <span className="miniatura"><I n="ondas" size={23}/></span>
        <span>
          <strong>{e.titulo}</strong>
          <small>
            {p.estado === 'error' ? 'No se pudo reproducir' : tituloFuente(e)} ·{' '}
            {reloj(p.posicion)}
          </small>
          <span className="pista-mini" aria-hidden="true">
            <span
              className="progreso"
              style={{
                transform: 'scaleX(' + Math.min(1, Math.max(0, p.posicion / (p.duracion || 1))) + ')',
              }}
            />
          </span>
        </span>
      </button>
      <Boton
        n={p.activo ? 'pausa' : 'play'}
        label={p.activo ? 'Pausar' : 'Reproducir'}
        className="principal"
        onClick={() => p.alternar(e)}
      />
      <Boton
        label="Cerrar audio"
        n="cerrar"
        size={21}
        className="cerrar-audio"
        onClick={a.cerrarAudio}
      />
    </div>
  )
}
