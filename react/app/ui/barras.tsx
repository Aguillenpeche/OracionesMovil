import { version } from '../../package.json';
import { Indicador } from '../transiciones';
import { book, type DialogName, type Prefs } from '../modelo';
import { clamp } from '../../../utilidades.js';
import { Icon, Dibujo } from './elementos';

type HeaderProps = {
  title: string;
  back: string[] | null;
  panel: boolean;
  toggle: () => void;
  open: (name: DialogName) => void;
};
export function Cabecera({ title, back, panel, toggle, open }: HeaderProps) {
  return (
    <header id="barra" className="bar">
      <a className="marca" href="#index" aria-label="Libro de oraciones, portada">
        <svg
          viewBox="0 0 42 39"
          width="38"
          height="36"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 14v19q10-2 19 3 9-5 19-3V14" strokeWidth="2.3" />
          <path
            fill="currentColor"
            stroke="none"
            d="M5 10q8-1 14.8 4.5V32Q14 28 5 29zm32 0q-8-1-14.8 4.5V32Q28 28 37 29z"
          />
          <path d="M21 1v10m-4-7h8" stroke="var(--accent)" strokeWidth="2.6" />
        </svg>
        <span>
          Libro de <strong>oraciones</strong>
        </span>
      </a>
      {back && (
        <a className="back" href={'#' + back[0]}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          <span>{back[1]}</span>
        </a>
      )}
      <span className="bt">{title}</span>
      <div className="acciones">
        <button
          className="opciones"
          onClick={() => open('more')}
          aria-label="Más opciones"
          aria-haspopup="dialog"
        >
          <Icon name="ellipsis" />
        </button>
        <button
          className="aa"
          onClick={toggle}
          aria-expanded={panel}
          aria-controls="ajustes"
          aria-label="Tamaño de letra y fondo"
        >
          <span>Aa</span>
        </button>
      </div>
    </header>
  );
}
export type Change = (values: Partial<Prefs>) => void;
export function Ajustes({
  prefs,
  change,
  advanced,
}: {
  prefs: Prefs;
  change: Change;
  advanced: () => void;
}) {
  const button = (
    label: string,
    on: boolean,
    values: Partial<Prefs>,
    attrs: Record<string, string | number> = {},
  ) => (
    <button
      key={label}
      {...attrs}
      onClick={() => change(values)}
      aria-pressed={on}
      className={on ? 'on' : ''}
    >
      {'data-f' in attrs ? 'A' : label}
    </button>
  );
  return (
    <div id="ajustes" className="panel" role="group" aria-label="Ajustes de lectura">
      <p>Tamaño de letra</p>
      <div className="row">
        {[-1, 0, 1].map((n) => {
          const label = ['Letra más pequeña', 'Tamaño normal', 'Letra más grande'][n + 1];
          return button(
            label,
            Math.sign(prefs.scale - 1) === n,
            { scale: n ? clamp(Math.round(100 * prefs.scale + n * 8) / 100, 0.88, 1.56) : 1 },
            { 'data-f': n, 'aria-label': label },
          );
        })}
      </div>
      <p>Fondo</p>
      <div className="row">
        {button('Blanco', prefs.theme === 'blanco', { theme: 'blanco' }, { 'data-n': 'b' })}
        {button('Claro', prefs.theme === 'claro', { theme: 'claro' }, { 'data-n': '0' })}
        {button('Noche', prefs.theme === 'noche', { theme: 'noche' }, { 'data-n': '1' })}
      </div>
      <p>Texto</p>
      <div className="row">
        {button('Justificado', prefs.align === 'justify', { align: 'justify' }, { 'data-j': '1' })}
        {button('A la izquierda', prefs.align === 'left', { align: 'left' }, { 'data-j': '0' })}
      </div>
      <button className="avanzado" onClick={advanced}>
        Interlineado y voz <span aria-hidden="true">›</span>
      </button>
      <small className="version-app">Versión {version}</small>
    </div>
  );
}

export function Navegacion({
  page,
  focus,
  toggle,
  reading,
}: {
  page: string;
  focus: boolean;
  reading: boolean;
  toggle: () => void;
}) {
  const tab = reading ? (page === 'c10' ? 'rosario' : 'index') : page;
  return (
    <>
      <nav className="tabs" aria-label="Secciones">
        {book.tabs.map(({ href, d, title }) => (
          <a
            href={'#' + href}
            key={href}
            className={href === tab ? 'on' : ''}
            aria-current={href === tab ? 'page' : undefined}
          >
            <Dibujo d={d} />
            <span>{title}</span>
          </a>
        ))}
        <Indicador active={tab} focus={focus} />
      </nav>
      <div className="modo">
        <button
          id="focus"
          type="button"
          className="enoracion"
          hidden={!reading}
          onClick={toggle}
          aria-label={focus ? 'Salir del modo En oración' : 'En oración'}
          aria-pressed={focus}
        >
          <Dibujo d={book.icons.focus} />
          <span>
            En oración<small hidden={!focus}> · Salir</small>
          </span>
        </button>
      </div>
    </>
  );
}
