import { useMemo, useState } from 'react'
import { autor, buscar, canales, dia, fechaLarga, hoy, reloj } from './canales'
import { I, Boton } from './iconos'

const imagen = (e) => (e.canal === 'diez' ? './lago.svg' : './colinas.svg')
function Favorito({ e, a }) {
  const fav = !!a.favs[e.id]
  return (
    <button
      className="icono favorita"
      aria-label={(fav ? 'Quitar de favoritas' : 'Guardar en favoritas') + ' · ' + e.titulo}
      aria-pressed={fav}
      onClick={() => a.favorita(e)}
    >
      <I n="estrella" size={23} lleno={fav} />
    </button>
  )
}

function Tarjeta({ e, a }) {
  const { p } = a
  const actual = p.episodio?.id === e.id
  const suena = actual && p.activo
  const avance = actual ? p.posicion : p.progreso[e.id] || 0
  const total = actual && p.duracion ? p.duracion : e.duracion
  return (
    <article className={'tarjeta ' + e.canal}>
      <button
        className="escuchar"
        aria-label={
          (suena ? 'Abrir reproductor' : avance ? 'Continuar' : 'Escuchar') +
          ' · ' +
          e.titulo +
          ' · ' +
          autor(e.canal).nombre
        }
        onClick={() => a.escuchar(e)}
      >
        <span className="portada" style={{ backgroundImage: 'url(' + imagen(e) + ')' }}>
          <span>
            <I n={suena ? 'ondas' : 'play'} size={22} />
          </span>
        </span>
        <span className="datos">
          <span className="autor">{autor(e.canal).nombre}</span>
          <strong>{e.titulo}</strong>
          <span className="duracion">
            <I n={suena ? 'play' : 'reloj'} size={15} />
            {avance >= 3 && avance < total - 2 ? reloj(avance) + ' / ' : ''}
            {total ? reloj(total) : 'Audio'}
            {!!a.notas[e.id] && <I n="nota" size={15} />}
          </span>
        </span>
      </button>
      <Favorito e={e} a={a} />
    </article>
  )
}

