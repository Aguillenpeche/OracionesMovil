import test from 'node:test'
import assert from 'node:assert/strict'
import { crearSesion } from '../src/sesionAudio.js'

function caso() {
  const sistema = Object.assign(new EventTarget(), { type: 'auto', state: 'inactive' })
  const panel = { playbackState: 'none' }
  const audio = { paused: true, ended: false, error: null, getAttribute: () => 'pista.mp3' }
  const control = crearSesion({ audioSession: sistema, mediaSession: panel })
  const cambios = []
  const desconectar = control.escuchar(audio, () => cambios.push('play'))
  const estado = (e) => {
    sistema.state = e
    sistema.dispatchEvent(new Event('statechange'))
  }
  return { sistema, panel, audio, control, cambios, estado, desconectar }
}

test('El audio se solicita al reproducir y se libera al pausar y cerrar', () => {
  const { sistema, panel, control } = caso()
  assert.equal(sistema.type, 'auto')
  assert.equal(panel.playbackState, 'none')
  control.preparar()
  control.sonando()
  assert.equal(sistema.type, 'playback')
  assert.equal(panel.playbackState, 'playing')
  control.liberar()
  assert.equal(sistema.type, 'auto')
  assert.equal(panel.playbackState, 'paused')
  control.preparar()
  control.liberar('none')
  assert.equal(panel.playbackState, 'none')
  assert.equal(sistema.type, 'auto')
})

test('Un corte comunicado por el sistema permite un solo intento cuando vuelve el audio', () => {
  const { control, estado, cambios } = caso()
  control.preparar()
  control.sonando()
  estado('interrupted')
  control.pausaExterna()
  estado('inactive')
  assert.deepEqual(cambios, [])
  estado('active')
  estado('active')
  assert.deepEqual(cambios, ['play'])
})

test('Respeta una pausa manual, el cierre y una pausa normal del sistema', () => {
  for (const motivo of ['pausa', 'cierre', 'externa', 'desmontaje']) {
    const { control, estado, cambios, desconectar } = caso()
    control.preparar()
    control.sonando()
    estado(motivo === 'externa' ? 'inactive' : 'interrupted')
    control.pausaExterna()
    if (motivo === 'pausa') control.liberar()
    if (motivo === 'cierre') control.liberar('none')
    if (motivo === 'desmontaje') desconectar()
    estado('active')
    assert.deepEqual(cambios, [], motivo)
  }
})

test('Sin reintentos si ya ha vuelto a sonar, terminó, falló o se quitó la pista', () => {
  for (const cambio of [{ paused: false }, { ended: true }, { error: {} }, { getAttribute: () => null }]) {
    const { control, estado, cambios, audio } = caso()
    control.preparar()
    estado('interrupted')
    control.pausaExterna()
    Object.assign(audio, cambio)
    estado('active')
    assert.deepEqual(cambios, [])
  }
})

test('Funciona sin las API de sesión y conserva una sesión preexistente', () => {
  for (const entorno of [{}, { get audioSession() { throw new Error('No disponible') } },
    { audioSession: { type: 'play-and-record' } }]) {
    const c = crearSesion(entorno)
    const quitar = c.escuchar({}, () => assert.fail())
    c.preparar()
    c.sonando()
    c.pausaExterna()
    c.liberar()
    quitar()
    if (Object.hasOwn(entorno, 'audioSession') && !Object.getOwnPropertyDescriptor(entorno, 'audioSession').get)
      assert.equal(entorno.audioSession.type, 'play-and-record')
  }
})
