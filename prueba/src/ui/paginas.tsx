import {
  createElement,
  createContext,
  memo,
  useContext,
  useDeferredValue,
  Fragment,
  type ReactNode,
} from 'react';
import { book, menuExamen, paths, type NodeData } from '../modelo';
import { Hoy } from './hoy';
import { Resultados } from './buscador';
import { fold } from '../../../utilidades.js';
import type { Personal } from '../datos';
import { Icon, Dibujo } from './elementos';

export const Stars = createContext<{ items: string[]; toggle: (key: string) => void }>({
  items: [],
  toggle: () => {},
});
export function Estrella({ href, title }: { href: string; title: string }) {
  const { items, toggle } = useContext(Stars);
  const active = items.includes(href);
  return (
    <button
      type="button"
      className={'fav' + (active ? ' on' : '')}
      data-k={href}
      data-t={title}
      aria-pressed={active}
      aria-label={(active ? 'Quitar de favoritas' : 'Guardar en favoritas') + ' · ' + title}
      onClick={() => toggle(href)}
    >
      <Dibujo d={paths.get('favoritas')!} />
    </button>
  );
}
const resumenExamen = menuExamen.slice(1).map(({ title }) => title).join(' · ');

// React conserva la posición del texto al cambiar de favorita. Solo se montan
// los párrafos del capítulo visible, incluidas las versiones en latín.
function render(id: string, n: NodeData, i: number): ReactNode {
  if (typeof n === 'string') return n;
  const [tag, attrs, children] = n;
  if (tag === 'star') return <Estrella key={i} href={attrs['data-k']} title={attrs['data-t']} />;
  if (id === 'c12' && tag === 'nav' && attrs.className === 'mini')
    return (
      <nav {...attrs} key={i}>
        <ol>
          {menuExamen.map(({ href, title }) => (
            <li key={href}>
              <a href={'#' + href}>{title}</a>
            </li>
          ))}
        </ol>
      </nav>
    );
  return createElement(tag, { ...attrs, key: i }, ...children.map((child, j) => render(id, child, j)));
}
export const Capitulo = memo(({ id }: { id: string }) => <>{render(id, book.chapters[id].body, 0)}</>);
function Row({
  href,
  title,
  hint,
  number,
  extra = '',
  symbol,
}: {
  href: string;
  title: string;
  hint?: string;
  number?: string;
  extra?: string;
  symbol?: ReactNode;
}) {
  return (
    <a className={'row ' + extra} href={'#' + href}>
      {symbol && <span className="ic">{symbol}</span>}
      {number && <span className={'n' + (number === '✠' ? ' x' : '')}>{number}</span>}
      <span className="t">
        {title}
        {hint && <small>{hint}</small>}
      </span>
      <span className="ch" aria-hidden="true">
        ›
      </span>
    </a>
  );
}

type Resume = { title: string; mark: string } | null | undefined;
export function Portada({
  data,
  resume,
  install,
}: {
  data: Personal;
  resume: Resume;
  install?: () => void;
}) {
  const guia=data.vida.guia;
  const total = data.intentions.length,
    count = data.done.length;
  const hint = !total
    ? 'Las personas por las que rezas cada día'
    : count === total
      ? 'Hoy ya has rezado por todas'
      : 'Hoy llevas ' + count + ' de ' + total;
  return (
    <>
      <Hoy/>
      <div className="list" id="hint">
        <Row href="plan" title="Mi plan de vida" symbol={<Icon name="calendar-check"/>}/>
        {guia&&!guia.final&&<Row href="guia" title="Continuar el Rosario" hint={book.rosary[guia.grupo].title+' · '+(guia.misterio+1)+'º misterio · '+guia.cuenta+'/10'} symbol={<Dibujo d={book.icons.rosary}/>}/>}
        <Row
          href="intenciones"
          title="Mis intenciones"
          hint={hint}
          symbol={<Dibujo d={paths.get('intenciones')!} />}
        />
        {resume && (
          <Row
            href={resume.mark}
            title="Continuar leyendo"
            hint={resume.title}
            symbol={<Icon name="bookmark" />}
          />
        )}
      </div>
      <div className="cabecera-lista">
        <h2 className="lh">Por capítulos</h2>
        <a className="tool" href="#favoritas" aria-label="Favoritas">
          <Dibujo d={paths.get('favoritas')!} ico />
        </a>
      </div>
      <div className="list">
        {book.home.map((item) => (
          <Row key={item.href} {...item} hint={item.href === 'c12' ? resumenExamen : item.hint} />
        ))}
      </div>
      <p className="nota-prueba">Versión de prueba · Datos independientes<br/><a href="../react/">Abrir la versión habitual</a></p>
      {install && (
        <p className="inst" id="inst">
          <button type="button" onClick={install}>
            <Icon name="download" />
            Instalación y uso sin conexión
          </button>
        </p>
      )}
    </>
  );
}

const Indice = memo(function Indice() {
  return (
    <div id="azi">
      <p className="intro">
        Índice por títulos y primeras palabras. Los comienzos de las oraciones aparecen en cursiva.
      </p>
      <nav className="letters" aria-label="Letras del índice">
        {book.index.map(({ letter, id }) => (
          <a key={id} href={'#buscar/' + id}>
            {letter}
          </a>
        ))}
      </nav>
      {book.index.map(({ id, letter, items }) => (
        <Fragment key={id}>
          <h3 className="azl" id={id}>
            {letter}
          </h3>
          <div className="list">
            {items.map((e, i) => (
              <Row key={i} href={e.href} title={e.title} extra={e.italic ? 'q' : ''} />
            ))}
          </div>
        </Fragment>
      ))}
    </div>
  );
});
export function Buscar({ query, change }: { query: string; change: (q: string) => void }) {
  const term = useDeferredValue(fold(query));
  return (
    <>
      <div className="sbox">
        <Icon name="search" />
        <input
          type="search"
          id="q"
          maxLength={160}
          placeholder="Buscar una oración"
          aria-label="Buscar una oración"
          spellCheck={false}
          autoCorrect="off"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(e) => {
            change(e.target.value);
            window.scrollTo(0, 0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
        />
      </div>
      {term ? <Resultados term={term} /> : <Indice />}
    </>
  );
}


export function Vacio({
  section,
  title,
  children,
}: {
  section: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="empty">
      <Dibujo d={paths.get(section)!} />
      <b>{title}</b>
      <p>{children}</p>
    </div>
  );
}
