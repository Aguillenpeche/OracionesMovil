import {
  createElement,
  createContext,
  memo,
  useContext,
  useDeferredValue,
  Fragment,
  type ReactNode,
} from 'react';
import { book, byHref, paths, type NodeData, type Entry } from '../modelo';
import { daily, matches } from '../../../oraciones.js';
import { formatDate, fold } from '../../../utilidades.js';
import type { Personal } from '../datos';
import { Icon, Dibujo } from './elementos';

export const Stars = createContext<{ items: string[]; toggle: (key: string) => void }>({
  items: [],
  toggle: () => {},
});
function Estrella({ href, title }: { href: string; title: string }) {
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
// En la barra de lectura basta el nombre corto. El índice y los encabezados
// conservan los títulos originales de cada oración.
const titulosExamen: Record<string, string> = {
  'c12/c12-h1': 'Confesión',
  'c12/c12-h2': 'Preguntas',
  'c12/c12-h3': 'Contrición',
  'c12/c12-h5': 'En latín',
  'c12/c12-h6': 'Letanías',
};
const examen = book.catalogue.filter((entry) => entry.key === 'c12');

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
          {examen.map(({ href, title }) => (
            <li key={href}>
              <a href={'#' + href} title={title}>
                {titulosExamen[href] ?? title}
              </a>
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
  const { mystery, anchor, paschal } = daily(data.day);
  const total = data.intentions.length,
    count = data.done.length;
  const hint = !total
    ? 'Las personas por las que rezas cada día'
    : count === total
      ? 'Hoy ya has rezado por todas'
      : 'Hoy llevas ' + count + ' de ' + total;
  return (
    <>
      <section className="hero">
        <time id="fecha-inicio" dateTime={data.day}>
          <Icon name="calendar-days" />
          <span>{formatDate(data.day, true)}</span>
        </time>
        <div className="celebracion">
          <h1 className="ttl">Oraciones de hoy</h1>
          <p id="celebracion-hoy">{mystery}</p>
        </div>
        <div className="accesos">
          <a className="lect" id="t-ros" href={'#' + anchor}>
            <Dibujo d={book.icons.rosary} ico />
            Santo Rosario
          </a>
          <a id="t-ang" href={'#c09/c09-h' + (paschal ? '2' : '1')}>
            <Dibujo d={book.icons.angelus} ico />
            <span>{paschal ? 'Regina Caeli' : 'Ángelus'}</span>
          </a>
        </div>
      </section>
      <div className="list" id="hint">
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
          <Row
            key={item.href}
            {...item}
            hint={
              item.href === 'c12'
                ? 'Confesión · Preguntas · Acto de contrición · Salmo 50 · Letanías de la Humildad'
                : item.hint
            }
          />
        ))}
      </div>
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
export function Favoritas({ copy }: { copy?: () => void }) {
  const { items } = useContext(Stars);
  return (
    <div id="favs">
      {items.length ? (
        <>
          <h2 className="lh">Guardadas</h2>
          <div className="list">
            {items.map((h) => {
              const e = byHref.get(h)!;
              return (
                <div className="row guardada" key={h}>
                  <a href={'#' + h} className="t">
                    {e.title}
                    <small>{e.chapter}</small>
                  </a>
                  <Estrella href={h} title={e.title} />
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <Vacio section="favoritas" title="Tus favoritas">
          Pulsa la estrella junto al título de una oración para guardarla aquí.
        </Vacio>
      )}
      {copy && (
        <button className="copiar" onClick={copy}>
          Copiar favoritas e intenciones
        </button>
      )}
    </div>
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
function Resultados({ term }: { term: string }) {
  const hits: { entry: Entry; rank: number }[] = matches(book.catalogue, term);
  return (
    <div id="res" aria-live="polite">
      {hits.length ? (
        <>
          <h2 className="lh">
            {hits.length} {hits.length === 1 ? 'resultado' : 'resultados'}
          </h2>
          <div className="list">
            {hits.map(({ entry: e, rank }) => (
              <Row
                key={e.href}
                href={e.href}
                title={e.title}
                hint={e.chapter + (rank === 3 ? ' · en el texto' : '')}
              />
            ))}
          </div>
        </>
      ) : (
        <Vacio section="buscar" title="Sin resultados">
          Prueba con otra palabra o con el comienzo de la oración.
        </Vacio>
      )}
    </div>
  );
}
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

export function Rosario({ date, counter }: { date: string; counter: () => void }) {
  const { mystery, anchor } = daily(date);
  return (
    <>
      <div id="rhoy">
        <section className="hero">
          <time dateTime={date}>{formatDate(date)}</time>
          <h1>{mystery}</h1>
          <a href={'#' + anchor}>
            Rezar el Rosario <Icon name="chevron-right" />
          </a>
          <button className="contar" onClick={counter}>
            <Dibujo ico d={book.icons.rosary} />
            Contar avemarías
          </button>
        </section>
      </div>
      <h2 className="lh">Los misterios</h2>
      <div className="list">
        {book.rosary.slice(0, 4).map((e) => (
          <Row key={e.href} {...e} extra={e.href === anchor ? 'actual' : ''} />
        ))}
      </div>
      <h2 className="lh">Para rezarlo</h2>
      <div className="list">
        {book.rosary.slice(4).map((e) => (
          <Row key={e.href} {...e} />
        ))}
      </div>
    </>
  );
}
