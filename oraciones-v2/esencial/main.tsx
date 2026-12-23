import './lista.css';
import { adaptarTeclado } from './Teclado';
import '../app/borde-ios.js';
import '../../lector.css';
import '../../movil.css';
import '../app/react.css';
import '../app/copias.css';
import '../app/vida.css';
import '../app/color-app.css';
import { Contexto, momentos, type Vida } from '../app/vida';
import { Plan, Personalizar } from '../app/ui/hoy';
import { Coleccion, EditarPropia, TextoPropio } from '../app/ui/coleccion';
import { Rosario, Misterio } from '../app/ui/misterios';
import { Copias } from '../app/Copias.jsx';
import { copiasOraciones } from '../app/copiasOraciones.js';
import { fondoEfectivo, fondoGuardado } from '../app/fondo';
import { Presencia } from '../app/transiciones';
import { configurarGestos } from '../../gestos.js';
import { createRoot } from 'react-dom/client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { book, indiceCapitulo, valid, defaults, audio, type Prefs, type DialogName } from '../app/modelo';
import {
  namespace,
  keep,
  read,
  cargarPersonal,
  guardarPersonal,
  previous,
  combine,
  startDay,
  type Personal,
} from '../app/datos';
import { now } from '../../utilidades.js';
import { useNavigation } from '../app/navegacion';
import { PanelLibro, AjustesLectura, Grupo, Fila } from './menus/Menus';
import { useAjusteMenus } from './menus/Desenfoque';
import { PanelVoz } from './menus/Voz';
import { apple } from '../app/modelo';
import { SCREEN_READER } from '../app/voz.js';
import { VersionElegida } from './menus/Version';
import { version } from '../package.json';
import { titles } from '../app/modelo';
import { Cabecera, Navegacion, EnlaceMenu } from './Barras';
import { Portada } from './Portada';
import { Capitulo, Stars, Buscar } from '../app/ui/paginas';
import { Intenciones } from '../app/ui/intenciones';

import { Dialogo } from '../app/ui/dialogos';
import { Button, LinkRow } from '../app/ui/elementos';
import { useVoice, Reproductor } from '../app/ui/voz';
import { Instalar, useInstall } from '../app/ui/instalar';

import './estilo.css';

configurarGestos(window);
titles.ajustes = 'Ajustes';

function useKeepAwake(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined,
      pending = false,
      cancelled = false;
    const request = async () => {
      if (document.hidden || pending || (lock && !lock.released)) return;
      pending = true;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (cancelled) void lock.release();
      } catch {
        /* El ahorro de batería puede impedir mantener la pantalla encendida. */
      } finally {
        pending = false;
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      cancelled = true;
      void lock?.release();
      document.removeEventListener('visibilitychange', request);
    };
  }, [active]);
}

// Sigue en directo el modo claro u oscuro del iPhone, también con la app abierta.
function useOscuro() {
  const consulta = window.matchMedia?.('(prefers-color-scheme: dark)');
  const [oscuro, setOscuro] = useState(() => Boolean(consulta?.matches));
  useEffect(() => {
    if (!consulta) return;
    const cambio = () => setOscuro(consulta.matches);
    consulta.addEventListener('change', cambio);
    return () => consulta.removeEventListener('change', cambio);
  }, [consulta]);
  return oscuro;
}

const guardados = read<Partial<Prefs>>('ajustes', {});
const theme = guardados.theme === undefined ? defaults.theme : fondoGuardado(guardados.theme);
if (guardados.theme && guardados.theme !== theme) keep('ajustes', { ...guardados, theme });

