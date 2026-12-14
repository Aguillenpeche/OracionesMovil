import { useState } from 'react';
import { daily } from '../../../oraciones.js';
import { book } from '../modelo';
import { read, keep } from '../datos';
import { Icon, LinkRow } from './elementos';

type Progress = { day: string; group: number; decade: number; count: number };
function initial(day: string): Progress {
  const saved = read<Progress | null>('rosario', null);
  if (
    saved?.day === day &&
    [saved.group, saved.decade, saved.count].every((v) => Number.isInteger(v) && v >= 0) &&
    saved.group < 4 &&
    saved.decade < 5 &&
    saved.count <= 10
  )
    return saved;
  const group = book.rosary.findIndex((x) => x.href === daily(day).anchor);
  return { day, group, decade: 0, count: 0 };
}

export function Contador({ day }: { day: string }) {
  const [progress, setProgress] = useState(() => initial(day));
  const [saved, setSaved] = useState(true);
  const [reset, setReset] = useState<number | null>(null);
  const { count, decade, group } = progress;
  const current = book.mysteries[group][decade];
  function update(change: Partial<Progress>) {
    const next = { ...progress, ...change };
    setProgress(next);
    setSaved(keep('rosario', next));
    setReset(null);
  }
  const begin = (g: number) => update({ group: g, decade: 0, count: 0 });
  return (
    <div className="contador">
      <label>
        <span className="sr">Misterios</span>
        <select
          aria-label="Misterios"
          value={group}
          onChange={(e) => {
            const g = Number(e.target.value);
            if (count || decade) setReset(g);
            else begin(g);
          }}
        >
          {book.rosary.slice(0, 4).map((t, i) => (
            <option value={i} key={t.href}>
              {t.title}
            </option>
          ))}
        </select>
      </label>
      {reset !== null ? (
        <div className="reiniciar">
          <p className="lead">
            ¿Empezar desde el principio con los {book.rosary[reset].title.toLowerCase()}?
          </p>
          <div className="ib">
            <button className="ic2" onClick={() => setReset(null)}>
              Cancelar
            </button>
            <button className="ip" onClick={() => begin(reset)}>
              Empezar
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="misterio">Misterio {decade + 1} de 5</p>
          <h3>{current.title}</h3>
          <p className="referencia">{current.reference}</p>
          <p className="fruto">
            <b>Fruto</b> {current.fruit}
          </p>
          <div className="cuentas" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className={i < count ? 'rezada' : ''} />
            ))}
          </div>
          <p className="progreso" role="status">
            {count} de 10 avemarías
          </p>
          <div className="control">
            <button
              className="paso"
              aria-label="Retroceder una cuenta"
              disabled={!count && !decade}
              onClick={() => update(count ? { count: count - 1 } : { decade: decade - 1, count: 10 })}
            >
              <Icon name="chevron-left" />
            </button>
            {count < 10 ? (
              <button className="sumar" onClick={() => update({ count: count + 1 })}>
                Ave María
              </button>
            ) : decade < 4 ? (
              <button className="sumar" onClick={() => update({ decade: decade + 1, count: 0 })}>
                Siguiente misterio
              </button>
            ) : (
              <a className="sumar" href={'#' + book.ending}>
                Oraciones finales
              </a>
            )}
          </div>
          <p className="lead">
            {!saved
              ? 'No se ha podido guardar el progreso.'
              : count === 0
                ? 'Después del padrenuestro, pulsa «Ave María» una vez por cada avemaría.'
                : count === 10
                  ? 'Al terminar el misterio, reza el Gloria.'
                  : 'Puedes cerrar el contador y continuar hoy en esta misma cuenta.'}
          </p>
          <LinkRow to={book.rosary[group].href}>Ver los misterios</LinkRow>
          {(count > 0 || decade > 0) && (
            <button className="reinicio" onClick={() => setReset(group)}>
              Volver a empezar
            </button>
          )}
        </>
      )}
    </div>
  );
}
