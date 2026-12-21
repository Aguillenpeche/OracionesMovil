import { useMemo, useState } from 'react'
import { I, Boton } from './iconos'
import { fechaLarga, tituloFuente, reloj } from './canales'
import { Fila, Favorito, Tarjeta } from './Colecciones'
import { useSalida } from './vistas'
import { seleccion, siguienteEn, pendientes } from './escucha'
import { version } from '../package.json'

// Patrón gráfico de navegación. La parte coloreada refleja la posición
// real del audio y evita descargar o analizar MP3 completos.
const barras = Array.from({ length: 76 }, (_, i) => {
  const pos = (i + .5) / 76
  const ruido = .5 + .5 * Math.cos(i * 13.21 + Math.sin(i * 9.471) * 3.9)
  const altura = (.2 + .8 * ruido) * (.23 + .77 * (.5 + .5 * Math.sin(i * .47 - 1.6)) ** .61) * (.2 + .8 * Math.sin(Math.PI * pos) ** .4)
  return 4 + altura * 96
})
const marca = t => reloj(t).padStart(5, '0')
const ritmo = p => String(p.velocidad).replace('.', ',') + '×'

function Onda({ e, p }) {
  const es = p.episodio?.id === e.id
  const total = (es && p.duracion) || e.duracion || 0
  const t = Math.min(total, es ? p.posicion : p.progreso[e.id] || 0)
  const porcentaje = 100 * t / (total || 1)
  const estado = es ? p.estado : ''
  return (
    <>
      <div className="onda">
        <svg viewBox="0 0 380 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="tinta">
            <stop offset={porcentaje + '%'} stopColor="var(--verde)"/>
            <stop offset={porcentaje + '%'} stopColor="var(--onda)"/>
          </linearGradient></defs>
          <g stroke="url(#tinta)" strokeLinecap="round" strokeWidth="3.15">
            <path d={barras.map((h,i) => 'M' + (i*5 + 2.5) + ' ' + ((100-h)/2) + 'v' + h).join(' ')}/>
          </g>
        </svg>
        <input type="range" min="0" max={total} disabled={!total} step="1" value={t}
          aria-label="Posición del audio" aria-valuetext={reloj(t) + ' de ' + reloj(total)}
          onChange={ev => p.preparar(e, Number(ev.target.value))}/>
      </div>
      <div className="tiempos">
        <span>{marca(t)}</span>
        <span role="status">{estado === 'cargando' ? 'Conectando…' : estado === 'fin' ? 'Terminada' : ''}</span>
        <span>{total ? marca(total) : '–:––'}</span>
      </div>
    </>
  )
}
function Controles({ e, a, completo, ruta }) {
  const { p } = a
  const es = p.episodio?.id === e.id
  const t = es ? p.posicion : p.progreso[e.id] || 0
  const suena = es && p.activo
  return (
    <>
      <div className="controles">
        {completo
          ? <Boton n="anterior" label="Meditación anterior" disabled={!ruta.anterior} onClick={() => a.cambiarPista(ruta.anterior)} />
          : <Boton n="cola" label="Abrir reproductor y cola" onClick={() => a.abrir(e)}/>}
        <Boton n="menos" size={35} label="Retroceder 15 segundos" onClick={() => p.preparar(e, t - 15)}/>
        <Boton className="principal" n={suena ? 'pausa' : 'play'} size={31} label={suena ? 'Pausar' : 'Reproducir'} onClick={() => p.alternar(e)}/>
        <Boton n="mas" size={35} label="Avanzar 15 segundos" onClick={() => p.preparar(e, t + 15)}/>
        {completo
          ? <Boton n="siguiente" label="Meditación siguiente" disabled={!ruta.siguiente} onClick={() => a.cambiarPista(ruta.siguiente)}/>
          : <button className="icono ritmo" aria-label="Velocidad de reproducción" onClick={() => a.panel('velocidad')}>{ritmo(p)}</button>}
      </div>
      {es && p.estado === 'error' && <p className="aviso" role="alert">No se pudo reproducir el audio. <a href={e.origen} target="_blank" rel="noreferrer">Abrir en {e.serie ? 'SoundCloud' : 'el pódcast'}</a></p>}
    </>
  )
}
function Sonido({ e, a, completo=false, ruta }) {
  return (
    <section className={'sonido' + (completo ? ' completo' : '')} aria-label="Reproductor">
      <div className="titulo-audio">
        <div>
          <p className="fuente">{tituloFuente(e)}</p>
          {completo ? <h2>{e.titulo}</h2> :
            <h1><button aria-label={'Abrir reproductor · ' + e.titulo} onClick={() => a.abrir(e)}>{e.titulo}</button></h1>}
        </div>
        <Favorito e={e} a={a}/>
      </div>
      <Onda e={e} p={a.p}/>
      <Controles e={e} a={a} completo={completo} ruta={ruta}/>
    </section>
  )
}
function EstadoCatalogo({ a }) {
  const c = a.catalogo
  const [reciente, avisar] = useState(false)
  const recargar = async () => {
    await c.actualizar(true)
    avisar(true)
    setTimeout(() => avisar(false), 1800)
  }
  return (
    <>
      <div className="estado-catalogo">
        <button className="enlace" onClick={() => a.panel('calendario')}><I n="calendario" size={18}/>Calendario</button>
        <button className={'enlace ' + (c.pendiente ? 'gira' : '')} onClick={recargar} disabled={c.pendiente}>
          <I n={reciente && !c.fallos.length ? 'listo' : 'renovar'} size={17}/>{reciente && !c.fallos.length ? 'Actualizado' : 'Actualizar'}
        </button>
      </div>
      {!!c.fallos.length && <p role="status" className="aviso">
        {navigator.onLine ? 'No se pudo actualizar ' + c.fallos.join(' ni ') + '. Puedes usar el catálogo guardado.' : 'Sin conexión. Puedes consultar tus notas y favoritas. La reproducción necesita conexión.'}
      </p>}
    </>
  )
}
export function Inicio({ a }) {
  const { e, incompletos, sugeridos } = useMemo(() => seleccion(a.lista, a.biblioteca, a.p), [a.lista,a.biblioteca,a.p.episodio,a.p.progreso])
  const seguir = incompletos.length > 0
  const mostrar = seguir ? incompletos : sugeridos
  if (!e) return <><p className="intro">No hay meditaciones disponibles para esta fecha.</p><EstadoCatalogo a={a}/></>
  return (
    <>
      <Sonido e={e} a={a}/>
      <div className="bloque-inicio">
        <div className="titulo-lista">
          <h2>{seguir ? 'Seguir escuchando' : 'Para escuchar'}</h2>
          <button className="enlace" onClick={() => seguir ? a.ir({ vista:'curso' }) : a.buscar()}>Ver todo</button>
        </div>
        {mostrar.slice(0,2).map(x => <Tarjeta key={x.id} e={x} a={a} opciones/>)}
      </div>
      <EstadoCatalogo a={a}/>
      {a.p.episodio && <Fila icono="cerrar" titulo="Cerrar audio" abrir={a.cerrarAudio}/>}
      <Fila icono="notas" titulo="Mis notas" abrir={() => a.ir({vista:'notas'})}/>
      <Fila icono="reloj" titulo="Temporizador" abrir={() => a.panel('reloj')}/>
    </>
  )
}
export function EnCurso({ a }) {
  const items = pendientes(a.biblioteca,a.p)
  return items.length ? items.map(e => <Tarjeta key={e.id} e={e} a={a} opciones/>) :
    <p className="intro">No tienes otras meditaciones a medias.</p>
}
export function Dia({ a }) {
  const fecha = a.fecha
  const diarias = a.lista.filter(e => e.fecha === fecha)
  return (
    <>
      <div className="titulo-lista"><h2>{fechaLarga(fecha)}</h2>
        <button className="enlace" onClick={() => a.verDia(a.catalogo.fecha)}>Hoy</button>
      </div>
      {diarias.map(e => <Tarjeta key={e.id} e={e} a={a}/>)}
      {!diarias.length && <p className="intro">Aún no hay meditaciones para este día.</p>}
      <EstadoCatalogo a={a}/>
    </>
  )
}
export function Ajustes({ a }) {
  return (
    <>
      <div className="titulo-lista"><h2>Personalización</h2></div>
      <Fila icono="ajustes" titulo="Aspecto y tamaño de letra" abrir={() => a.panel('aa')}/>
      <Fila icono="reloj" titulo="Temporizador" abrir={() => a.panel('reloj')}/>
      <Fila icono="ondas" titulo="Velocidad de reproducción" detalle={ritmo(a.p)} abrir={() => a.panel('velocidad')}/>
      <div className="titulo-lista"><h2>Biblioteca</h2></div>
      <Fila icono="notas" titulo="Mis notas" abrir={() => a.ir({vista:'notas'})}/>
      <Fila icono="calendario" titulo="Meditaciones por fecha" abrir={() => a.panel('calendario')}/>
      <Fila icono="especiales" titulo="Copias de seguridad" abrir={() => a.ir({vista:'copias'})}/>
      <p className="version">Oración mental · Esencial<br/>Prueba {version}</p>
      <p className="pista centro">Las notas, las favoritas y la escucha de esta prueba se guardan por separado en este dispositivo.</p>
    </>
  )
}
export function Reproductor({ a,e }) {
  const { p } = a
  const ruta = useMemo(() => siguienteEn(e.serie ? a.biblioteca.filter(x => x.serie === e.serie) : a.lista,e),[e,a.lista,a.biblioteca])
  const salida = useSalida(p.audio)
  return (
    <>
      <Sonido e={e} a={a} completo ruta={ruta}/>
      <div className="bloque-inicio">
        <div className="titulo-lista"><h2>A continuación</h2>
          <Boton n="cola" label="Abrir lista de meditaciones" onClick={() => e.serie ? a.verSerie(e.serie) : a.buscar()}/>
        </div>
        {ruta.siguiente ? <Tarjeta e={ruta.siguiente} a={{...a,escuchar: med => a.cambiarPista(med, true)}} opciones/> :
          <p className="intro">Has llegado al final de la lista.</p>}
      </div>
      <div className="accesos">
        <button onClick={() => a.panel('reloj')}><I n="reloj" size={19}/>{a.r.t ? reloj(a.r.queda) : 'Temporizador'}</button>
        <button onClick={() => a.panel('velocidad')}>Velocidad {ritmo(p)}</button>
      </div>
      <div className="accesos">
        <button onClick={() => a.nota(e)}><I n="nota" size={18}/>{a.notas[e.id]?'Ver mi nota':'Mi nota'}</button>
        <button onClick={() => a.opciones(e)}><I n="opciones" size={18}/>Opciones</button>
      </div>
      {salida.hay && <button className="enlace salida" onClick={salida.elegir}><I n="salida" size={20}/>Salida de audio</button>}
    </>
  )
}
export function MasOpciones({ a,e,cerrar }){
  const [aviso, avisar] = useState('')
  async function compartir() {
    try {
      if(navigator.share) await navigator.share({ title:e.titulo, url:e.origen })
      else { await navigator.clipboard.writeText(e.origen); avisar('Enlace copiado') }
    } catch (err) {
      if(err.name !== 'AbortError') avisar('Puedes copiar el enlace desde el episodio original.')
    }
  }
  return (
    <>
      <p className="pista">{e.titulo}</p>
      <Fila icono="estrella" titulo={a.favs[e.id]?'Quitar de favoritas':'Guardar en favoritas'} abrir={() => { a.favorita(e); cerrar() }}/>
      <Fila icono="nota" titulo={a.notas[e.id]?'Ver mi nota':'Mi nota'} abrir={() => a.nota(e)}/>
      <Fila icono="compartir" titulo={navigator.share?'Compartir':'Copiar enlace'} abrir={compartir}/>
      {aviso && <p className="aviso" role="status">{aviso}</p>}
      <a className="original" href={e.origen} target="_blank" rel="noreferrer">{e.serie?'Escuchar en SoundCloud':'Ver episodio original'} <I n="enlace" size={17}/></a>
    </>
  )
}
