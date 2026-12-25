import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canales, episodios, combinar, buscar, reloj, tituloFuente } from '../src/canales.js'
import { iniciar, restante, pausa } from '../src/tiempo.js'
import inicial from '../src/inicial.json' with { type: 'json' }

const [diez, brage, palabra] = canales
function crear(c = brage, otros = {}) {
  return {
    kind: 'podcast-episode',
    episodeContentType: 'audio',
    collectionId: c.coleccion,
    trackId: 1234,
    trackName: '2474. San José y la confianza',
    releaseDate: '2026-12-17T23:00:00Z',
    episodeUrl: 'https://' + c.host + '/episodio.mp3',
    trackTimeMillis: 1220000,
    ...otros,
  }
}
const lista = (canal, ...items) => episodios(canal, { results: items })

test('10 Minutos con Jesús usa la fecha de la meditación, incluso si se publica la víspera', () => {
  const [m] = lista(
    diez,
    crear(diez, {
      releaseDate: '2026-12-17T18:00:00Z',
      trackName: '18-12-2026 En la escuela de Jesús - 10 Minutos con Jesús',
    }),
  )
  assert.equal(m.fecha, '2026-12-18')
  assert.equal(m.titulo, 'En la escuela de Jesús')
  assert.equal(m.duracion, 1220)
})
test('Las fechas sin prefijo usan la hora de Madrid en invierno y en verano', () => {
  const [a, b] = lista(brage, crear(), crear(brage, { releaseDate: '2026-06-30T22:15:00Z' }))
  assert.equal(a.fecha, '2026-12-18')
  assert.equal(b.fecha, '2026-07-01')
  assert.equal(a.titulo, 'San José y la confianza')
})
test('Se ocultan los episodios reservados y se rechazan otros canales, enlaces y vídeos', () => {
  const malas = [
    { trackName: 'Episodio exclusivo para mecenas' },
    { description: 'Episodio exclusivo para fans' },
    { trackName: 'Solo para suscriptores' },
    { episodeUrl: 'http://www.ivoox.com/ejemplo.mp3' },
    { episodeUrl: 'https://www.ivoox.com.ejemplo.invalid/falso.mp3' },
    { episodeUrl: 'javascript:alert(1)' },
    { collectionId: 345 },
    { releaseDate: 'ayer' },
    { episodeContentType: 'video' },
    { episodeUrl: null },
  ]
  assert.deepEqual(lista(brage, ...malas.map((x) => crear(brage, x))), [])
})
test('Unir actualizaciones no duplica el catálogo, conserva días previos y ordena los canales', () => {
  const [a] = lista(brage, crear())
  const [b] = lista(diez, crear(diez))
  const [c] = lista(palabra, crear(palabra))
  const viejo = { ...b, titulo: 'Título anterior' }
  const extra = { ...b, id: 'otra', fecha: '2026-12-15' }
  assert.deepEqual(combinar([c, a, b], [viejo, extra]), [b, a, c, extra])
})
test('La búsqueda admite acentos, temas, autor, fecha y palabras en distinto orden', () => {
  const [m] = lista(brage, crear(brage, { shortDescription: 'Contemplar la Navidad' }))
  assert.deepEqual(buscar([m], { texto: 'navidad JOSE' }), [m])
  assert.deepEqual(buscar([m], { texto: 'brage confianza', canal: 'brage', fecha: '2026-12-18' }), [m])
  assert.deepEqual(buscar([m], { canal: 'diez' }), [])
  assert.deepEqual(buscar([m], { fecha: '2026-12-11' }), [])
})
test('Palabra de Vida conserva la fecha y puede buscarse por canal y predicador', () => {
  const [m] = lista(palabra, crear(palabra, {
    trackName: 'Viernes 25 de diciembre - Lucas 2, 1-14. Hoy nos ha nacido un Salvador.',
    releaseDate: '2026-12-25T04:00:00Z',
    trackTimeMillis: 203000,
  }))
  assert.equal(m.fecha, '2026-12-25')
  assert.equal(m.duracion, 203)
  assert.equal(tituloFuente(m), 'Palabra de Vida · D. Jesús Higueras')
  assert.deepEqual(buscar([m], { texto: 'higueras salvador', canal: 'palabra' }), [m])
  assert.deepEqual(buscar([m], { canal: 'brage' }), [])
})
test('La instalación incluye los tres canales diarios sin audios ni datos personales', () => {
  for (const c of canales) {
    const grupo = inicial.filter((e) => e.canal === c.id)
    assert.ok(grupo.length >= 7)
    for (const e of grupo) {
      assert.equal(new URL(e.audio).hostname, c.host)
      assert.ok(e.titulo && !/mecenas/i.test(e.titulo))
      assert.ok(!e.description && !e.nota)
      assert.equal(new URL(e.origen).hostname, 'podcasts.apple.com')
    }
  }
})
test('El tiempo de oración continúa sin el audio y se calcula también al apagar la pantalla', () => {
  const t = iniciar(30, 0)
  assert.equal(restante(t, 600000), 1200)
  assert.equal(restante(t, 1800000), 0)
  assert.equal(restante(t, 2100000), 0)
  assert.equal(reloj(restante(t, 600000)), '20:00')
})
test('Pausar el reloj y reanudarlo conserva el tiempo de silencio pendiente', () => {
  const p = pausa(iniciar(30, 0), 1200000)
  assert.equal(restante(p, 3000000), 600)
  const r = pausa(p, 3000000)
  assert.equal(restante(r, 3001000), 599)
  assert.equal(reloj(restante(r, 3001000)), '9:59')
})
