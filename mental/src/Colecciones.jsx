import { I } from './iconos'
import { reloj } from './canales'
import { especiales, pistas, continuar } from './especiales'
import './colecciones.css'

export const portada = (e) => e.serie
  ? './series/' + e.serie + '.svg'
  : e.canal === 'diez' ? './lago.svg' : './colinas.svg'
const ilustraciones = {
  'san-jose': 'La casa y el taller de Nazaret, con la vara florida de san José',
  navidad: 'La estrella sobre el portal de Belén',
  adviento: 'La corona de Adviento y el camino hacia la luz',
  'semana-santa': 'Las tres cruces del Calvario entre olivos',
  pascua: 'El sepulcro vacío al amanecer',
}
export const descripcion = (e) => ilustraciones[e.serie] ||
  (e.canal === 'diez' ? 'Una barca de vela en el lago' : 'Una ermita en las colinas')

export function Favorito({ e, a }) {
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

const imagen = (id) => ({ '--escena': 'url("./series/' + id + '.svg")' })

export function AccesoEspeciales({ a }) {
  return (
    <button className="paisaje biblioteca" style={imagen('libro')} onClick={a.abrirEspeciales}>
      <strong>Meditaciones especiales</strong>
      <span>{especiales.length} colecciones · {pistas.length} audios</span>
      <I n="ir" size={19} />
    </button>
  )
}

export function Colecciones({ a }) {
  return (
    <section className="colecciones" aria-label="Colecciones">
      {especiales.map((s) => (
        <button key={s.id} className={'paisaje ' + s.id} style={imagen(s.id)} onClick={() => a.verSerie(s.id)}>
          <strong>{s.nombre}</strong>
          <span>{s.episodios.length} meditaciones</span>
          <I n="ir" size={19} />
        </button>
      ))}
    </section>
  )
}

function Pista({ a, e }) {
  const { p } = a
  const actual = p.episodio?.id === e.id
  const suena = actual && p.activo
  const t = actual ? p.posicion : p.progreso[e.id] || 0
  const parcial = t >= 3 && t < e.duracion - 2
  return (
    <article className={'pista-serie' + (actual ? ' actual' : '')}>
      <button
        className="escuchar"
        aria-label={(suena ? 'Abrir reproductor' : parcial ? 'Continuar' : 'Escuchar') + ' · ' + e.titulo}
        onClick={() => a.escuchar(e)}
      >
        <span className="orden-serie">
          {suena ? <I n="ondas" size={21} /> : String(e.numero).padStart(2, '0')}
        </span>
        <span className="datos">
          <strong>{e.titulo}</strong>
          <span className="duracion">
            <I n={suena ? 'reloj' : 'play'} size={13} />
            {parcial ? reloj(t) + ' / ' : ''}{reloj(e.duracion)}
            {!!a.notas[e.id] && <I n="nota" size={15} />}
          </span>
        </span>
      </button>
      <Favorito e={e} a={a} />
    </article>
  )
}

function tiempo(total) {
  const min = Math.round(total / 60)
  return (min >= 60 ? Math.floor(min / 60) + ' h ' : '') + (min % 60 ? (min % 60) + ' min' : '')
}

export function Serie({ a, serie }) {
  const pendiente = continuar(serie, a.p)
  const sonando = pendiente && a.p.activo && a.p.episodio?.id === pendiente.id
  return (
    <>
      <div className={'paisaje cabecera-serie ' + serie.id} style={imagen(serie.id)}>
        <strong>{serie.nombre}</strong>
        <span>{serie.episodios.length} audios · {tiempo(serie.duracion)}</span>
        <button className="iniciar-serie" onClick={() => a.escuchar(pendiente || serie.episodios[0])}>
          <I n={sonando ? 'ondas' : 'play'} size={16} />
          {sonando ? 'Escuchando' : pendiente ? 'Continuar' : 'Empezar'}
        </button>
      </div>
      <section className="pistas-serie" aria-label={serie.nombre}>
        {serie.episodios.map((e) => <Pista key={e.id} e={e} a={a} />)}
      </section>
      <a className="original" href={serie.origen} target="_blank" rel="noreferrer">
        Ver colección en SoundCloud <I n="enlace" size={15} />
      </a>
    </>
  )
}
