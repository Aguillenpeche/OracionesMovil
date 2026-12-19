import { useRef, useCallback, useState, useEffect } from 'react'
import { crearSesion } from './sesionAudio'
import { tituloFuente } from './canales'
import { guardar, leer } from './almacen'

export function useAudio() {
  const audio = useRef(null)
  const [sesion] = useState(() => crearSesion(navigator))
  const actual = useRef(null)
  const irA = useRef(null)
  const intento = useRef(0)
  const [episodio, elegir] = useState(null)
  const [estado, estadoA] = useState('pausa')
  const [posicion, mover] = useState(0)
  const [duracion, dura] = useState(0)
  const [velocidad, ritmo] = useState(() => leer('velocidad', 1))
  const [progreso, progresar] = useState(() => leer('progreso', {}))
  const tiempos = useRef(progreso)
  const ultimo = useRef(0)
  const guardarTiempo = useCallback((fin = false) => {
    const a = audio.current,
      e = actual.current
    if (!a || !e || irA.current !== null || a.error) return
    const t = Math.floor(a.currentTime)
    if (!fin && !a.ended && (!Number.isFinite(t) || a.readyState === 0)) return
    const segundo = fin || a.ended ? 0 : t
    if (tiempos.current[e.id] === segundo) return
    const anterior = { ...tiempos.current }
    delete anterior[e.id]
    const siguientes = Object.entries(anterior).slice(-199)
    siguientes.push([e.id, segundo])
    tiempos.current = Object.fromEntries(siguientes)
    progresar(tiempos.current)
    guardar('progreso', tiempos.current)
    ultimo.current = Date.now()
  }, [])
  const reproducir = useCallback(() => {
    const a = audio.current
    if (!a || !actual.current) return
    const n = ++intento.current
    sesion.preparar()
    estadoA('cargando')
    a.play().catch((error) => {
      if (n !== intento.current || !actual.current) return
      sesion.liberar()
      estadoA(error.name === 'NotAllowedError' || error.name === 'AbortError' ? 'pausa' : 'error')
    })
  }, [sesion])
  const empezar = useCallback(
    (e) => {
      const a = audio.current
      if (!e || !a) return
      if (actual.current?.id !== e.id || a.error) {
        guardarTiempo()
        ++intento.current
        a.pause()
        actual.current = e
        elegir(e)
        const t = tiempos.current[e.id] || 0
        irA.current = t
        mover(t)
        dura(e.duracion)
        a.src = e.audio
        a.playbackRate = velocidad
        if (navigator.mediaSession && window.MediaMetadata) {
          try {
            navigator.mediaSession.metadata = new MediaMetadata({
              title: e.titulo,
              artist: tituloFuente(e),
              album: 'Oración mental',
              artwork: [
                {
                  src: new URL('./verde-512.png', location.href).href,
                  type: 'image/png',
                  sizes: '512x512',
                },
              ],
            })
          } catch {}
        }
      }
      reproducir()
    },
    [guardarTiempo, reproducir, velocidad],
  )
  const pausar = useCallback(() => {
    ++intento.current
    audio.current.pause()
    sesion.liberar()
    estadoA('pausa')
    guardarTiempo()
  }, [guardarTiempo, sesion])
  const cerrar = useCallback(() => {
    const a = audio.current
    if (!a || !actual.current) return
    // Invalidar primero las promesas de play que puedan terminar más tarde.
    ++intento.current
    guardarTiempo()
    actual.current = null
    irA.current = null
    elegir(null)
    estadoA('pausa')
    mover(0)
    dura(0)
    a.pause()
    a.removeAttribute('src')
    a.load()
    sesion.liberar('none')
    try {
      if (navigator.mediaSession) {
        navigator.mediaSession.metadata = null
      }
    } catch {}
  }, [guardarTiempo, sesion])
  const alternar = useCallback(
    (e) => {
      const a = audio.current
      if (e && actual.current?.id === e.id && (!a.paused || estado === 'cargando')) pausar()
      else empezar(e || actual.current)
    },
    [empezar, pausar, estado],
  )
  const saltar = useCallback((t) => {
    const a = audio.current
    if (!a || !actual.current || !Number.isFinite(t)) return
    const destino = Math.min(
      Math.max(0, t),
      Number.isFinite(a.duration) ? a.duration : actual.current.duracion || t,
    )
    if (a.readyState < 1) irA.current = destino
    else a.currentTime = destino
    mover(destino)
  }, [])
  function cambiarRitmo(n) {
    audio.current.playbackRate = n
    ritmo(n)
    guardar('velocidad', n)
  }
  useEffect(() => {
    const a = audio.current
    const recordar = () => guardarTiempo()
    const desconectar = sesion.escuchar(a, reproducir)
    const duracionReal = () => {
      if (actual.current && Number.isFinite(a.duration) && a.duration > 0) dura(a.duration)
    }
    const eventos = {
      loadedmetadata: () => {
        if (!actual.current || a.readyState < 1) return
        duracionReal()
        const t = irA.current
        irA.current = null
        if (t && t < a.duration - 2) saltar(t)
        else mover(0)
        a.playbackRate = leer('velocidad', 1)
      },
      durationchange: duracionReal,
      timeupdate: () => {
        if (!actual.current || irA.current !== null || !Number.isFinite(a.currentTime)) return
        // Los indicadores muestran segundos enteros. Evitar repintar la lista con cada fracción.
        mover(Math.floor(a.currentTime))
        if (Date.now() - ultimo.current > 5000) recordar()
      },
      playing: () => {
        if (actual.current && !a.paused) {
          sesion.sonando()
          estadoA('sonando')
        }
      },
      waiting: () => {
        if (actual.current && !a.paused) estadoA('cargando')
      },
      pause: () => {
        if (actual.current && a.paused && !a.ended && !a.error) {
          sesion.pausaExterna()
          estadoA('pausa')
          recordar()
        }
      },
      ended: () => {
        if (!actual.current || !a.ended) return
        sesion.liberar('none')
        estadoA('fin')
        guardarTiempo(true)
      },
      error: () => {
        if (a.error && actual.current) {
          sesion.liberar('none')
          estadoA('error')
        }
      },
    }
    for (const [k, v] of Object.entries(eventos)) a.addEventListener(k, v)
    window.addEventListener('pagehide', recordar)
    document.addEventListener('visibilitychange', recordar)
    const acciones = {
      play: () => empezar(actual.current),
      pause: pausar,
      stop: cerrar,
      seekbackward: () => saltar(a.currentTime - 15),
      seekforward: () => saltar(a.currentTime + 15),
      seekto: (detail) => saltar(detail.seekTime),
    }
    for (const [k, v] of Object.entries(acciones))
      try {
        navigator.mediaSession?.setActionHandler(k, v)
      } catch {}
    return () => {
      desconectar()
      for (const [k, v] of Object.entries(eventos)) a.removeEventListener(k, v)
      window.removeEventListener('pagehide', recordar)
      document.removeEventListener('visibilitychange', recordar)
      for (const k of Object.keys(acciones))
        try {
          navigator.mediaSession?.setActionHandler(k, null)
        } catch {}
    }
  }, [empezar, guardarTiempo, pausar, saltar, cerrar, reproducir, sesion])
  useEffect(() => () => sesion.liberar('none'), [sesion])
  return {
    audio,
    episodio,
    estado,
    activo: estado === 'sonando' || estado === 'cargando',
    posicion,
    duracion,
    velocidad,
    progreso,
    alternar,
    cerrar,
    empezar,
    saltar,
    cambiarRitmo,
  }
}
