import { I, Boton } from './iconos'
import { canales, reloj, tituloFuente, fechaLarga } from './canales'
import { especiales, continuar } from './especiales'

export function Favorito({ e, a }) {
  const fav = !!a.favs[e.id]
  return (
    <button className="icono favorita" aria-label={(fav ? 'Quitar de favoritas' : 'Guardar en favoritas') + ' · ' + e.titulo}
      aria-pressed={fav} onClick={() => a.favorita(e)}>
      <I n="estrella" size={25} lleno={fav} />
    </button>
  )
}

export function Cantidad({ numero, conTexto = false }) {
  const texto = numero === 1 ? 'meditación' : 'meditaciones'
  return (
    <span className="cantidad" data-cifras={String(numero).length}>
      {numero}{!conTexto && <span className="solo-lector"> {texto}</span>}
    </span>
  )
}

export function Fila({ icono, titulo, detalle, abrir, final = 'ir', cantidad }) {
  return (
    <button className="fila" onClick={abrir}>
      {icono && <I n={icono}/>}
      <span className="datos"><strong>{titulo}</strong>{detalle && <small>{detalle}</small>}</span>
      {cantidad != null && <Cantidad numero={cantidad}/>}
      <I n={final} size={18}/>
    </button>
  )
}

export function Tarjeta({ e, a, opciones = false, fecha = false, soloEscuchar = false }) {
  const { p } = a
  const actual = p.episodio?.id === e.id
  const suena = actual && p.activo
  const t = actual ? p.posicion : p.progreso[e.id] || 0
  const total = (actual && p.duracion) || e.duracion
  const parcial = t >= 3 && t < total - 2
  const info = e.serie && !opciones && a.serie
    ? 'Pista ' + e.numero
    : tituloFuente(e)
  return (
    <article className={'pista' + (actual ? ' actual' : '')}>
      <button className="escuchar" aria-label={(suena ? 'Abrir reproductor' : parcial ? 'Continuar' : 'Escuchar') + ' · ' + e.titulo + ' · ' + info} onClick={() => a.escuchar(e)}>
        <span className="anillo" aria-hidden="true">
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" strokeWidth="3">
            <circle cx="21" cy="21" r="18.7" stroke="var(--linea)"/>
            <circle cx="21" cy="21" r="18.7" stroke="currentColor" transform="rotate(-90 21 21)" pathLength="100" strokeLinecap="round" strokeDasharray={Math.min(100,t * 100 / (total || 1)) + ' 100'}/>
          </svg>
          <I n={suena ? 'ondas' : 'play'} size={suena ? 21 : 18}/>
        </span>
        <span className="datos">
          <strong>{e.titulo}</strong>
          <small>{info}{fecha && e.fecha && ' · ' + fechaLarga(e.fecha, false)}
            {parcial ? ' · Quedan ' + reloj(total-t) : total ? ' · ' + reloj(total) : ''}
            {a.notas[e.id] && <I n="nota" size={14}/>}
          </small>
        </span>
      </button>
      {!soloEscuchar && (opciones
        ? <Boton n="opciones" label={'Opciones de ' + e.titulo} onClick={() => a.opciones(e)}/>
        : <Favorito e={e} a={a}/>)}
    </article>
  )
}

export function Colecciones({ a }) {
  return (
    <>
      <div className="titulo-lista"><h2>Diarias</h2><button className="enlace" onClick={() => a.panel('calendario')}><I n="calendario" size={18}/>Calendario</button></div>
      {canales.map(c => <Fila icono="ondas" key={c.id} titulo={c.nombre} abrir={() => a.buscar(c.id)} />)}
      <div className="titulo-lista"><h2>Especiales</h2></div>
      {especiales.map(s => <Fila key={s.id} titulo={s.nombre} cantidad={s.episodios.length}
        abrir={() => a.verSerie(s.id)} />)}
    </>
  )
}
export function Serie({ a, serie }) {
  const pendiente = continuar(serie, a.p)
  const sonando = pendiente && a.p.activo && a.p.episodio?.id === pendiente.id
  const minutos = Math.round(serie.duracion / 60)
  return (
    <>
      <div className="intro-serie">
        <p className="fuente">{serie.episodios.length} audios · {Math.floor(minutos/60) || ''}{minutos >= 60 ? ' h ' : ''}{minutos % 60} min</p>
        <h2>{serie.nombre}</h2>
        <button className="primario" onClick={() => a.escuchar(pendiente || serie.episodios[0])}>
          <I n={sonando ? 'ondas' : 'play'} size={20}/>{sonando ? 'Escuchando' : pendiente ? 'Continuar' : 'Empezar'}
        </button>
      </div>
      {serie.episodios.map(e => <Tarjeta key={e.id} e={e} a={a} />)}
      <a className="original" href={serie.origen} target="_blank" rel="noreferrer">Ver colección en SoundCloud <I n="enlace" size={15}/></a>
    </>
  )
}
