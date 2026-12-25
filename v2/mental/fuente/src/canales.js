// Directorio público de pódcast. El audio se sirve siempre desde el canal.
export const canales = [
  {
    id: 'diez',
    nombre: '10 minutos con Jesús',
    coleccion: 1443244522,
    web: 'https://10minutosconjesus.org/',
    host: 'api.spreaker.com',
  },
  {
    id: 'brage',
    nombre: 'D. José Brage',
    coleccion: 1503745729,
    web: 'https://www.ivoox.com/podcast-meditaciones-diarias_sq_f1874295_1.html',
    host: 'www.ivoox.com',
  },
  {
    id: 'palabra',
    nombre: 'Palabra de Vida',
    predicador: 'D. Jesús Higueras',
    coleccion: 1510293697,
    web: 'https://smcana.es/palabra-de-vida/',
    host: 'www.ivoox.com',
  },
]
const especiales = { id: 'especial', nombre: 'Opus Dei', host: 'feeds.soundcloud.com' }
const ordenCanales = new Map(canales.map((canal, posicion) => [canal.id, posicion]))
export const autor = (id) => (id === especiales.id ? especiales : canales.find((c) => c.id === id))
export function tituloFuente(e) {
  if (e.coleccion) return e.coleccion
  const canal = autor(e.canal)
  return canal.predicador ? canal.nombre + ' · ' + canal.predicador : canal.nombre
}
export const urlCatalogo = (canal) =>
  'https://itunes.apple.com/lookup?id=' +
  canal.coleccion +
  '&entity=podcastEpisode&limit=100&country=es'
export const clave = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
export const dos = (n) => String(n).padStart(2, '0')
export const fechaLocal = (d) => [d.getFullYear(), dos(d.getMonth() + 1), dos(d.getDate())].join('-')
export const hoy = () => fechaLocal(new Date())
export const dia = (iso) => new Date(iso + 'T12:00:00')
const formatos = new Map()
export const fechaLarga = (iso, conDia = true, anio = false) => {
  const clave = Number(conDia) * 2 + Number(anio)
  if (!formatos.has(clave))
    formatos.set(
      clave,
      new Intl.DateTimeFormat('es-ES', {
        weekday: conDia ? 'long' : undefined,
        day: 'numeric',
        month: 'long',
        year: anio ? 'numeric' : undefined,
      }),
    )
  const fecha = formatos.get(clave).format(dia(iso))
  return fecha[0].toUpperCase() + fecha.slice(1)
}
export const reloj = (segundos) => {
  const t = Math.max(0, Math.floor(segundos || 0))
  return Math.floor(t / 60) + ':' + dos(t % 60)
}

