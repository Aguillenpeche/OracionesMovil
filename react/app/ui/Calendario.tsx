import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { adjacent, formatDate } from '../../../utilidades.js';
import { Icon } from './elementos';
import './calendario.css';

type OpcionProps = {
  title: string;
  detail: string;
  current?: boolean;
  busy: boolean;
  action: () => void;
};

export function OpcionCalendario({ title, detail, current, busy, action }: OpcionProps) {
  return (
    <button
      type="button"
      className="day-option"
      aria-current={current ? 'date' : undefined}
      disabled={busy}
      onClick={action}
    >
      <span>
        {title}
        <small>{detail}</small>
      </span>
      <Icon name="chevron-right" />
    </button>
  );
}

type CalendarProps = {
  current: string;
  today: string;
  days: Map<string, string>;
  go: (date: string) => void;
  busy: boolean;
  notice: ReactNode;
  message: string;
  children?: ReactNode;
  after: ReactNode;
};

// Adaptación del Calendario de lecturas del Misal. Los días proceden del índice local.
// La navegación abre las copias de una fecha sin cargar su contenido ni restaurarlas.
export function Calendario({
  current,
  today,
  days,
  go,
  busy,
  notice,
  message,
  children,
  after,
}: CalendarProps) {
  const [picked, setPicked] = useState(current);
  const yesterday = adjacent(today, -1);
  const list = useRef<HTMLDivElement>(null);
  const detail = !!children;
  useLayoutEffect(() => {
    setPicked(current);
    if (list.current) list.current.scrollTop = 0;
  }, [current, detail]);
  useLayoutEffect(() => {
    if (message && list.current) list.current.scrollTop = 0;
  }, [message]);
  return (
    <>
      <form
        id="calendario-form"
        onSubmit={(e) => {
          e.preventDefault();
          go(picked);
        }}
      >
        <label htmlFor="pickday">Ir a una fecha</label>
        <div className="selector-dia">
          <div className="campo-fecha">
            <input
              type="date"
              disabled={busy}
              id="pickday"
              min="1900-01-01"
              max="2099-12-31"
              required
              value={picked}
              onChange={(e) => setPicked(e.target.value)}
            />
            <span className="fecha-visible" aria-hidden="true">
              <span id="valor-fecha">
                {picked ? picked.split('-').reverse().join('/') : 'dd/mm/aaaa'}
              </span>
              <Icon name="calendar-days" />
            </span>
          </div>
          <button type="submit" disabled={busy}>
            Ir
          </button>
        </div>
      </form>
      <div
        ref={list}
        className="dias-calendario"
        role="region"
        aria-label={detail ? 'Copias del ' + formatDate(current, true) : 'Fechas de las copias'}
        aria-busy={busy}
      >
        {notice}
        {children ||
          Array.from(days, ([k, summary]) => (
            <OpcionCalendario
              key={k}
              title={
                (k === today ? 'Hoy · ' : k === yesterday ? 'Ayer · ' : '') +
                formatDate(k, k.slice(0, 4) !== today.slice(0, 4))
              }
              detail={summary}
              current={k === current}
              busy={busy}
              action={() => go(k)}
            />
          ))}
        {after}
      </div>
    </>
  );
}
