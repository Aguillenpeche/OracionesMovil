import { useState } from 'react'
import { AjustesLectura, Grupo, Interruptor, Fila as Opcion } from './menus/Menus'
import { I } from './iconos'
import { Fila, Tarjeta } from './Colecciones'
import { pendientes } from './escucha'
import { etiquetaVelocidad } from './reproductor.js'
import { version } from '../package.json'

export function EnCurso({ a }) {
  const items = pendientes(a.biblioteca,a.p)
  return items.length ? items.map(e => <Tarjeta key={e.id} e={e} a={a} opciones/>) :
    <p className="intro">No tienes otras meditaciones a medias.</p>
}
export function Ajustes({ a, respuesta, cambiarRespuesta, desenfoque, cambiarDesenfoque, reducir }) {
  return <AjustesLectura letra={() => a.panel('aa')} copias={() => a.ir({vista:'copias'})}
    voz={() => a.panel('audioLectura')} tituloVoz="Interlineado y audio"
    actualizar={() => a.panel('version')} version={version}>
    <Grupo titulo="Botones">
      <Interruptor texto="Respuesta rápida" activo={respuesta} cambiar={cambiarRespuesta}
        detalle="Desactívala para recuperar la respuesta anterior."/>
    </Grupo>
    {cambiarDesenfoque && <Grupo titulo="Menús emergentes">
      <Interruptor texto="Desenfocar el fondo" activo={desenfoque} cambiar={cambiarDesenfoque}
        detalle={reducir ? 'El dispositivo tiene activada la opción de reducir transparencia.'
          : 'Si lo desactivas, el fondo se oscurecerá como antes.'}/>
    </Grupo>}
    <Grupo titulo="Audio">
      <Opcion icono="reloj" texto="Temporizador" abrir={() => a.panel('reloj')}/>
      <Opcion icono="ondas" texto="Velocidad de reproducción" detalle={etiquetaVelocidad(a.p.velocidad)} abrir={() => a.panel('velocidad')}/>
    </Grupo>
    <Grupo titulo="Biblioteca">
      <Opcion icono="nota" texto="Mis notas" abrir={() => a.pestana('notas')}/>
      <Opcion icono="auriculares" texto="Seguir escuchando" abrir={() => a.ir({vista:'curso'})}/>
      <Opcion icono="calendario" texto="Meditaciones por fecha" abrir={() => a.panel('calendario')}/>
    </Grupo>
  </AjustesLectura>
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