const madrid = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const fechada = /^\s*(\d{1,2})[-./](\d{1,2})[-./](\d{4}|\d{2})\b\s*[-–—:]?\s*/
function diaEpisodio(titulo, fecha) {
  // 10mcJ suele publicar la víspera. Respetar la fecha anunciada en el título.
  const m = fechada.exec(titulo)
  if (m) {
    const iso = [m[3].length === 2 ? '20' + m[3] : m[3], dos(m[2]), dos(m[1])].join('-')
    if (fechaLocal(dia(iso)) === iso) return iso
  }
  return madrid.format(new Date(fecha))
}
function tituloLimpio(original) {
  return original
    .normalize('NFC')
    .replace(fechada, '')
    .replace(/^\s*\d{3,5}\.\s*(bis\.)?\s*/i, '')
    .replace(/\s*[-–—|]\s*10\s*(?:min(?:utos)?\.?|['’])\s*con\s*Jes[uú]s\.?\s*$/i, '')
    .replace(/\s*\((?:nueva|editada|reeditada)\s*\d*\)\s*$/i, '')
    .replace(/"([^"]+)"/g, '«$1»')
    .replace(/([^\.])\.$/, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}
const temas = {
  Confianza: /\b(confian|confia|abandon|temor|miedo)/,
  Familia: /\b(familia|matrimonio|espos[ao]|hijos|padres|hogar)/,
  Perdón: /\b(perdon|reconcili|misericordia|confesion)/,
  Oración: /\b(orar|reza|oracion|contempla)/,
  Trabajo: /\b(trabaj|oficio|profesion)/,
  Alegría: /\b(alegr|gozo)/,
  Esperanza: /\besperanza/,
  Sufrimiento: /\b(dolor|sufri|enfermedad|cruz)\w*/,
  'Virgen María': /\b(virgen|maria|nuestra senora)\b/,
  'San José': /\b(san jose|jose de nazaret)\b/,
  Eucaristía: /\b(eucarist|misa\b|comunion|sagrario)/,
  Adviento: /\badviento/,
  Navidad: /\b(navidad|nacimiento de jesus|belen)\b/,
  Cuaresma: /\bcuaresma/,
  Pascua: /\b(pascua|resurreccion)/,
}
function etiquetas(titulo, descripcion) {
  const contexto = clave(titulo + ' ' + (descripcion || '').slice(0, 350))
  return Object.keys(temas).filter((tema) => temas[tema].test(contexto))
}
export function episodios(canal, datos) {
  const resultado = []
  for (const e of datos?.results || []) {
    if (
      e.kind !== 'podcast-episode' ||
      e.collectionId !== canal.coleccion ||
      e.episodeContentType !== 'audio' ||
      !Number.isSafeInteger(e.trackId) ||
      !e.trackName ||
      !Number.isFinite(Date.parse(e.releaseDate))
    )
      continue
    const exclusivo = /\b(mecenas|solo para suscriptores|exclusivo para fans|solo para fans|premium)\b/
    if (
      exclusivo.test(clave(e.trackName)) ||
      /exclusivo para (mecenas|fans|suscriptores)/.test(clave(e.description))
    )
      continue
    let audio
    try {
      audio = new URL(e.episodeUrl)
    } catch {
      continue
    }
    if (audio.protocol !== 'https:' || audio.host !== canal.host || audio.username || audio.password)
      continue
    const titulo = tituloLimpio(e.trackName)
    if (!titulo) continue
    const fecha = diaEpisodio(e.trackName, e.releaseDate)
    const id = canal.id + '-' + e.trackId
    const duracion = Math.round(Number(e.trackTimeMillis) / 1000) || 0
    const temas = etiquetas(titulo, e.shortDescription || e.description)
    const origen = 'https://podcasts.apple.com/es/podcast/id' + canal.coleccion + '?i=' + e.trackId
    resultado.push({ id, canal: canal.id, fecha, titulo, duracion, audio: audio.href, origen, temas })
  }
  return resultado
}
export function combinar(...listas) {
  const unicos = new Map()
  for (const lista of listas) for (const e of lista) if (!unicos.has(e.id)) unicos.set(e.id, e)
  return [...unicos.values()].sort(
    (a, b) => b.fecha.localeCompare(a.fecha) ||
      (ordenCanales.get(a.canal) ?? canales.length) - (ordenCanales.get(b.canal) ?? canales.length),
  )
}
export function buscar(lista, { texto = '', canal = '', fecha = '' }) {
  const palabras = clave(texto).split(/\s+/)
  return lista.filter((e) => {
    if ((canal && e.canal !== canal) || (fecha && e.fecha !== fecha)) return false
    const fuente = autor(e.canal)
    const contenido = clave(
      [e.titulo, fuente.nombre, fuente.predicador, ...e.temas,
        e.fecha && fechaLarga(e.fecha, true, true), e.fecha].join(' '),
    )
    return palabras.every((p) => contenido.includes(p))
  })
}
export async function leerCanal(canal) {
  const abort = new AbortController()
  const limite = setTimeout(() => abort.abort(), 12000)
  try {
    const res = await fetch(urlCatalogo(canal), {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: abort.signal,
      cache: 'no-store',
    })
    if (!res.ok) throw Error('Catálogo no disponible')
    const lista = episodios(canal, await res.json())
    if (!lista.length) throw Error('Sin episodios abiertos')
    return lista
  } finally {
    clearTimeout(limite)
  }
}
