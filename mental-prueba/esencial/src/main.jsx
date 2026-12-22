import { adaptarTeclado } from './Teclado';
import './borde-ios.js'
import { prepararPantallas } from './arranque'
import { configurarGestos, prepararMenu } from './movil'
import { crearRetroceso, entrar, sinReproductor } from './navegacion'
import { vigilar } from './actualizaciones'
import { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { useCatalogo, useDatos } from './almacen'
import { useAudio } from './audio'
import { combinar, reloj, hoy } from './canales'
import { especiales, pistas } from './especiales'
import { Colecciones, Serie } from './Colecciones'
import { Boton, I } from './iconos'
import { Catalogo, MisNotas, Editor, Mini } from './vistas'
import { Inicio } from './Portada'
import { IndicadorLista } from './IndicadorLista'
import { Reproductor, Ajustes, EnCurso, MasOpciones } from './Esencial'
import { Panel, Apariencia, OpcionesAudio, Calendario, Temporizador, useReloj } from './paneles'
import { raizLectura } from './lectura'
import { Copias, useHistorial } from './Copias'
import { guardarCopia } from './copias'
import './estilo.css'
import { Presencia } from './transiciones'
import { Indicador, usePaso } from './menus/Transiciones'
import './esencial.css'
import { BotonAa } from './menus/Menus'
import { VersionElegida } from './menus/Version'

const tabs = [
  ['inicio', 'Hoy'],
  ['buscar', 'Buscar'],
  ['estrella', 'Favoritas'],
  ['notas', 'Mis notas'],
]
const titulos = Object.fromEntries([
  ...tabs,
  ['especiales', 'Colecciones'],
  ['ajustes', 'Ajustes'],
  ['dia', 'Calendario'],
  ['curso', 'Seguir escuchando'],
  ['player', 'Oración mental'],
  ['nota', 'Mi nota'],
  ['copias', 'Copias de seguridad'],
])
const titulosPanel = {
  opciones: 'Meditación',
  reloj: 'Tiempo de oración',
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
  const [prefs, preferir, adoptarPrefs] = useDatos('aspecto', { letra: 0, tema: 2 })
  const [notas, anotar, adoptarNotas] = useDatos('notas', {})
  const [favs, marcar, adoptarFavs] = useDatos('favoritas', {})
  const datosPersonales = useMemo(
    () => ({ favoritas: favs, notas, aspecto: prefs }),
    [favs, notas, prefs],
  )
  useHistorial(datosPersonales)
  function aplicarCopia(d) {
    adoptarNotas(d.notas)
    adoptarFavs(d.favoritas)
    adoptarPrefs(d.aspecto)
    fallar(false)
  }
  const [ruta, poner] = useState(comienzo)
  const [modal, panel] = useState('')
  const [opcion, opciones] = useState(null)
  const [fallo, fallar] = useState(false)
  const [actualizacion, ofrecer] = useState(null)
  const [filtro, cambiarFiltro] = useState(limpio)
  const [limite, ampliar] = useState(20)
  const contenido = useRef(null)
  const posiciones = useRef({})
  const pila = useRef([])
  const [retroceso] = useState(() => crearRetroceso(navigator.standalone ? null : window.history))
  const [estadoVersion, indicar] = useState('')
  const activando = useRef(false)
  const { vista } = ruta
  const serie = vista === 'serie' && especiales.find((s) => s.id === ruta.id)
  const seccion = tabs.some(([v]) => v === vista) ? vista : pila.current[0]?.vista || 'inicio'
  const titulo = serie ? serie.nombre : titulos[vista]
  const fecha = ruta.fecha || c.fecha
  const lista = useMemo(
    () =>
      combinar(
        c.lista,
        Object.values(favs).filter((e) => e.canal !== 'especial'),
        Object.values(notas).map((n) => n.e).filter((e) => e.canal !== 'especial'),
      ).filter((e) => e.fecha <= c.fecha),
    [c.lista, c.fecha, favs, notas],
  )
  // El calendario solo recoge las meditaciones diarias.
  const biblioteca = useMemo(() => [...lista, ...pistas], [lista])
  const e = p.episodio?.id === ruta.id && p.episodio ? p.episodio : biblioteca.find((x) => x.id === ruta.id)
  const player = vista === 'player'
  const detalle = player || vista === 'nota' || vista === 'copias'
  const mini = !!p.episodio && !player && p.estado !== 'fin'
  const cerrar = () => panel('')
  const posicion = () => Math.max(0, window.scrollY)
  function desplazar(y) {
    window.scrollTo(0, y)
  }
  function ir(destino) {
    pila.current = entrar(pila.current, ruta, destino, posicion())
    cerrar()
    poner({ y: 0, ...destino, nivel: pila.current.length })
  }
  function volver() {
    const anterior = pila.current.pop()
    if (anterior) poner(anterior)
    else pestana('inicio')
  }
  function guardarPosicion() {
    if (!detalle && !ruta.fecha && contenido.current)
      posiciones.current[vista] = { y: posicion(), filtro, limite }
  }
  function pestana(v) {
    if (v === vista && !ruta.fecha) {
      desplazar(0)
      return
    }
    guardarPosicion()
    const guardado = posiciones.current[v]
    cambiarFiltro(guardado?.filtro || limpio)
    ampliar(guardado?.limite || 20)
    pila.current = []
    cerrar()
    poner({ vista: v, y: guardado?.y || 0, nivel: 0 })
  }
  function verDia(d) {
    cerrar()
    if (d === c.fecha) {
      if (vista === 'inicio') desplazar(0)
      else pestana('inicio')
    } else if (vista === 'dia') poner({ ...ruta, fecha: d, y: 0 })
    else ir({ vista: 'dia', fecha: d })
  }
  function cambiarPista(med, reproducir = p.activo) {
    if (!med) return
    if (reproducir) p.empezar(med)
    else p.preparar(med)
    poner({ ...ruta, id: med.id, y: 0 })
  }
  function buscar(canal = '') {
    cambiarFiltro({ ...limpio, canal })
    ampliar(20)
    ir({ vista: 'buscar' })
  }
  function cerrarAudio() {
    p.cerrar()
    pila.current = sinReproductor(pila.current)
    if (player) volver()
  }
  const abrir = (med) => ir({ vista: 'player', id: med.id })
  const nota = (med) => ir({ vista: 'nota', id: med.id })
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
    else {
      if (notas[med.id]) guardarCopia('edicion', datosPersonales).catch(() => {})
      delete nuevas[med.id]
    }
    fallar(!anotar(nuevas))
  }
  useLayoutEffect(() => {
    const estilo = document.documentElement.style
    estilo.fontSize = raizLectura(prefs) + 'px'
    estilo.setProperty('--interlineado-notas', String(prefs.linea ?? 1.62))
    estilo.setProperty('--alinear-notas', prefs.justificado === false ? 'left' : 'justify')
    document.documentElement.dataset.tema = prefs.tema
    const tema = matchMedia('(prefers-color-scheme: dark)')
    const adaptar = () => {
      document.documentElement.dataset.modo = ['blanco','noche',tema.matches ? 'noche' : 'blanco','claro'][prefs.tema]
      const borde = getComputedStyle(document.documentElement).getPropertyValue('--cielo').trim()
      if (borde) document.querySelector('meta[name=theme-color]').content = borde
    }
    adaptar()
    tema.addEventListener('change', adaptar)
    return () => tema.removeEventListener('change', adaptar)
  }, [prefs])
  // Reservar el tamaño real de las barras antes de recuperar la lectura.
  // El temporizador, el minirreproductor y el área segura pueden cambiarlo.
  useLayoutEffect(() => {
    const raiz = contenido.current.parentElement
    const cabecera = raiz.querySelector('header')
    const pie = raiz.querySelector('footer')
    function medir() {
      const superior = Math.ceil(cabecera.getBoundingClientRect().height)
      const inferior = Math.ceil(pie?.getBoundingClientRect().height || 0)
      raiz.style.setProperty('--alto-cabecera', superior + 'px')
      raiz.style.setProperty('--alto-pie', inferior + 'px')
    }
    medir()
    const medidas = new ResizeObserver(medir)
    medidas.observe(cabecera, { box: 'border-box' })
    if (pie) medidas.observe(pie, { box: 'border-box' })
    window.addEventListener('resize', medir)
    window.visualViewport?.addEventListener('resize', medir)
    return () => {
      medidas.disconnect()
      window.removeEventListener('resize', medir)
      window.visualViewport?.removeEventListener('resize', medir)
    }
  }, [ruta, mini, detalle])
  useLayoutEffect(() => {
    document.title = (vista === 'inicio' ? 'Oración mental' : titulo) + ' · Esencial'
    desplazar(ruta.y || 0)
  }, [ruta, vista, titulo])
  usePaso(contenido, ruta, (desde, hasta) => {
    if (desde.vista === hasta.vista && desde.id === hasta.id && desde.fecha === hasta.fecha) return null
    if (!hasta.nivel && !desde.nivel) return 'tab'
    return (hasta.nivel || 0) < (desde.nivel || 0) ? 'back' : 'forward'
  })
  useLayoutEffect(() => {
    const inicio = vista === 'inicio' && !ruta.fecha
    const alVolver = () => retroceso.retroceso(inicio, modal ? salirPanel : volver)
    window.addEventListener('popstate', alVolver)
    retroceso.sincronizar(inicio)
    return () => window.removeEventListener('popstate', alVolver)
  }, [ruta, modal, filtro, limite, retroceso])
  useEffect(() => {
    const falloAlGuardar = () => fallar(true)
    window.addEventListener('falloAlGuardar', falloAlGuardar)
    let desmontado = false,
      dejar
    if (
      import.meta.env.PROD &&
      location.protocol !== 'file:' &&
      window.isSecureContext &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker.addEventListener('controllerchange', prepararPantallas)
      prepararPantallas()
      navigator.serviceWorker
        .register('./sw.js', { scope: './', updateViaCache: 'none' })
        .then((reg) => {
          if (!desmontado)
            dejar = vigilar(reg, (instalar) => {
              ofrecer(() => instalar)
              panel('actualizar')
            })
        })
        .catch(() => {})
    }
    return () => {
      desmontado = true
      dejar?.()
      navigator.serviceWorker?.removeEventListener('controllerchange', prepararPantallas)
      window.removeEventListener('falloAlGuardar', falloAlGuardar)
    }
  }, [])
  async function actualizar() {
    if (!actualizacion || activando.current) return
    activando.current = true
    // Se libera el diálogo en el propio toque, aun si el servicio ya cambió.
    salirPanel()
    indicar('Actualizando…')
    let huboActividad = false
    const marcarActividad = () => {
      huboActividad = true
    }
    const eventos = ['pointerdown', 'keydown', 'input']
    eventos.forEach((tipo) => window.addEventListener(tipo, marcarActividad, true))
    try {
      if (!(await actualizacion())) throw Error()
      if (huboActividad || document.querySelector('[data-en-uso], dialog[open]')) {
        indicar('Actualización lista. Se aplicará la próxima vez que abras la app.')
      } else location.reload()
    } catch {
      indicar('No se pudo actualizar. Puedes seguir utilizando esta versión.')
    } finally {
      eventos.forEach((tipo) => window.removeEventListener(tipo, marcarActividad, true))
      activando.current = false
    }
  }
  function elegir(d) {
    if (!['buscar','estrella'].includes(vista)) verDia(d)
    else {
      ampliar(20)
      cambiarFiltro({ ...filtro, canal: filtro.canal === 'especial' ? '' : filtro.canal, fecha: d })
      cerrar()
    }
  }
  function salirPanel() {
    if (modal === 'actualizar') ofrecer(null)
    cerrar()
  }
  const a = {
    catalogo: c,
    serie,
    p,
    r,
    fecha,
    lista,
    biblioteca,
    ir, buscar, cambiarPista, pestana,
    opciones: (med) => { opciones(med); panel('opciones') },
    verSerie: (id) => ir({ vista: 'serie', id }),
    notas,
    favs,
    filtro,
    cambiarFiltro,
    limite,
    ampliar,
    panel,
    verDia,
    abrir,
    nota,
    escuchar,
    favorita,
    apuntar,
    cerrarAudio,
    fallo,
  }
  return (
    <>
      <audio ref={p.audio} preload="none" playsInline x-webkit-airplay="allow" />
      <header className={player ? 'cabecera-player' : ''} data-en-uso={vista !== 'inicio' || p.activo || r.marcha ? 'si' : undefined}>
        <div className={'barra ' + (vista === 'inicio' ? 'portico' : player ? 'con-audio' : '')}>
          {vista === 'inicio' ? (
            <div className="marca">
              <svg className="vela" viewBox="14 2 36 60" aria-hidden="true" focusable="false">
                <path
                  d="M32 3.5c-4.6 5.9-5.9 10.5-3.3 14.4 1.4 2 5.2 2 6.6 0 2.6-3.9 1.3-8.5-3.3-14.4Z"
                  fill="var(--oro)"
                />
                <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M32 19.5v4" strokeWidth="3" />
                  <rect x="22.8" y="25" width="18.4" height="29" rx="4" strokeWidth="5.4" />
                  <path d="M16.4 59.3h31.2" strokeWidth="5.4" />
                </g>
              </svg>
              <span>
                Oración <em>mental</em>
              </span>
            </div>
          ) : (
            <>
              <Boton
                label={player ? 'Minimizar audio' : 'Volver'}
                title={player ? 'Minimizar audio' : 'Volver'}
                n={player ? 'bajar' : 'volver'}
                onClick={volver}
              />
              <h1 key={vista} className={serie ? 'titulo-serie' : undefined}>
                {serie ? titulos.especiales : titulo}
              </h1>
            </>
          )}
          <div className="herramientas">
            {vista === 'inicio' && <Boton label="Temporizador de oración" n="tiempo" size={23} onClick={() => panel('reloj')} />}
            {!player && <BotonAa clase="icono" abierto={modal==='aa'} abrir={() => panel('aa')}/>}
            {player && <Boton n="cerrar" label="Cerrar audio" onClick={cerrarAudio} />}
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
      {estadoVersion && (
        <div role="status" className="aviso-estado">
          {estadoVersion}
          <Boton label="Ocultar mensaje" n="cerrar" size={17} onClick={() => indicar('')} />
        </div>
      )}
      <main
        ref={contenido}
        data-vista={vista}
        className={(detalle ? 'detalle ' : '') + (mini ? 'conmini' : '')}
        key={vista + '-' + (ruta.id || ruta.fecha || '')}
      >
        {fallo && (
          <p className="aviso" role="alert">
            No se han podido guardar los cambios en este dispositivo. Comprueba el espacio disponible.
          </p>
        )}
        {(vista === 'inicio' || vista === 'dia') && <Inicio a={a} />}
        {vista === 'ajustes' && <Ajustes a={a} />}
        {vista === 'curso' && <EnCurso a={a} />}
        {vista === 'especiales' && <Colecciones a={a} />}
        {serie && <Serie a={a} serie={serie} />}
        {['buscar', 'estrella'].includes(vista) && <Catalogo a={a} favoritas={vista === 'estrella'} />}
        {vista === 'notas' && <MisNotas a={a} />}
        {player && e && <Reproductor a={a} e={e} />}
        {vista === 'nota' && e && <Editor a={a} e={e} />}
        {vista === 'copias' && <Copias datos={datosPersonales} aplicar={aplicarCopia} />}
        {detalle && vista !== 'copias' && !e && (
          <button className="sec todo" onClick={volver}>
            Volver
          </button>
        )}
      </main>
      <IndicadorLista ruta={ruta} oculto={!!modal} />
      {(!detalle || mini) && (
        <footer className={detalle ? "breve" : undefined}>
          {mini && <Mini a={a} />}
          {!detalle && (
            <nav ref={prepararMenu} aria-label="Secciones">
              <Indicador desplazamiento={100 * tabs.findIndex(([v]) => v === seccion) + '%'} />
              {tabs.map(([v, t]) => (
                <button
                  key={v}
                  onClick={() => pestana(v)}
                  aria-current={seccion === v ? 'page' : undefined}
                >
                  <I n={v} size={22} />
                  {t}
                </button>
              ))}
            </nav>
          )}
        </footer>
      )}
      {modal==='aa' && <Apariencia prefs={prefs} poner={preferir} cerrar={salirPanel} mas={() => panel('audioLectura')}/>}
      {modal==='audioLectura' && <OpcionesAudio prefs={prefs} poner={preferir} cerrar={salirPanel}
        velocidad={() => panel('velocidad')}
        ajustes={vista==='ajustes' ? null : () => ir({vista:'ajustes'})}
        copias={vista==='copias' ? null : () => ir({vista:'copias'})}/>}
      {modal==='version' && <VersionElegida cerrar={salirPanel} ocupada={p.activo || r.marcha}/>}
      <Presencia>
        {modal && modal!=='aa' && modal!=='audioLectura' && modal!=='version' && (
          <Panel key={modal} titulo={titulosPanel[modal]} cerrar={salirPanel} clase={modal}>
            {modal === 'opciones' && opcion && <MasOpciones a={a} e={opcion} cerrar={cerrar} />}
            {modal === 'calendario' && (
              <Calendario
                lista={vista === 'estrella' ? lista.filter((x) => favs[x.id]) : lista}
                fecha={['buscar','estrella'].includes(vista) ? filtro.fecha || hoy() : fecha}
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
      </Presencia>
    </>
  )
}
// Las pestañas y el reproductor guardan su posición. Evitar que el
// historial la sustituya al retirar la entrada auxiliar con history.back().
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
configurarGestos(document)
adaptarTeclado()
createRoot(document.getElementById('root')).render(<App />)
