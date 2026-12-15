import React, { useEffect, useRef, useState } from 'react';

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
  const [todas, ampliar] = useState(false);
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
      informar('Copia guardada en este dispositivo.');
      await actualizar();
    }, 'No se pudo crear la copia. Comprueba el espacio disponible.');
  }
  function restaurar(solo = false) {
    hacer(async () => {
      const n = await servicio.restaurar(seleccion, solo);
      elegir(null);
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
          Si restauras todo, se sustituirán las intenciones, favoritas, ajustes, punto de lectura y
          contador. Antes se guardará una copia para poder volver atrás.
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
  return (
    <section className="historial" aria-busy={esperando}>
      <p>
        Cada día que uses el libro se guarda una copia en este dispositivo. Se actualiza al cambiar
        tus intenciones, favoritas, ajustes, lectura o contador del Rosario.
      </p>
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
      {estado && <p role="status">{estado}</p>}
      {aviso && <p role="alert">{aviso}</p>}
      <div className="hist-titulo">
        <h3>Historial</h3>
        <button type="button" disabled={esperando} onClick={consultar}>
          Actualizar lista
        </button>
      </div>
      {!filas.length && !aviso && (
        <p>{esperando ? 'Buscando copias…' : 'Todavía no hay copias.'}</p>
      )}
      <div className="hist-lista">
        {(todas ? filas : filas.slice(0, 4)).map((f) => (
          <div className="hist-fila" key={f.id}>
            <div className="hist-dato">
              <strong>{fechaDe(f)}</strong>
              <span>
                {nombres[f.tipo]}
                {f.detalle ? ' · ' + f.detalle : ''}
              </span>
            </div>
            <button
              type="button"
              disabled={esperando}
              onClick={() =>
                hacer(async () => {
                  const datos = await servicio.preparar(f);
                  elegir({ ...datos, fecha: f.fecha, tipo: f.tipo, dia: f.dia });
                }, 'No se pudo abrir esta copia. Actualiza la lista o elige otra fecha.')
              }
            >
              Restaurar
            </button>
          </div>
        ))}
      </div>
      {filas.length > 4 && (
        <button type="button" onClick={() => ampliar(!todas)}>
          {todas ? 'Ver menos' : 'Ver las ' + filas.length + ' copias'}
        </button>
      )}
      <p>
        Se conservan 12 copias diarias, 12 manuales, el cambio anterior, 3 previas a restaurar y 3
        anteriores a editar o borrar intenciones.
      </p>
      <p>
        Si borras los datos de la app puedes perder el historial. Para cambiar de móvil, descarga
        una copia cifrada y guarda la contraseña por separado.
      </p>
    </section>
  );
}
