import { useState, useLayoutEffect, useEffect, useRef } from 'react'
import { Boton, I } from './iconos'
import { hoy, fechaLocal, fechaLarga, dia, reloj } from './canales'
import { iniciar, pausa, restante } from './tiempo'
import { useDatos } from './almacen'
import { PanelAa, Enlace, Hoja, Interlineado } from './menus/Menus'
import { aplicarLectura, tamanoLectura } from './lectura'

export function Panel({ titulo, cerrar, children, clase = '', retirando = false }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (retirando) return
    const d = ref.current
    const anterior = document.activeElement
    d.showModal()
    d.querySelector('h2')?.focus({ preventScroll: true })
    return () => {
      d.close()
      if (anterior instanceof HTMLButtonElement && anterior.isConnected)
        anterior.focus({ preventScroll: true })
    }
  }, [retirando])
  return (
    <dialog
      className={clase + (retirando ? ' retirando' : '')}
      inert={retirando}
      aria-hidden={retirando || undefined}
      ref={ref}
      aria-labelledby="nombre-panel"
      onCancel={(e) => {
        e.preventDefault()
        cerrar()
      }}
      onClick={(e) => {
        if (e.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)
          cerrar()
      }}
    >
      <span className="color-estado-dialogo" aria-hidden="true" />
      <div className="titular">
        <h2 tabIndex="-1" id="nombre-panel">
          {titulo}
        </h2>
        <Boton label="Cerrar" n="cerrar" onClick={cerrar} />
      </div>
      {children}
    </dialog>
  )
}

const fondos = ['blanco','noche','auto','claro']
export function Apariencia({ prefs, poner, mas, cerrar }) {
  return <PanelAa tamano={tamanoLectura(prefs)} justificado={prefs.justificado ?? true}
    fondo={fondos[prefs.tema]} cerrar={cerrar} mas={mas} tituloVoz="Interlineado y audio"
    aplicar={({tamano, fondo, justificado}) => poner(aplicarLectura(prefs,tamano,fondos.indexOf(fondo),justificado))}/>
}

export function OpcionesAudio({ prefs, poner, velocidad, copias, ajustes, cerrar }) {
  return <Hoja titulo="Interlineado y audio" cerrar={cerrar}>
    <Interlineado valor={prefs.linea ?? 1.62} cambiar={linea => poner({...prefs,linea})}/>
    <Enlace texto="Velocidad de reproducción" abrir={velocidad}/>
    {ajustes && <Enlace texto="Ajustes" abrir={ajustes}/>}
    {copias && <Enlace texto="Copias de seguridad" abrir={copias}/>}
  </Hoja>
}

export function Calendario({ lista, fecha, elegir }) {
  const [mes, ponMes] = useState(() => dia(fecha.slice(0, 7) + '-01'))
  const disponibles = new Set(lista.map((e) => e.fecha))
  const mover = (n) => new Date(mes.getFullYear(), mes.getMonth() + n, 1)
  const dias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const primero = [...disponibles].sort()[0] || hoy()
  const anterior = fechaLocal(mes).slice(0, 7) > primero.slice(0, 7)
  const siguiente = fechaLocal(mover(1)) <= hoy()
  return (
    <>
      <div className="mes">
        <Boton n="volver" label="Mes anterior" disabled={!anterior} onClick={() => ponMes(mover(-1))} />
        <strong>{mes.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</strong>
        <Boton n="ir" label="Mes siguiente" disabled={!siguiente} onClick={() => ponMes(mover(1))} />
      </div>
      <div className="dias" key={mes.getTime()}>
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => (
          <b key={x}>{x}</b>
        ))}
        {Array.from({ length: dias }, (_, i) => {
          const iso = fechaLocal(new Date(mes.getFullYear(), mes.getMonth(), i + 1))
          return (
            <button
              key={iso}
              style={!i ? { gridColumn: ((mes.getDay() + 6) % 7) + 1 } : null}
              disabled={!disponibles.has(iso) && iso !== hoy()}
              aria-pressed={iso === fecha}
              aria-label={fechaLarga(iso, true, true)}
              onClick={() => elegir(iso)}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      <button className="sec todo" onClick={() => elegir(hoy())}>
        Ir a hoy
      </button>
    </>
  )
}

export function useReloj() {
  const [t, set] = useDatos('reloj', null)
  const [minutos, cambiar] = useDatos('minutos', 30)
  const [ahora, hora] = useState(Date.now)
  const queda = restante(t, ahora)
  const marcha = !!t?.fin && queda > 0
  useEffect(() => {
    if (!marcha) return
    const tic = () => hora(Date.now())
    tic()
    const id = setInterval(tic, 500)
    document.addEventListener('visibilitychange', tic)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tic)
    }
  }, [marcha])
  useEffect(() => {
    if (t?.fin && queda === 0 && Date.now() - t.fin > 3600000) set(null)
  }, [queda, t, set])
  return {
    t,
    queda,
    minutos,
    cambiar,
    marcha,
    empezar: () => {
      hora(Date.now())
      set(iniciar(minutos))
    },
    parar: () => set(null),
    alternar: () => {
      hora(Date.now())
      set(pausa(t))
    },
  }
}
export function Temporizador({ r, cerrar }) {
  return (
    <>
      <div className="tiempo" role="timer">
        {r.t ? reloj(r.queda) : r.minutos + ':00'}
      </div>
      {!r.t ? (
        <>
          <div className="grupo minutos">
            {[10, 15, 20, 30, 45, 60].map((n) => (
              <button
                key={n}
                aria-label={n + ' minutos'}
                aria-pressed={r.minutos === n}
                onClick={() => r.cambiar(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="pista">
            Cuenta el tiempo de escucha y el de oración en silencio. Al terminar el audio, el reloj
            continúa hasta completar los {r.minutos} minutos.
          </p>
          <button
            className="primario"
            onClick={() => {
              r.empezar()
              cerrar()
            }}
          >
            Empezar la oración
          </button>
        </>
      ) : r.queda > 0 ? (
        <>
          <p className="pista">
            {r.marcha ? 'Tiempo restante' : 'En pausa'} · {r.t.minutos} minutos de oración
          </p>
          <div className="pareja">
            <button className="sec" onClick={r.parar}>
              Finalizar
            </button>
            <button className="primario" onClick={r.alternar}>
              {r.marcha ? 'Pausar' : 'Continuar'}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="pista">Has completado tu tiempo de oración.</p>
          <button
            className="primario"
            onClick={() => {
              r.parar()
              cerrar()
            }}
          >
            Terminar
          </button>
        </>
      )}
    </>
  )
}
