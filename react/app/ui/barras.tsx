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
          viewBox="10 2 80 88"
          width="33"
          height="36"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M50 44C42 38 30 37 17 39v39c13-2 25-1 33 5 8-6 20-7 33-5V39c-13-2-25-1-33 5Zm0 0v39"
            strokeWidth="7.5"
          />
          <path d="M50 8v22m-8-15h16" stroke="var(--accent)" strokeWidth="7" />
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
        {button('Auto', prefs.theme === 'auto', { theme: 'auto' }, {
          'data-n': 'a',
          'aria-label': 'Automático: claro u oscuro según el iPhone',
          title: 'Claro u oscuro según el iPhone',
        })}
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
  const tab = page==='guia'||page==='c10'?'rosario':['editar','propia'].includes(page)?'favoritas':reading||['plan','personalizar','lectura'].includes(page)?'index':page;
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
