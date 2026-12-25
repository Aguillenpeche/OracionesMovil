import { useMemo, useState } from 'react'
import { canales, dia, fechaLarga, reloj, tituloFuente } from './canales'
import { especiales, pistas } from './especiales'
import { Cantidad, Favorito } from './Colecciones'
import { diaEnPortada, pendientes } from './escucha'
import { I, Boton } from './iconos'

function Meditacion({ e, a }) {
  const { p } = a
  const actual = p.episodio?.id === e.id
  const suena = actual && p.activo
  const total = (actual && p.duracion) || e.duracion
  const tiempo = actual ? p.posicion : p.progreso[e.id] || 0
  const seguir = tiempo >= 3 && (!total || tiempo + 2 < total)
  const accion = suena ? 'Abrir reproductor' : seguir ? 'Continuar' : 'Escuchar'
  return (
    <article className={'meditacion' + (actual ? ' elegida' : '')}>
      <button className="abrir-audio" onClick={() => a.escuchar(e)}
        aria-label={accion + ' · ' + e.titulo + ' · ' + tituloFuente(e)}>
        <span className="reproducir-dia" aria-hidden="true">
          <I n={suena ? 'ondas' : 'play'} size={suena ? 24 : 20}/>
          {seguir && !!total && (
            <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
              <circle cx="26" cy="26" r="24.5" pathLength="100" stroke="currentColor"
                strokeWidth="2.5" strokeLinecap="round" strokeDasharray={100 * tiempo / total + ' 100'}
                transform="rotate(-90 26 26)" />
            </svg>
          )}
        </span>
        <span className="datos">
          <span className="canal-dia">{tituloFuente(e)}</span>
          <strong>{e.titulo}</strong>
          <small>
            <I n="reloj" size={14}/>
            {seguir ? reloj(tiempo) + ' / ' : ''}{total ? reloj(total) : 'Audio'}
            {!!a.notas[e.id] && <I n="nota" size={14}/>}
          </small>
        </span>
      </button>
      <Favorito e={e} a={a}/>
    </article>
  )
}

export function Inicio({ a }) {
  const { fecha, lista, catalogo: c } = a
  const esHoy = fecha === c.fecha
  const otroAnio = fecha.slice(0,4) !== c.fecha.slice(0,4)
  const semana = dia(fecha).toLocaleDateString('es-ES', { weekday: 'long' })
  const { diarias, anteriores } = useMemo(() => diaEnPortada(lista,fecha),[lista,fecha])
  const faltan = canales.filter(canal => !diarias.some(e => e.canal === canal.id))
  const [reciente, avisar] = useState(false)
  const calendario = () => a.panel('calendario')
  async function recargar() {
    await c.actualizar(true)
    avisar(true)
    setTimeout(() => avisar(false), 1800)
  }
  return (
    <>
      <section className="hoy">
        <p className="fuente">{semana[0].toUpperCase() + semana.slice(1)}{otroAnio ? ' · ' + fecha.slice(0,4) : ''}</p>
        <h1><time dateTime={fecha}>{fechaLarga(fecha, false)}</time></h1>
        <div className="accesos-dia">
          <button type="button" className="fecha-dia" onClick={calendario}>
            <I n="calendario" size={18}/>Calendario
          </button>
          <button type="button" className="fecha-dia" onClick={() => a.ir({ vista:'ajustes' })}>
            <I n="ajustes" size={18}/>Ajustes
          </button>
        </div>
      </section>

      <section className="diarias" aria-labelledby="nombre-dia">
        <div className="titulo-lista">
          <h2 id="nombre-dia">{esHoy ? 'Meditaciones de hoy' : 'Meditaciones del día'}</h2>
          {esHoy ? (
            <Boton className={c.pendiente ? 'gira' : ''} disabled={c.pendiente}
              label="Actualizar meditaciones" size={20} onClick={recargar}
              n={reciente && !c.fallos.length ? 'listo' : 'renovar'}/>
          ) : <button className="enlace" onClick={() => a.verDia(c.fecha)}>Hoy</button>}
        </div>
        {diarias.map(e => <Meditacion e={e} key={e.id} a={a}/>)}
        {c.fallos.length > 0 ? (
          <p role="status" className="aviso">
            {navigator.onLine ? 'No se pudo actualizar ' + c.fallos.join(' ni ') + '. Puedes usar el catálogo guardado.' :
              'Sin conexión. Puedes consultar tus notas y favoritas. La reproducción necesita conexión.'}
          </p>
        ) : !diarias.length ? (
          <p className="sin-audio" role="status">{c.pendiente ? 'Buscando meditaciones…' : 'Aún no hay meditaciones para este día.'}</p>
        ) : !c.pendiente && faltan.map(canal =>
          <p className="sin-audio" key={canal.id}>
            {esHoy ? 'Aún no hay audio de ' : 'Ese día no hay audio de '}
            <button onClick={() => a.buscar(canal.id)}>{canal.nombre}</button>.
          </p>
        )}
      </section>

      <button className="especiales-dia" onClick={() => a.ir({ vista:'especiales' })}>
        <I n="especiales" size={27}/>
        <span className="datos">
          <strong>Meditaciones especiales</strong>
          <small>{especiales.length} colecciones · {pistas.length} audios</small>
        </span>
        <I n="ir" size={19}/>
      </button>

      {!!anteriores.length && (
        <section className="dias-previos" aria-labelledby="titulo-anteriores">
          <div className="titulo-lista">
            <h2 id="titulo-anteriores">Días anteriores</h2>
            <button className="enlace" onClick={calendario}>Ver todos</button>
          </div>
          {anteriores.map(([f,numero]) =>
            <button className="dia-previo" key={f} onClick={() => a.verDia(f)}>
              <time dateTime={f}>{fechaLarga(f,true,f.slice(0,4) !== c.fecha.slice(0,4))}</time>
              <Cantidad numero={numero}/>
              <I n="ir" size={17}/>
            </button>
          )}
        </section>
      )}
      {!!pendientes(a.biblioteca,a.p).length && (
        <div className="pie-dia">
          <button className="enlace" onClick={() => a.ir({vista:'curso'})}><I n="ondas" size={19}/>Seguir escuchando</button>
        </div>
      )}
    </>
  )
}
