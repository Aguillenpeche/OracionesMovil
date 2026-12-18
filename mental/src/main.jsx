import { useState, useMemo, useEffect, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { useCatalogo, useDatos } from './almacen'
import { useAudio } from './audio'
import { combinar, reloj, hoy } from './canales'
import { Boton, I } from './iconos'
import { Inicio, Catalogo, MisNotas, Editor, Reproductor, Mini } from './vistas'
import { Panel, Apariencia, Calendario, Temporizador, useReloj } from './paneles'
import './estilo.css'

const tabs = [
  ['inicio', 'Hoy'],
  ['buscar', 'Buscar'],
  ['estrella', 'Favoritas'],
  ['notas', 'Mis notas'],
]
const titulos = Object.fromEntries([...tabs, ['player', 'Meditación'], ['nota', 'Mi nota']])
const titulosPanel = {
  reloj: 'Tiempo de oración',
  aa: 'Aspecto',
  calendario: 'Calendario',
  velocidad: 'Velocidad',
  borrar: 'Eliminar nota',
  actualizar: 'Nueva versión',
}
const limpio = { texto: '', canal: '', fecha: '' }
const comienzo = { vista: 'inicio', y: 0 }
function App() {
  const c = useCatalogo(),
    p = useAudio(),
    r = useReloj()
  const [prefs, preferir] = useDatos('aspecto', { letra: 0, tema: 0 })
  const [notas, anotar] = useDatos('notas', {})
  const [favs, marcar] = useDatos('favoritas', {})
  const [ruta, poner] = useState(comienzo)
  const [modal, panel] = useState('')
  const [fallo, fallar] = useState(false)
  const [actualizacion, ofrecer] = useState(null)
  const [filtro, cambiarFiltro] = useState(limpio)
  const { vista } = ruta
  const fecha = ruta.fecha || c.fecha
  const lista = useMemo(
    () =>
      combinar(
        c.lista,
        Object.values(favs),
        Object.values(notas).map((n) => n.e),
      ).filter((e) => e.fecha <= c.fecha),
    [c.lista, c.fecha, favs, notas],
  )
  const e = lista.find((x) => x.id === ruta.id) || (p.episodio?.id === ruta.id ? p.episodio : null)
  const player = vista === 'player'
  const detalle = player || vista === 'nota'
  const mini = !!p.episodio && !player && p.estado !== 'fin'
  const cerrar = () => panel('')
  function ir(destino, apilar = true) {
    const siguiente = { y: 0, ...destino }
    if (apilar) {
      history.replaceState({ ...ruta, y: window.scrollY }, '')
      history.pushState(siguiente, '')
    } else history.replaceState(siguiente, '')
    cerrar()
    poner(siguiente)
  }
  function volver() {
    if (ruta.padre) history.back()
    else ir(comienzo, false)
  }
  function pestana(v) {
    if (v === vista && !ruta.fecha) {
      window.scrollTo(0, 0)
      return
    }
    cambiarFiltro(limpio)
    ir({ vista: v }, vista === 'inicio' && v !== 'inicio')
  }
  function verDia(d) {
    ir({ vista: 'inicio', fecha: d === c.fecha ? undefined : d }, !ruta.fecha && d !== c.fecha)
  }
  const abrir = (med) => ir({ vista: 'player', id: med.id, padre: true })
  const nota = (med) => ir({ vista: 'nota', id: med.id, padre: true })
  function escuchar(med) {
    if (p.episodio?.id !== med.id || !p.activo) p.empezar(med)
    abrir(med)
  }
  function favorita(med) {
    const siguientes = { ...favs }
    if (favs[med.id]) delete siguientes[med.id]
    else siguientes[med.id] = med
    marcar(siguientes)
  }
  function apuntar(med, texto) {
    const nuevas = { ...notas }
    if (texto) nuevas[med.id] = { e: med, texto, cuando: Date.now() }
    else delete nuevas[med.id]
    fallar(!anotar(nuevas))
  }
  useLayoutEffect(() => {
    document.documentElement.dataset.letra = prefs.letra
    document.documentElement.dataset.tema = prefs.tema
    const tema = matchMedia('(prefers-color-scheme: dark)')
    const adaptar = () =>
      document
        .querySelector('meta[name=theme-color]')
        .setAttribute(
          'content',
          prefs.tema === 1 || (prefs.tema === 2 && tema.matches) ? '#111e2a' : '#ffffff',
        )
    adaptar()
    tema.addEventListener('change', adaptar)
    return () => tema.removeEventListener('change', adaptar)
  }, [prefs])
  useLayoutEffect(() => {
    document.title = vista === 'inicio' ? 'Oración mental' : titulos[vista] + ' · Oración mental'
    window.scrollTo(0, ruta.y || 0)
  }, [ruta, vista])
  useEffect(() => {
    history.scrollRestoration = 'manual'
    history.replaceState(comienzo, '')
    window.addEventListener('popstate', (ev) => {
      panel('')
      poner(ev.state?.vista ? ev.state : comienzo)
    })
    window.addEventListener('falloAlGuardar', () => fallar(true))
    if (
      import.meta.env.PROD &&
      location.protocol !== 'file:' &&
      window.isSecureContext &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker
        .register('./sw.js', { scope: './', updateViaCache: 'none' })
        .then((reg) => {
          function avisar() {
            if (navigator.serviceWorker.controller && reg.waiting) ofrecer(reg.waiting)
          }
          avisar()
          reg.addEventListener('updatefound', () =>
            reg.installing?.addEventListener('statechange', avisar),
          )
          document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
              avisar()
              reg.update().catch(() => {})
            }
          })
        })
        .catch(() => {})
    }
  }, [])
  useEffect(() => {
    if (actualizacion && !detalle && !p.activo && !r.t && !modal) panel('actualizar')
  }, [actualizacion, detalle, p.activo, r.t, modal])
  function actualizar() {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
      once: true,
    })
    actualizacion.postMessage('activar')
  }
  function elegir(d) {
    if (vista === 'inicio') verDia(d)
    else {
      cambiarFiltro({ ...filtro, fecha: d })
      cerrar()
    }
  }
  function salirPanel() {
    if (modal === 'actualizar') ofrecer(null)
    cerrar()
  }
  const a = {
    catalogo: c,
    p,
    r,
    fecha,
    lista,
    notas,
    favs,
    filtro,
    cambiarFiltro,
    panel,
    verDia,
    abrir,
    nota,
    escuchar,
    favorita,
    apuntar,
    fallo,
  }
  return (
    <>
      <audio ref={p.audio} preload="none" playsInline />
      <header>
        <div className={'barra ' + (vista === 'inicio' ? 'portico' : '')}>
          {vista === 'inicio' ? (
            <div className="marca">
              <img src="./simbolo.svg" alt="" width="36" height="36" />
              <span>
                Oración <em>mental</em>
              </span>
            </div>
          ) : (
            <>
              <Boton label="Volver" n={player ? 'bajar' : 'volver'} onClick={volver} />
              <h1>{titulos[vista]}</h1>
            </>
          )}
          <div className="herramientas">
            {vista === 'inicio' && (
              <Boton
                className={'redondo' + (r.t ? ' marcado' : '')}
                label="Temporizador de oración"
                n="tiempo"
                size={21}
                onClick={() => panel('reloj')}
              />
            )}
            <button
              className="icono redondo aa"
              aria-label="Aspecto y tamaño de letra"
              onClick={() => panel('aa')}
            >
              Aa
            </button>
          </div>
        </div>
        {r.t && (
          <button className="sesion" onClick={() => panel('reloj')}>
            <I n="tiempo" size={17} />
            {!r.queda
              ? 'Tiempo de oración completado'
              : r.marcha
                ? 'Tiempo de oración'
                : 'Temporizador en pausa'}
            <b>{reloj(r.queda)}</b>
            <I n="ir" size={16} />
          </button>
        )}
      </header>
      <main
        className={(detalle ? 'detalle ' : '') + (mini ? 'conmini' : '')}
        key={vista + '-' + (ruta.id || '')}
      >
        {fallo && (
          <p className="aviso" role="alert">
            No se han podido guardar los cambios en este dispositivo. Comprueba el espacio disponible.
          </p>
        )}
        {vista === 'inicio' && <Inicio a={a} />}
        {['buscar', 'estrella'].includes(vista) && <Catalogo a={a} favoritas={vista === 'estrella'} />}
        {vista === 'notas' && <MisNotas a={a} />}
        {player && e && <Reproductor a={a} e={e} />}
        {vista === 'nota' && e && <Editor a={a} e={e} />}
        {detalle && !e && (
          <button className="sec todo" onClick={volver}>
            Volver
          </button>
        )}
      </main>
      {(!detalle || mini) && (
        <footer>
          {mini && <Mini a={a} />}
          {!detalle && (
            <nav aria-label="Secciones">
              {tabs.map(([v, t]) => (
                <button
                  key={v}
                  onClick={() => pestana(v)}
                  aria-current={vista === v ? 'page' : undefined}
                >
                  <I n={v} size={24} />
                  {t}
                </button>
              ))}
            </nav>
          )}
        </footer>
      )}
      {modal && (
        <Panel titulo={titulosPanel[modal]} cerrar={salirPanel} clase={modal}>
          {modal === 'aa' && <Apariencia prefs={prefs} poner={preferir} />}
          {modal === 'calendario' && (
            <Calendario
              lista={vista === 'estrella' ? lista.filter((x) => favs[x.id]) : lista}
              fecha={vista === 'inicio' ? fecha : filtro.fecha || hoy()}
              elegir={elegir}
            />
          )}
          {modal === 'reloj' && <Temporizador r={r} cerrar={cerrar} />}
          {modal === 'velocidad' && (
            <div className="opciones">
              {[0.75, 1, 1.25, 1.5, 1.75, 2].map((n) => (
                <button
                  key={n}
                  aria-pressed={p.velocidad === n}
                  onClick={() => {
                    p.cambiarRitmo(n)
                    cerrar()
                  }}
                >
                  {n === 1 ? 'Normal' : String(n).replace('.', ',') + '×'}
                  {n === p.velocidad && <I n="listo" />}
                </button>
              ))}
            </div>
          )}
          {modal === 'borrar' && (
            <>
              <p className="pista">Se borrará la nota de «{e.titulo}» de este dispositivo.</p>
              <div className="pareja">
                <button className="sec" onClick={cerrar}>
                  Cancelar
                </button>
                <button
                  className="primario peligro"
                  onClick={() => {
                    apuntar(e, '')
                    cerrar()
                    volver()
                  }}
                >
                  Eliminar
                </button>
              </div>
            </>
          )}
          {modal === 'actualizar' && (
            <>
              <p className="pista">Hay una actualización de Oración mental preparada.</p>
              <button className="primario" onClick={actualizar}>
                Actualizar ahora
              </button>
              <button className="todo" onClick={salirPanel}>
                Más tarde
              </button>
            </>
          )}
        </Panel>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
