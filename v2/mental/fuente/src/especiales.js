// El orden procede de las cinco listas de SoundCloud. Las pistas se enlazan
// con las publicaciones del mismo ID en el RSS público del Opus Dei.
// https://feeds.soundcloud.com/users/soundcloud:users:913176346/sounds.rss
import catalogo from './especiales.json' with { type: 'json' }

const perfil = 'https://soundcloud.com/meditaciones-fe-cristiana/'
export const especiales = catalogo.map(({ id, nombre, lista, pistas }) => {
  const episodios = pistas.map((pista, indice) => ({
    id: 'especial-' + pista.id,
    canal: 'especial',
    serie: id,
    coleccion: nombre,
    numero: indice + 1,
    titulo: pista.titulo,
    duracion: pista.duracion,
    origen: perfil + pista.ruta,
    audio: 'https://feeds.soundcloud.com/stream/' + pista.id + '-meditaciones-fe-cristiana-' + pista.ruta + '.mp3',
    temas: ['Meditaciones especiales', nombre],
  }))
  return {
    id,
    nombre,
    origen: perfil + 'sets/' + lista,
    episodios,
    duracion: episodios.reduce((total, e) => total + e.duracion, 0),
  }
})
export const pistas = especiales.flatMap((serie) => serie.episodios)
export const porId = new Map(pistas.map((e) => [e.id, e]))

// El progreso conserva el orden de escucha. Dar preferencia al audio activo.
export function continuar(serie, reproductor) {
  function enCurso(e) {
    if (e?.serie !== serie.id) return false
    const actual = e.id === reproductor.episodio?.id
    const t = actual ? reproductor.posicion : reproductor.progreso[e.id]
    return (actual && reproductor.activo) || (t >= 3 && t < e.duracion - 2)
  }
  if (enCurso(reproductor.episodio)) return reproductor.episodio
  for (const id of Object.keys(reproductor.progreso).reverse()) {
    const e = porId.get(id)
    if (enCurso(e)) return e
  }
  return null
}
