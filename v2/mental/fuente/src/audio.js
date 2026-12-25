import { useRef, useCallback, useState, useEffect } from 'react'
import { recuperarAudio, memoriaAudio } from './memoriaAudio'
import { crearSesion } from './sesionAudio'
import { tituloFuente } from './canales'
import { guardar, leer } from './almacen'

export function useAudio() {
  const audio = useRef(null)
  const [sesion] = useState(() => crearSesion(navigator))
  // En un arranque nuevo solo mostramos el reproductor. El archivo, los
  // controles del sistema y la sesión de audio esperan al toque en Reproducir.
  const [inicio] = useState(() => recuperarAudio(leer('reproductor', null)))
  const [memoria] = useState(() => memoriaAudio(inicio, guardar))
  const actual = useRef(inicio?.e ?? null)
  const irA = useRef(inicio?.segundo ?? null)
  const intento = useRef(0)
  const [episodio, elegir] = useState(inicio?.e ?? null)
  const [estado, estadoA] = useState('pausa')
  const [posicion, mover] = useState(inicio?.segundo ?? 0)
  const [duracion, dura] = useState(inicio?.duracion ?? 0)
  const [velocidad, ritmo] = useState(() => leer('velocidad', 1))
  const [progreso, progresar] = useState(() => leer('progreso', {}))
  const tiempos = useRef(progreso)
  const ultimo = useRef(0)
  // Pausas pedidas por la persona (botón, pantalla de bloqueo, cambio de pista).
  const pausaPropia = useRef(false)
  const rescate = useRef({ veces: 0, desde: 0, dispositivo: 0 })
  const guardarTiempo = useCallback((fin = false) => {
    const a = audio.current,
      e = actual.current
    if (!a || !e || a.error) return
    const t = Math.floor(irA.current ?? a.currentTime)
    if (!fin && !a.ended && (!Number.isFinite(t) || (a.readyState === 0 && irA.current === null)))
      return
    const segundo = fin || a.ended ? 0 : t
    if (fin || a.ended) memoria.quitar()
    else memoria.registrar(e, t, a.duration)
    if (tiempos.current[e.id] === segundo) return
    const anterior = { ...tiempos.current }
    delete anterior[e.id]
    const siguientes = Object.entries(anterior).slice(-199)
    siguientes.push([e.id, segundo])
    tiempos.current = Object.fromEntries(siguientes)
    progresar(tiempos.current)
    guardar('progreso', tiempos.current)
    ultimo.current = Date.now()
  }, [memoria])
  const reproducir = useCallback(() => {
    const a = audio.current
    const e = actual.current
    if (!a || !e) return
    const n = ++intento.current
    sesion.preparar()
    // Volver a anunciar la carátula cuando el sistema recupera la sesión de audio.
    if (navigator.mediaSession && window.MediaMetadata) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: e.titulo,
          artist: tituloFuente(e),
          album: 'Oración mental',
          artwork: [180, 192, 512].map(tamano => ({
            src: new URL('./verde-' + tamano + '.png', document.baseURI).href,
            type: 'image/png',
            sizes: tamano + 'x' + tamano,
          })),
        })
      } catch {}
    }
    estadoA('cargando')
    a.play().catch((error) => {
      if (n !== intento.current || !actual.current) return
      sesion.liberar()
      estadoA(error.name === 'NotAllowedError' || error.name === 'AbortError' ? 'pausa' : 'error')
    })
  }, [sesion])
  const empezar = useCallback(
    (e, reintentar = false) => {
      const a = audio.current
      if (!e || !a) return
      const misma = actual.current?.id === e.id
      if (!misma || reintentar || a.error || !a.getAttribute('src')) {
        guardarTiempo()
        ++intento.current
        pausaPropia.current = true
        a.pause()
        actual.current = e
        elegir(e)
        const t = (misma ? irA.current : null) ?? tiempos.current[e.id] ?? 0
        irA.current = t
        mover(t)
        dura(e.duracion)
        if (!misma) memoria.registrar(e, t, e.duracion)
        a.src = e.audio
        a.playbackRate = velocidad
      }
      reproducir()
    },
    [guardarTiempo, reproducir, velocidad, memoria],
  )
  const pausar = useCallback(() => {
    if (!actual.current || audio.current.ended) return
    ++intento.current
    pausaPropia.current = true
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
    memoria.quitar()
    actual.current = null
    irA.current = null
    elegir(null)
    estadoA('pausa')
    mover(0)
    dura(0)
    pausaPropia.current = true
    a.pause()
    a.removeAttribute('src')
    a.load()
    sesion.liberar('none')
    try {
      if (navigator.mediaSession) {
        navigator.mediaSession.metadata = null
      }
    } catch {}
  }, [guardarTiempo, sesion, memoria])
  const alternar = useCallback(
    (e) => {
      const a = audio.current
      const pista = e || actual.current
      if (!a || !pista) return
      // WebKit puede conservar paused=false después de que falle la carga.
      const fallo = !!a.error || estado === 'error'
      if (actual.current?.id === pista.id && !fallo && !a.ended && (!a.paused || estado === 'cargando')) pausar()
      else empezar(pista, fallo)
    },
    [empezar, pausar, estado],
  )
  const saltar = useCallback((t) => {
    const a = audio.current
    if (!a || !actual.current || !Number.isFinite(t)) return
    const destino = Math.min(
      Math.max(0, t),
      Number.isFinite(a.duration) ? a.duration : duracion || actual.current.duracion || t,
    )
    if (a.readyState < 1) irA.current = destino
    else a.currentTime = destino
    mover(destino)
    memoria.registrar(actual.current, destino, a.duration || duracion)
  }, [memoria, duracion])
  // Elegir una pista o mover la onda antes del primer toque en Reproducir
  // no solicita un MP3, ni inicia una sesión de audio en segundo plano.
  function preparar(e, segundo = tiempos.current[e.id] || 0) {
    if (e.id === actual.current?.id) return saltar(segundo)
    cerrar()
    const t = Math.max(0, Math.min(segundo, e.duracion || segundo))
    actual.current = e
    irA.current = t
    elegir(e)
    mover(t)
    dura(e.duracion)
    memoria.registrar(e, t, e.duracion)
  }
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
        if (t && (!Number.isFinite(a.duration) || t < a.duration)) saltar(t)
        else mover(0)
        a.playbackRate = leer('velocidad', 1)
      },
      durationchange: duracionReal,
      timeupdate: () => {
        if (!actual.current || irA.current !== null || !Number.isFinite(a.currentTime)) return
        // Los indicadores muestran segundos enteros. Evitar repintar la lista con cada fracción.
        mover(Math.floor(a.currentTime))
        if (!a.error && !a.ended && a.readyState > 0)
          memoria.registrar(actual.current, a.currentTime, a.duration)
        if (Date.now() - ultimo.current > 5000) recordar()
      },
      seeked: recordar,
      playing: () => {
        pausaPropia.current = false
        if (actual.current && !a.paused) {
          recordar()
          sesion.sonando()
          estadoA('sonando')
        }
      },
      waiting: () => {
        if (actual.current && !a.paused) estadoA('cargando')
      },
      pause: () => {
        const propia = pausaPropia.current
        pausaPropia.current = false
        if (actual.current && a.paused && !a.ended && !a.error) {
          // En iPhone, al cerrar otra app instalada desde Safari el sistema
          // pausa el audio de las demás. Si estamos en segundo plano y la
          // pausa no la pidió la persona, reanudar en el mismo punto.
          // No se reanuda si acaban de quitarse los auriculares.
          const r = rescate.current
          const ahora = Date.now()
          if (ahora - r.desde > 60000) Object.assign(r, { veces: 0, desde: ahora })
          if (
            !propia &&
            document.visibilityState === 'hidden' &&
            ahora - r.dispositivo > 2000 &&
            r.veces < 5
          ) {
            r.veces++
            const n = intento.current
            setTimeout(() => {
              if (
                n === intento.current &&
                actual.current &&
                a.paused &&
                !a.ended &&
                !a.error &&
                ahora - rescate.current.dispositivo > 2000 &&
                Date.now() - rescate.current.dispositivo > 2000
              )
                reproducir()
            }, 400)
            return
          }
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
    const cambioSalida = () => {
      rescate.current.dispositivo = Date.now()
    }
    navigator.mediaDevices?.addEventListener?.('devicechange', cambioSalida)
    const acciones = {
      play: () => empezar(actual.current),
      pause: pausar,
      // Una orden de detener del sistema debe parar el sonido sin borrar la
      // pista que el usuario dejó abierta. Solo la X descarta el reproductor.
      stop: pausar,
      seekbackward: () => saltar((irA.current ?? a.currentTime) - 15),
      seekforward: () => saltar((irA.current ?? a.currentTime) + 15),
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
      navigator.mediaDevices?.removeEventListener?.('devicechange', cambioSalida)
      for (const k of Object.keys(acciones))
        try {
          navigator.mediaSession?.setActionHandler(k, null)
        } catch {}
    }
  }, [empezar, guardarTiempo, pausar, saltar, memoria, reproducir, sesion])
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
    preparar,
    cerrar,
    empezar,
    saltar,
    cambiarRitmo,
  }
}
