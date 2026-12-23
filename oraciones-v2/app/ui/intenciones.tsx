import { Presencia } from '../transiciones';
import { createPortal } from 'react-dom';
import { useRef, useState, type FormEvent } from 'react';
import { newId, type Personal, type Intention } from '../datos';
import { Icon } from './elementos';
import { Vacio } from './paginas';
import { Dialogo } from './dialogos';

export function Intenciones({
  data,
  save,
  copy,
  copias,
}: {
  data: Personal;
  save: (data: Personal) => boolean;
  copy?: () => void;
  copias: () => void;
}) {
  const [manage, setManage] = useState(false);
  const [edit, setEdit] = useState('');
  const [removing, setRemoving] = useState<Intention>();
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const first = useRef<HTMLInputElement>(null);
  const total = data.intentions.length,
    count = data.done.length,
    complete = count === total;
  function fill(record?: Intention) {
    setName(record?.n || '');
    setReason(record?.i || '');
    setEdit(record?.id || '');
    if (record) first.current?.focus();
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim(),
      i = reason.trim();
    if (!n) {
      first.current?.focus();
      return;
    }
    const intentions = edit
      ? data.intentions.map((t) => (t.id === edit ? { ...t, n, i } : t))
      : [...data.intentions, { id: newId(), n, i }];
    if (save({ ...data, intentions })) {
      fill();
      setManage(false);
      first.current?.blur();
    }
  }
  function remove(id: string) {
    const intentions = data.intentions.filter((t) => t.id !== id);
    if (save({ ...data, intentions, done: data.done.filter((k) => k !== id) })) {
      if (edit === id) fill();
      if (!intentions.length) setManage(false);
    }
    setRemoving(undefined);
  }
  return (
    <div id="intenc">
      {total ? (
        <>
          <div className="ihead">
            <h2 className="lh">
              Hoy rezo por{' '}
              <span aria-live="polite" className={'icnt' + (complete ? ' ok' : '')}>
                {complete ? '✓ todas' : count + ' de ' + total}
              </span>
            </h2>
            <button
              className="imod"
              onClick={() => {
                setManage(!manage);
                if (edit) fill();
              }}
            >
              {manage ? 'Hecho' : 'Editar'}
            </button>
          </div>
          <div className={'list ilist' + (manage ? ' mod' : '')}>
            {data.intentions.map((x) => {
              const done = data.done.includes(x.id);
              return (
                <div
                  key={x.id}
                  className={'row' + (done ? ' hecho' : '') + (x.id === edit ? ' sel' : '')}
                >
                  <button
                    className="t"
                    role={manage ? undefined : 'checkbox'}
                    aria-checked={manage ? undefined : done}
                    onClick={() => {
                      if (manage) fill(x);
                      else
                        save({
                          ...data,
                          done: done ? data.done.filter((k) => k !== x.id) : [...data.done, x.id],
                        });
                    }}
                  >
                    {!manage && <span className="cb" aria-hidden="true" />}
                    <span className="tx">
                      {x.n}
                      {x.i && <small>{x.i}</small>}
                    </span>
                  </button>
                  {manage && (
                    <button
                      className="ix"
                      aria-label={'Quitar a ' + x.n}
                      onClick={() => setRemoving(x)}
                    >
                      <Icon name="trash-2" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <p className="intro">
            {manage
              ? 'Pulsa un nombre para editarlo o la papelera para quitarlo.'
              : 'Marca a cada persona cuando reces por ella. Mañana las casillas volverán a estar vacías.'}
          </p>
          <h2 className="lh">{edit ? 'Editar intención' : 'Añadir a alguien'}</h2>
        </>
      ) : (
        <Vacio section="intenciones" title="Tus intenciones">
          Añade a las personas por las que quieres rezar cada día.
        </Vacio>
      )}
      <form className="ifm" autoComplete="off" onSubmit={submit}>
        <label>
          Nombre
          <input
            ref={first}
            name="n"
            maxLength={60}
            required
            enterKeyHint="next"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.currentTarget.form?.querySelector<HTMLInputElement>('[name=i]')?.focus();
              }
            }}
          />
        </label>
        <label>
          Por qué rezas (opcional)
          <input
            name="i"
            maxLength={120}
            enterKeyHint="done"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <div className="ib">
          <button className="ip" type="submit">
            {edit ? 'Guardar' : 'Añadir'}
          </button>
          {edit && (
            <button className="ic2" type="button" onClick={() => fill()}>
              Cancelar
            </button>
          )}
        </div>
      </form>
      <p className="intro">
        Tus intenciones y sus copias automáticas se guardan en este dispositivo.
      </p>
      <button className="copiar abrir-copias" onClick={copias}>
        <Icon name="clock-3" /> Copias de seguridad
      </button>
      {copy && (
        <button className="copiar" onClick={copy}>
          Copiar favoritas e intenciones
        </button>
      )}
      {/* El aviso queda fuera de la zona de lectura que se desenfoca. */}
      {createPortal(<Presencia>
        {removing && (
          <Dialogo name="delete" close={() => setRemoving(undefined)}>
            <p className="lead">¿Quitar a {removing.n} de tus intenciones?</p>
            <div className="ib">
              <button className="ic2" onClick={() => setRemoving(undefined)}>
                Cancelar
              </button>
              <button className="ip" onClick={() => remove(removing.id)}>
                Quitar
              </button>
            </div>
          </Dialogo>
        )}
      </Presencia>, document.getElementById('app')!)}
    </div>
  );
}
