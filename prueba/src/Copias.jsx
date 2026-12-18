import React, { useEffect, useRef, useState } from 'react';
import { Calendario, OpcionCalendario } from './ui/Calendario';
import { Icon } from './ui/elementos';
import { agruparPorFecha } from './historial.js';
import { now, formatDate } from '../../utilidades.js';

const hora = new Intl.DateTimeFormat('es-ES', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const nombres = {
  automatica: 'Automática',
  anterior: 'Cambio anterior',
  manual: 'Manual',
  seguridad: 'Antes de restaurar',
  edicion: 'Antes de editar o borrar',
};
function fechaDe(fila) {
  return fila.fecha
    ? new Date(fila.fecha).toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Archivo seleccionado';
}
function descargar({ datos, nombre }) {
  const blob = new Blob([JSON.stringify(datos)], { type: 'application/json' });
  if (blob.size > 12000000) throw Error();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  (document.querySelector('dialog[open]') || document.body).append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

export function Copias({ servicio }) {
  const [filas, poner] = useState([]);
  const [aviso, avisar] = useState('');
  const [estado, informar] = useState('');
  const [esperando, esperar] = useState(false);
  const [seleccion, elegir] = useState(null);
  const [dia, verDia] = useState(null);
  const [ultima, marcar] = useState(now);
  const [transferencia, transferir] = useState(null);
  const archivo = useRef(null);
  const titulo = useRef(null);
  const ocupado = useRef(false);

  async function hacer(accion, mensaje) {
    if (ocupado.current) return;
    ocupado.current = true;
    esperar(true);
    informar('');
    try {
      await accion();
    } catch (e) {
      informar(e?.aviso || mensaje);
    } finally {
      ocupado.current = false;
      esperar(false);
    }
  }
  async function actualizar() {
    const lista = await servicio.listar();
    poner(lista.filas);
    avisar(lista.aviso || '');
  }
  const consultar = () =>
    hacer(
      actualizar,
      'No se pudo leer el historial. Comprueba el almacenamiento e inténtalo de nuevo.',
    );
  function refrescar(e) {
    // Aunque la lectura local sea instantánea, el giro confirma el toque.
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      e.currentTarget
        .querySelector('svg')
        ?.animate?.([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
          duration: 480,
          easing: 'cubic-bezier(.22,.75,.22,1)',
        });
    }
    consultar();
  }
  useEffect(() => {
    consultar();
  }, []);
  useEffect(() => {
    if (seleccion || transferencia) {
      titulo.current?.focus({ preventScroll: true });
      titulo.current?.scrollIntoView({ block: 'center' });
    }
  }, [seleccion, transferencia]);
  function crear() {
    hacer(async () => {
      await servicio.crear();
      ir(now());
      informar('Copia guardada en este dispositivo.');
      await actualizar();
    }, 'No se pudo crear la copia. Comprueba el espacio disponible.');
  }
  function restaurar(solo = false) {
    hacer(async () => {
      const n = await servicio.restaurar(seleccion, solo);
      elegir(null);
      if (!solo || n > 0) ir(now());
      informar(
        solo
          ? n === 0
            ? 'Todas las intenciones de esta copia ya están en el libro.'
            : n === 1
              ? 'Se ha añadido una intención.'
              : 'Se han añadido ' + n + ' intenciones.'
          : 'Copia restaurada. Para deshacer el cambio, elige «Antes de restaurar».',
      );
      await actualizar();
    }, 'No se pudo restaurar. Revisa los datos y el espacio disponible.');
  }
  function recibir(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (file)
      hacer(
        async () => transferir({ sobre: await servicio.abrir(file) }),
        'El archivo no es válido para esta aplicación. Elige una copia de hasta 12 MB.',
      );
  }
  if (transferencia) {
    const creando = !transferencia.sobre;
    const cancelar = () => {
      transferir(null);
      informar('');
    };
    function enviar(e) {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const clave = f.get('clave');
      if (creando && clave.trim().length < 10) {
        informar('Utiliza al menos 10 caracteres.');
        return;
      }
      if (creando && clave !== f.get('repetir')) {
        informar('Las contraseñas no coinciden.');
        return;
      }
      hacer(
        async () => {
          if (creando) {
            descargar(await servicio.descargar(clave));
            cancelar();
            informar('Guarda el archivo y conserva la contraseña por separado.');
          } else {
            elegir(await servicio.archivo(transferencia.sobre, clave));
            cancelar();
          }
        },
        creando
          ? 'No se pudo crear el archivo cifrado.'
          : 'Contraseña incorrecta o archivo dañado. No se ha modificado nada.',
      );
    }
    return (
      <form className="historial" onSubmit={enviar} autoComplete="off" aria-busy={esperando}>
        <h3 ref={titulo} tabIndex={-1}>
          {creando ? 'Proteger la copia' : 'Abrir copia cifrada'}
        </h3>
        <p>
          {creando
            ? 'El archivo incluye nombres y motivos de oración. Elige una contraseña de al menos 10 caracteres. Si la olvidas, no se podrá abrir el archivo.'
            : 'Escribe la contraseña que elegiste al descargar esta copia. Podrás revisarla antes de restaurar.'}
        </p>
        <label>
          Contraseña
          <input
            type="password"
            name="clave"
            autoComplete="off"
            maxLength={256}
            required
            readOnly={esperando}
          />
        </label>
        {creando && (
          <label>
            Repetir contraseña
            <input
              name="repetir"
              type="password"
              autoComplete="off"
              maxLength={256}
              required
              readOnly={esperando}
            />
          </label>
        )}
        {estado && <p role="alert">{estado}</p>}
        <button className="hist-principal" disabled={esperando} type="submit">
          {esperando ? 'Un momento…' : creando ? 'Guardar archivo cifrado' : 'Abrir copia'}
        </button>
        <button disabled={esperando} type="button" onClick={cancelar}>
          Cancelar
        </button>
      </form>
    );
  }
  if (seleccion)
    return (
      <section className="historial" aria-busy={esperando}>
        <h3 ref={titulo} tabIndex={-1}>
          ¿Restaurar esta copia?
        </h3>
        <div className="hist-dato">
          <strong>{fechaDe(seleccion)}</strong>
          {seleccion.tipo && <span>{nombres[seleccion.tipo]}</span>}
          <span>{seleccion.detalle}</span>
        </div>
        {seleccion.datos.datos.intentions.length > 0 && (
          <>
            <p>
              Puedes añadir solo las intenciones que falten. Se conservarán las actuales y se
              evitarán duplicados por nombre y motivo.
            </p>
            <button
              type="button"
              className="hist-principal"
              disabled={esperando}
              onClick={() => restaurar(true)}
            >
              Añadir intenciones que faltan
            </button>
          </>
        )}
        <p>
          Si restauras todo, se sustituirán los datos de esta prueba, incluidas las oraciones propias, las carpetas y el plan. Antes se guardará una copia para poder volver atrás.
        </p>
        {estado && <p role="alert">{estado}</p>}
        <button type="button" disabled={esperando} onClick={() => restaurar(false)}>
          {esperando ? 'Restaurando…' : 'Restaurar todo'}
        </button>
        <button
          type="button"
          disabled={esperando}
          onClick={() => {
            elegir(null);
            informar('');
          }}
        >
          Cancelar
        </button>
      </section>
    );
  function ir(fecha) {
    informar('');
    if (fecha) marcar(fecha);
    verDia(fecha);
  }
  function revisar(fila) {
    hacer(async () => {
      const datos = await servicio.preparar(fila);
      elegir({ ...datos, fecha: fila.fecha, tipo: fila.tipo, dia: fila.dia });
    }, 'No se pudo abrir esta copia. Actualiza la lista o elige otra fecha.');
  }
  const grupos = agruparPorFecha(filas);
  const dias = new Map();
  for (const [fecha, copias] of grupos) {
    const reciente = copias[0];
    dias.set(
      fecha,
      copias.length === 1
        ? nombres[reciente.tipo] + ' · ' + hora.format(reciente.fecha)
        : copias.length + ' copias · Última a las ' + hora.format(reciente.fecha),
    );
  }
  const copias = grupos.get(dia) || [];
  return (
    <Calendario
      current={ultima}
      today={now()}
      days={dias}
      go={ir}
      busy={esperando}
      message={estado || aviso}
      notice={
        <>
          {estado && (
            <p className="aviso-copias" role="status">
              {estado}
            </p>
          )}
          {aviso && (
            <p className="aviso-copias" role="alert">
              {aviso}
            </p>
          )}
          {!dia && !filas.length && !aviso && (
            <p className="lead" role="status">
              {esperando ? 'Buscando copias…' : 'Todavía no hay copias.'}
            </p>
          )}
        </>
      }
      after={
        <>
          <button type="button" className="btn full" disabled={esperando} onClick={refrescar}>
            <Icon name="refresh-cw" /> Actualizar lista
          </button>
          <details className="ayuda-copias">
            <summary>
              <Icon name="chevron-right" /> Cómo se guardan las copias
            </summary>
            <p>
              Cada día que uses el libro se guarda una copia en este dispositivo. Se actualiza al
              cambiar las oraciones, las carpetas, el plan, las intenciones, las favoritas, los ajustes o el Rosario. Las copias de prueba son independientes de las del libro habitual.
            </p>
            <p>
              Se conservan 12 copias diarias, 12 manuales, el cambio anterior, 3 previas a restaurar
              y 3 anteriores a editar o borrar intenciones u oraciones propias.
            </p>
            <p>
              Si borras los datos de la app puedes perder el historial. Para cambiar de móvil,
              descarga una copia cifrada y guarda la contraseña por separado.
            </p>
          </details>
          <div className="historial acciones-copias">
            <button type="button" className="hist-principal" disabled={esperando} onClick={crear}>
              Crear copia ahora
            </button>
            <div className="hist-archivos">
              <button
                type="button"
                disabled={esperando}
                onClick={() => {
                  informar('');
                  transferir({});
                }}
              >
                Descargar copia
              </button>
              <button type="button" disabled={esperando} onClick={() => archivo.current.click()}>
                Abrir archivo
              </button>
              <input
                hidden
                ref={archivo}
                aria-label="Seleccionar copia"
                type="file"
                accept=".json,application/json"
                onChange={recibir}
              />
            </div>
          </div>
        </>
      }
    >
      {dia && (
        <>
          <button
            type="button"
            className="indice-link volver-fechas"
            onClick={() => ir(null)}
            disabled={esperando}
          >
            <Icon name="chevron-left" /> Todas las fechas
          </button>
          <h3 className="fecha-copias" aria-live="polite">
            {formatDate(dia, true)}
          </h3>
          {!copias.length && (
            <p role="status" className="lead">
              No hay copias de este día.
            </p>
          )}
          {copias.map((f) => (
            <OpcionCalendario
              key={f.id}
              title={hora.format(f.fecha) + ' · ' + nombres[f.tipo]}
              detail={f.detalle}
              busy={esperando}
              action={() => revisar(f)}
            />
          ))}
        </>
      )}
    </Calendario>
  );
}