export function Inicio({ a }) {
  const { fecha: elegida, catalogo: c, lista } = a
  const actual = elegida === c.fecha
  const diarias = lista.filter((e) => e.fecha === elegida)
  const otros = [...new Set(lista.map((e) => e.fecha))].filter((f) => f < elegida).slice(0, 5)
  const diaSemana = dia(elegida).toLocaleDateString('es-ES', { weekday: 'long' })
  const [reciente, recien] = useState(false)
  const refrescar = async () => {
    await c.actualizar(true)
    recien(true)
    setTimeout(() => recien(false), 1800)
  }
  return (
    <>
      <section className="amanecer">
        <div>
          <span>
            {diaSemana[0].toUpperCase() + diaSemana.slice(1)}
            {elegida.slice(0, 4) !== c.fecha.slice(0, 4) ? ' · ' + elegida.slice(0, 4) : ''}
          </span>
          <h1>{fechaLarga(elegida, false)}</h1>
          <button className="fecha" onClick={() => a.panel('calendario')}>
            <I n="calendario" size={17} />
            Calendario
          </button>
        </div>
      </section>
      <div className="titular encabezado">
        <h2>{actual ? 'Meditaciones de hoy' : 'Meditaciones del día'}</h2>
        {actual ? (
          <Boton
            className={c.pendiente ? 'gira' : ''}
            disabled={c.pendiente}
            label="Actualizar meditaciones"
            n={reciente && !c.fallos.length ? 'listo' : 'renovar'}
            size={20}
            onClick={refrescar}
          />
        ) : (
          <button className="enlace" onClick={() => a.verDia(c.fecha)}>
            Hoy
          </button>
        )}
      </div>
      <div className="tarjetas">
        {diarias.map((e) => (
          <Tarjeta e={e} key={e.id} a={a} />
        ))}
      </div>
      {/* Una respuesta tardía no debe empujar las meditaciones que ya se ven. */}
      {!!c.fallos.length && (
        <p role="status" className="aviso">
          {navigator.onLine
            ? 'No se ha podido actualizar ' +
              c.fallos.join(' ni ') +
              '. Se conserva el último catálogo.'
            : 'Sin conexión. Puedes consultar tus notas y favoritas. Para escuchar, vuelve a conectarte.'}
        </p>
      )}
      {diarias.length < canales.length &&
        !c.fallos.length &&
        !c.pendiente &&
        canales
          .filter((f) => !diarias.some((e) => e.canal === f.id))
          .map((f) => (
            <p className="aviso" key={f.id}>
              {f.nombre} · Aún no hay una meditación para este día.{' '}
              <a href={f.web} rel="noreferrer" target="_blank">
                Ver canal
              </a>
            </p>
          ))}
      {!diarias.length && c.pendiente && (
        <p className="aviso" role="status">
          Buscando las meditaciones del día…
        </p>
      )}
      {!!otros.length && (
        <>
          <div className="titular encabezado">
            <h2>Días anteriores</h2>
            <button className="enlace" onClick={() => a.panel('calendario')}>
              Ver todos
            </button>
          </div>
          <div className="anteriores">
            {otros.map((f) => {
              const cantidad = lista.filter((e) => e.fecha === f).length
              return (
                <button key={f} onClick={() => a.verDia(f)}>
                  <span>{fechaLarga(f)}</span>
                  <span className="num">
                    {cantidad}
                    <I n="play" size={13} />
                  </span>
                  <I n="ir" size={17} />
                </button>
              )
            })}
          </div>
        </>
      )}
    </>
  )
}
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
  const guardadas = useMemo(() => a.lista.filter((e) => a.favs[e.id]), [a.lista, a.favs])
  const resultados = useMemo(
    () => buscar(favoritas ? guardadas : a.lista, filtro),
    [filtro, guardadas, a.lista, favoritas],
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
        Toca la estrella de una meditación para volver a escucharla cuando quieras.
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
        {[{ id: '', nombre: 'Todos' }, ...canales].map((c) => (
          <button
            aria-pressed={filtro.canal === c.id}
            key={c.id}
            onClick={() => cambio({ canal: c.id })}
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
          {resultados.length} {resultados.length === 1 ? 'meditación' : 'meditaciones'}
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
          {resultados[i - 1]?.fecha !== e.fecha && (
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
            {autor(e.canal).nombre} · {fechaLarga(e.fecha, false)}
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
      <span className="autor">{autor(e.canal).nombre}</span>
      <h2>{e.titulo}</h2>
      <span className="intro">{fechaLarga(e.fecha, true, true)}</span>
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

export function Reproductor({ a, e }) {
  const { p } = a
  const [aviso, avisar] = useState('')
  async function compartir() {
    try {
      if (navigator.share) await navigator.share({ title: e.titulo, url: e.origen })
      else {
        await navigator.clipboard.writeText(e.origen)
        avisar('Enlace del episodio copiado')
      }
    } catch (error) {
      if (error.name !== 'AbortError') avisar('Puedes copiar el enlace desde «Ver episodio original».')
    }
    setTimeout(() => avisar(''), 3500)
  }
  const es = p.episodio?.id === e.id
  const duracion = (es ? p.duracion : e.duracion) || 1
  const t = es ? p.posicion : p.progreso[e.id] || 0
  const suena = es && p.activo
  const pendiente = es && p.estado === 'cargando'
  return (
    <article className={'reproductor ' + e.canal}>
      <div
        className="ilustracion"
        role="img"
        aria-label={e.canal === 'diez' ? 'Una barca de vela en el lago' : 'Una ermita en las colinas'}
        style={{ backgroundImage: 'url(' + imagen(e) + ')' }}
      />
      <div className="ficha">
        <div>
          <p className="autor">{autor(e.canal).nombre}</p>
          <h1>{e.titulo}</h1>
          <span>{fechaLarga(e.fecha)}</span>
        </div>
        <Favorito e={e} a={a} />
      </div>
      <input
        type="range"
        min="0"
        max={duracion}
        step="1"
        value={Math.min(t, duracion)}
        aria-label="Posición del audio"
        aria-valuetext={reloj(t) + ' de ' + reloj(duracion)}
        disabled={!es}
        style={{ '--porcentaje': Math.min(100, (t * 100) / duracion) + '%' }}
        onChange={(ev) => p.saltar(+ev.target.value)}
      />
      <div className="marcas">
        <span>{reloj(t)}</span>
        <span>{pendiente ? 'Conectando…' : es && p.estado === 'fin' ? 'Terminada' : ''}</span>
        <span>{reloj(duracion)}</span>
      </div>
      <div className="controles">
        <button
          className="ritmo"
          aria-label="Velocidad de reproducción"
          onClick={() => a.panel('velocidad')}
        >
          {String(p.velocidad).replace('.', ',')}×
        </button>
        <Boton
          n="menos"
          label="Retroceder 15 segundos"
          size={31}
          disabled={!es}
          onClick={() => p.saltar(t - 15)}
        />
        <Boton
          n={suena ? 'pausa' : 'play'}
          label={suena ? 'Pausar' : 'Reproducir'}
          size={34}
          className="principal"
          onClick={() => p.alternar(e)}
        />
        <Boton
          n="mas"
          label="Avanzar 15 segundos"
          size={31}
          disabled={!es}
          onClick={() => p.saltar(t + 15)}
        />
        <Boton
          n="compartir"
          label={navigator.share ? 'Compartir episodio' : 'Copiar enlace del episodio'}
          size={23}
          onClick={compartir}
        />
      </div>
      {aviso && (
        <p className="aviso" role="status">
          {aviso}
        </p>
      )}
      {es && p.estado === 'error' && (
        <p className="aviso" role="alert">
          No se ha podido reproducir el audio. Comprueba la conexión o{' '}
          <a href={e.origen} target="_blank" rel="noreferrer">
            ábrelo en el pódcast
          </a>
          .
        </p>
      )}
      <div className="accesos">
        <button onClick={() => a.panel('reloj')}>
          <I n="tiempo" size={20} />
          {a.r.t ? reloj(a.r.queda) : 'Temporizador'}
        </button>
        <button onClick={() => a.nota(e)}>
          <I n="nota" size={19} />
          {a.notas[e.id] ? 'Ver mi nota' : 'Mi nota'}
        </button>
      </div>
      <a className="original" href={e.origen} target="_blank" rel="noreferrer">
        Ver episodio original <I n="enlace" size={15} />
      </a>
    </article>
  )
}
export function Mini({ a }) {
  const p = a.p,
    e = p.episodio
  return (
    <div className="mini">
      <button onClick={() => a.abrir(e)} aria-label={'Volver al reproductor · ' + e.titulo}>
        <span
          className={'miniatura ' + e.canal}
          style={{ backgroundImage: 'url(' + imagen(e) + ')' }}
        />
        <span>
          <strong>{e.titulo}</strong>
          <small>
            {p.estado === 'error' ? 'No se pudo reproducir' : autor(e.canal).nombre} ·{' '}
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