function App() {
  const ajusteMenus = useAjusteMenus();
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [panel, setPanel] = useState(false);
  const [versionAbierta, verVersion] = useState(false);
  const [focus, setFocus] = useState(false);
  const [message, setMessage] = useState('');
  const [prefs, setPrefs] = useState<Prefs>(() => ({ ...defaults, ...guardados, theme }));
  const timeout = useRef(0);
  const notify = useCallback((text: string) => {
    clearTimeout(timeout.current);
    setMessage(text);
    if (text) timeout.current = window.setTimeout(() => setMessage(''), 3200);
  }, []);

  const [query, setQuery] = useState('');
  const [data, setData] = useState<Personal>(() => cargarPersonal(now(), valid));
  const [source, setSource] = useState<Personal | null>(null);
  const [canCopy, setCanCopy] = useState(false);
  const [active, setActive] = useState('');
  const save = (value: Personal) => {
    if (!guardarPersonal(value)) {
      notify('El navegador no ha podido guardar los cambios en este dispositivo.');
      return false;
    }
    setData(value);
    return true;
  };
  useEffect(() => {
    let timer = 0;
    function refresh() {
      clearTimeout(timer);
      const day = now();
      setData((old) => startDay(old, day));
      if (!data.imported) {
        const prior = previous(day, valid);
        setCanCopy(!!(prior.favorites.length || prior.intentions.length));
      } else setCanCopy(false);
      const next = new Date();
      next.setHours(24, 0, 0, 100);
      timer = window.setTimeout(refresh, Math.max(next.getTime() - Date.now(), 500));
    }
    const resume = () => {
      if (!document.hidden) refresh();
    };
    refresh();
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', refresh);
    };
  }, [data.imported]);
  function guardar(v:Vida){
    const actualizado=startDay({...data,vida:v},now());
    return save(actualizado);
  }
  function toggleFavorite(href: string) {
    if (!valid.has(href)) return;
    const favorites = data.favorites.includes(href)
      ? data.favorites.filter((h) => h !== href)
      : [href, ...data.favorites];
    save({ ...data, favorites });
  }
  const voice = useVoice(prefs, notify, () => {
    setPanel(false);
    setDialog('screen');
  });
  const app = useInstall();
  function open(name: DialogName | null) {
    voice.player.stopPreview();
    setPanel(false);
    verVersion(false);
    if (name === 'more') setActive(nav.entry()?.href || '');
    if (name === 'copy') setSource(previous(data.day, valid));
    setDialog(name);
    notify('');
  }
  const close = () => open(null);

  const nav = useNavigation(
    () => {
      close();
      setFocus(false);
      voice.player.stop();
    },
    () => setQuery(''),
    () => open('lectura'),
  );
  const [recuperacion, restaurada] = useState(0);
  const [copias] = useState(() =>
    copiasOraciones(
      namespace(),
      defaults,
      valid,
      (d: { ajustes: Prefs; ultima: { href: string; mark: string } | null }) => {
        voice.player.stop();
        setPrefs(d.ajustes);
        setData(cargarPersonal(now(), valid));
        restaurada((n) => n + 1);
        nav.last.current = d.ultima;
      },
    ),
  );
  useEffect(() => copias.iniciar(), [copias]);
  const { key, reading } = nav.current;
  const copy = canCopy && !data.imported ? () => open('copy') : undefined;
  const puedeOrar=reading||key==='propia';
  useLayoutEffect(() => {
    if (!puedeOrar) setFocus(false);
  }, [puedeOrar]);
  const anchor = useRef<{ node: HTMLElement; top: number; relativo?:boolean } | null>(null);
  function margenLectura(){
    if(document.documentElement.classList.contains('orando'))return parseFloat(getComputedStyle(document.body).paddingTop)||0;
    return (document.getElementById('barra')?.offsetHeight||0)
      +(document.querySelector<HTMLElement>('.pg.on nav.mini')?.offsetHeight||0);
  }
  useKeepAwake((puedeOrar && focus) || key === 'guia');
  const oscuro = useOscuro();
  const fondo = fondoEfectivo(prefs.theme, oscuro);
  useLayoutEffect(() => {
    const root = document.documentElement;
    for (const id of ['blanco', 'claro', 'noche']) root.classList.toggle(id, fondo === id);
    root.classList.toggle('just', prefs.align === 'justify');
    root.classList.toggle('orando', focus && puedeOrar);
    root.style.setProperty('--fs', String(prefs.scale));
    root.style.setProperty('--tlh', String(prefs.line));
    document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content =
      getComputedStyle(root).getPropertyValue('--cielo').trim();
    document.querySelector<HTMLMetaElement>('meta[name=color-scheme]')!.content =
      fondo === 'noche' ? 'dark' : 'light';
    if (anchor.current?.node.isConnected)
      window.scrollBy(0, anchor.current.node.getBoundingClientRect().top - anchor.current.top
        - (anchor.current.relativo ? margenLectura() : 0));
    anchor.current = null;
  }, [prefs, focus, puedeOrar, fondo]);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (document.querySelector('dialog.em-hoja[open]')) return;
      if (focus && ['Escape','Enter','Tab',' '].includes(e.key)) {
        if(e.key!=='Tab')e.preventDefault();
        concentrar(false);return;
      }
      if (e.key === 'Escape' && !dialog) {
        if (panel) setPanel(false);
        else if (voice.player.active()) voice.player.stop();
        else setFocus(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        nav.go('buscar');
      }
    };
    const volver = (e:MouseEvent) => {
      if(e.target instanceof Element && e.target.closest('dialog'))return;
      e.preventDefault();e.stopPropagation();concentrar(false);
    };
    if(focus) document.addEventListener('click', volver, true);
    document.addEventListener('keydown', handle);
    return () => {
      document.removeEventListener('click', volver, true);
      document.removeEventListener('keydown', handle);
    };
  }, [dialog, panel, voice.player, key, focus]);
  function change(values: Partial<Prefs>) {
    const node = reading && nav.top();
    if (node) anchor.current = { node, top: node.getBoundingClientRect().top };
    if ('voice' in values || 'rate' in values) voice.player.stop();
    const settings = { ...prefs, ...values };
    setPrefs(settings);
    if (!keep('ajustes', settings)) notify('No se pudieron guardar los ajustes.');
  }
  function concentrar(next:boolean){
    const margen=margenLectura();
    const node=Array.from(document.querySelectorAll<HTMLElement>('.pg.on [data-block],.mioracion p'))
      .find(el=>el.getClientRects().length&&el.getBoundingClientRect().bottom>=margen);
    if(node)anchor.current={node,top:node.getBoundingClientRect().top-margen,relativo:true};
    if(!next)document.getElementById('focus')?.classList.remove('retraido');
    setPanel(false);notify('');setFocus(next);
  }
  function menu() {
    return (
      <>
        {reading && audio && (
          <Button
            icon={voice.playback === 'idle' ? 'volume-2' : 'square'}
            action={() => {
              close();
              if (voice.player.active()) voice.player.stop();
              else voice.player.play();
            }}
          >
            {voice.playback === 'idle' ? 'Escuchar esta oración' : 'Detener lectura'}
          </Button>
        )}
        {reading && active && (
          <Button
            icon={data.favorites.includes(active) ? 'bookmark-check' : 'bookmark'}
            action={() => {
              close();
              toggleFavorite(active);
            }}
          >
            {data.favorites.includes(active) ? 'Quitar de favoritas' : 'Guardar en favoritas'}
          </Button>
        )}
        {reading && (
          <Button action={() => open('jump')} icon="list">
            Índice del capítulo
          </Button>
        )}
        {!reading && nav.resume && (
          <EnlaceMenu to={nav.resume.mark}>Continuar en «{nav.resume.title}»</EnlaceMenu>
        )}
        {copy && (
          <Button action={copy} icon="book-marked">
            Copiar favoritas e intenciones
          </Button>
        )}
        {key !== 'ajustes' && <EnlaceMenu to="ajustes">Ajustes</EnlaceMenu>}
        {key !== 'plan' && <EnlaceMenu to="plan">Mi plan de vida</EnlaceMenu>}
        {key !== 'buscar' && <EnlaceMenu to="buscar">Buscar una oración</EnlaceMenu>}
        {key !== 'favoritas' && <EnlaceMenu to="favoritas">Favoritas</EnlaceMenu>}
        {key !== 'intenciones' && <EnlaceMenu to="intenciones">Mis intenciones</EnlaceMenu>}
        {key !== 'rosario' && <EnlaceMenu to="rosario">Santo Rosario</EnlaceMenu>}
        {key==='c10'&&!data.vida.guia?.final&&<EnlaceMenu to="guia">Rezar con contador</EnlaceMenu>}
        <Button action={() => open('advanced')} icon="settings-2">
          Interlineado y voz
        </Button>
        <Button action={() => open('copias')} icon="clock-3" style="indice-link abrir-copias">
          Copias de seguridad
        </Button>
        <Button action={() => open('install')} icon="download">
          Instalación y uso sin conexión
        </Button>
      </>
    );
  }
  function content() {
    switch (dialog) {
      case 'lectura':
        return (
          <>
            <p className="lead" id="consejo-lectura">
              Dedica unos minutos a leer el Evangelio o unas páginas de un libro espiritual.
            </p>
            <Button action={close} style="btn full">Entendido</Button>
          </>
        );
      case 'copy':
        return (
          source && (
            <>
              <p className="lead">
                En este navegador hay {source.favorites.length}{' '}
                {source.favorites.length === 1 ? 'favorita' : 'favoritas'} y{' '}
                {source.intentions.length}{' '}
                {source.intentions.length === 1 ? 'intención' : 'intenciones'} del libro anterior.
              </p>
              <p className="lead">
                Se añadirán a este libro sin duplicarlas. Los datos del otro libro se conservarán.
                Los cambios posteriores quedarán en cada versión.
              </p>
              <Button
                style="btn principal full"
                icon="check"
                action={() => {
                  close();
                  if (save(combine(data, source))) notify('Favoritas e intenciones copiadas.');
                }}
              >
                Copiar a este libro
              </Button>
              <Button style="btn full" action={close}>
                Cancelar
              </Button>
            </>
          )
        );
      case 'copias':
        return <Copias servicio={copias} />;
      case 'more':
        return menu();
      case 'jump':
        return indiceCapitulo(key).map(({ href, title }) => (
          <LinkRow key={href} to={href}>
            {title}
          </LinkRow>
        ));
      case 'screen':
        return (
          <>
            <p className="lead">
              Desliza dos dedos hacia abajo desde el borde superior de la pantalla.
            </p>
            <article className="texto-voz" lang="es-ES">
              {voice.screen.paragraphs.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </article>
            {voice.screen.sample ? (
              <Button action={() => open('advanced')} style="btn full" icon="chevron-left">
                Volver a los ajustes
              </Button>
            ) : (
              <Button action={close} style="btn full" icon="check">
                Cerrar
              </Button>
            )}
          </>
        );
      case 'install':
        return <Instalar app={app} close={close} />;
    }
  }
  return (
    <div onClick={nav.follow}>
      <a className="skip" href="#contenido">
        Ir al contenido
      </a>
      <Cabecera
        title={nav.title}
        back={nav.back}
        open={open}
        panel={panel}
        toggle={() => setPanel(!panel)}
      />
      {panel && <PanelLibro prefs={prefs} change={change} cerrar={close} mas={() => open('advanced')}/>}
      {versionAbierta && <VersionElegida cerrar={close} ocupada={voice.playback!=='idle'}/>}
      {dialog==='advanced' && <PanelVoz prefs={prefs} cambiar={change} cerrar={close}
        pantalla={apple ? {id:SCREEN_READER, equipo:apple} : undefined}
        prueba={voice.preview} probar={voice.player.testVoice}/>}
      <Contexto.Provider value={{data,guardar,ir:nav.go,aviso:notify}}>
      <main id="contenido" tabIndex={-1}>
        <Stars.Provider value={{ items: data.favorites, toggle: toggleFavorite }}>
          <section
            key={key+':'+recuperacion}
            id={'p-' + key}
            data-key={key}
            className={'pg on' + (key === 'index' ? ' home' : '')}
          >
            {key === 'index' ? (
              <Portada
                data={data}
                resume={nav.resume}
                install={app.installed ? undefined : () => open('install')}
              />
            ) : key === 'ajustes' ? (
              <AjustesLectura letra={() => setPanel(true)} voz={() => open('advanced')}
                copias={() => open('copias')} instalar={() => open('install')}
                actualizar={() => verVersion(true)} version={version}>
                {ajusteMenus}
                <Grupo titulo="Oración">
                  <Fila icono="calendario" texto="Mi plan de vida" abrir={() => nav.go('plan')}/>
                  {copy && <Fila icono="copia" texto="Copiar favoritas e intenciones" abrir={copy}/>}
                </Grupo>
                <Grupo titulo="Accesos de la portada">
                  {momentos.map((texto,i) => <Fila key={texto} icono="ajustes" texto={texto}
                    abrir={() => nav.go('personalizar/'+i)}/>)}
                </Grupo>
              </AjustesLectura>
            ) : key === 'rosario' ? (
              <Rosario/>
            ) : key === 'plan' ? <Plan/>
              : key === 'guia' ? <Misterio/>
              : key === 'propia' ? <TextoPropio id={nav.current.anchor}/>
              : key === 'editar' ? <EditarPropia id={nav.current.anchor}/>
              : key === 'personalizar' ? <Personalizar turno={/^[0-3]$/.test(nav.current.anchor)?Number(nav.current.anchor):0}/>
              : key === 'favoritas' ? <Coleccion copy={copy}/>
              : key === 'intenciones' ? (
              <><h1 className="titular">Mis intenciones</h1>
              <Intenciones
                key={recuperacion}
                data={data}
                save={save}
                copy={copy}
                copias={() => open('copias')}
              /></>
            ) : key === 'buscar' ? (
              <><h1 className="titular">Oraciones<span className="total" aria-label={book.catalogue.length+" entradas del libro"}>{book.catalogue.length}</span></h1><Buscar query={query} change={setQuery} /></>
            ) : (
              <Capitulo id={key} />
            )}
          </section>
        </Stars.Provider>
      </main>
      </Contexto.Provider>
      <Navegacion
        page={key}
        reading={puedeOrar}
        open={open}
        voice={voice}
        focus={focus}
        toggle={() => concentrar(!focus)}
      />
      <Reproductor voice={voice} />
      <span className="sr" role="status">{focus?'En oración. Toca la pantalla para volver a ver los controles.':''}</span>
      <div className="emaviso"  role="status" aria-live="polite" id="aviso">
        {message}
      </div>
      <Presencia>
        {dialog && dialog !== 'advanced' && (
          <Dialogo name={dialog} close={close}>
            {content()}
          </Dialogo>
        )}
      </Presencia>
    </div>
  );
}
adaptarTeclado();
createRoot(document.getElementById('app')!).render(<App />);
