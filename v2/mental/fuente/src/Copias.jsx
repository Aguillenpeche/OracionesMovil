import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { abrir, cifrar, descifrar } from './archivo'
import { historial, resumen, guardarCopia, validarCopia, reemplazar } from './copias'
import { prefijo } from './almacen'
import { agruparPorFecha } from './historial'
import { fechaLarga, hoy } from './canales'
import { Presencia } from './transiciones'
import { Panel, Calendario } from './paneles'
import { I } from './iconos'

const tipos = {
  automatica: 'Automática',
  anterior: 'Cambio anterior',
  manual: 'Manual',
  seguridad: 'Antes de restaurar',
  edicion: 'Antes de borrar',
}
export function useHistorial(datos) {
  useEffect(() => {
    let pendiente = true
    const salvar = () => {
      if (!pendiente) return
      pendiente = false
      guardarCopia('automatica', datos).catch(() => {
        pendiente = true
      })
    }
    const ocultar = () => {
      if (document.hidden) salvar()
    }
    const id = setTimeout(salvar, 1000)
    window.addEventListener('pagehide', salvar)
    document.addEventListener('visibilitychange', ocultar)
    return () => {
      clearTimeout(id)
      window.removeEventListener('pagehide', salvar)
      document.removeEventListener('visibilitychange', ocultar)
    }
  }, [datos])
}
function descargar(archivo) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(archivo)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'Oracion-mental-' + hoy() + '.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export function Copias({ datos, aplicar }) {
  const [filas, listar] = useState([])
  const [fecha, mostrar] = useState(hoy)
  const [modo, poner] = useState('')
  const [mensaje, anunciar] = useState('')
  const [ocupado, ocupando] = useState(false)
  const [previa, preparar] = useState(null)
  const [archivo, origen] = useState(null)
  const fichero = useRef(null)
  const vivo = useRef(true)
  const calendario = agruparPorFecha(filas)
  const delDia = calendario.get(fecha) || []
  useEffect(() => {
    vivo.current = true
    let cancelada = false
    guardarCopia('automatica', datos)
      .then(() => historial.listar())
      .then((resultado) => {
        if (!cancelada) listar(resultado)
      })
      .catch(() => {
        if (!cancelada)
          anunciar('Este navegador no ha podido abrir el historial. Puedes descargar una copia.')
      })
    return () => {
      cancelada = true
      vivo.current = false
    }
  }, [datos])
  function ir(destino = '') {
    poner(destino)
    anunciar('')
    if (!destino) {
      origen(null)
      preparar(null)
    }
  }
  async function hacer(accion) {
    if (ocupado) return
    ocupando(true)
    anunciar('')
    try {
      await accion()
    } catch {
      anunciar(
        'No se pudo completar la operación. Revisa el archivo, la contraseña o el espacio disponible.',
      )
    } finally {
      ocupando(false)
    }
  }
  function manual() {
    hacer(async () => {
      await guardarCopia('manual', datos)
      listar(await historial.listar())
      mostrar(hoy())
      anunciar('Copia manual guardada en este dispositivo.')
    })
  }
  function elegirArchivo(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (file)
      hacer(async () => {
        origen(await abrir(file))
        ir('importar')
      })
  }
  function confirmar(d, fecha) {
    preparar({ datos: validarCopia(d), fecha })
    ir('confirmar')
  }
  function enviar(e) {
    e.preventDefault()
    const campos = new FormData(e.currentTarget)
    const frase = campos.get('clave')
    hacer(async () => {
      if (modo === 'exportar') {
        if (frase.trim().length < 10) {
          anunciar('Escribe una contraseña de 10 caracteres o más.')
          return
        }
        if (frase !== campos.get('repetir')) {
          anunciar('Las contraseñas no coinciden.')
          return
        }
        const archivo = await cifrar(datos, frase)
        if (!vivo.current) return
        descargar(archivo)
        ir()
        anunciar('Archivo protegido preparado para descargar.')
      } else {
        const copia = await descifrar(archivo, frase)
        confirmar(copia.datos, copia.fecha)
      }
    })
  }
  function restaurar() {
    hacer(async () => {
      // La fila de recuperación debe estar visible en cuanto se anuncie el cambio.
      await guardarCopia('seguridad', datos)
      const anteriores = await historial.listar()
      if (!vivo.current) return
      reemplazar(localStorage, prefijo, previa.datos)
      listar(anteriores)
      aplicar(previa.datos)
      ir()
      mostrar(hoy())
      anunciar('Copia restaurada. Se ha conservado la versión anterior.')
    })
  }
  return (
    <section className="copias">
      {modo === 'importar' || modo === 'exportar' ? (
        <form onSubmit={enviar}>
          <h2>{modo === 'exportar' ? 'Proteger la descarga' : 'Abrir copia protegida'}</h2>
          <p>
            {modo === 'exportar'
              ? 'Elige una contraseña de al menos 10 caracteres. La necesitarás para recuperar este archivo.'
              : 'Escribe la contraseña que elegiste al descargar esta copia.'}
          </p>
          <label>
            Contraseña
            <input
              name="clave"
              type="password"
              autoComplete={modo === 'exportar' ? 'new-password' : 'current-password'}
              maxLength={256}
              required
            />
          </label>
          {modo === 'exportar' && (
            <label>
              Repetir contraseña
              <input
                name="repetir"
                type="password"
                autoComplete="new-password"
                maxLength={256}
                required
              />
            </label>
          )}
          <div className="pareja">
            <button type="button" className="sec" onClick={() => ir()} disabled={ocupado}>
              Cancelar
            </button>
            <button className="primario" type="submit" disabled={ocupado}>
              {ocupado ? 'Un momento…' : modo === 'exportar' ? 'Descargar' : 'Abrir'}
            </button>
          </div>
        </form>
      ) : modo === 'confirmar' ? (
        <>
          <h2>Restaurar copia</h2>
          <p>
            {new Date(previa.fecha).toLocaleString('es-ES')} · {resumen(previa.datos)}
          </p>
          <p>
            Se sustituirán las notas, las favoritas y el aspecto. Antes se guardará una copia de lo que
            tienes ahora.
          </p>
          <div className="pareja">
            <button className="sec" onClick={() => ir()} disabled={ocupado}>
              Cancelar
            </button>
            <button className="primario" onClick={restaurar} disabled={ocupado}>
              Restaurar
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>En este dispositivo</h2>
          <p>
            {resumen(datos)}. Las notas, las favoritas y el aspecto se guardan automáticamente al
            cambiar.
          </p>
          <button className="primario" disabled={ocupado} onClick={manual}>
            Hacer copia ahora
          </button>
          <div className="pareja">
            <button className="sec" onClick={() => ir('exportar')} disabled={ocupado}>
              Descargar copia
            </button>
            <button className="sec" onClick={() => fichero.current.click()} disabled={ocupado}>
              Importar copia
            </button>
            <input
              hidden
              ref={fichero}
              aria-label="Archivo de copia"
              type="file"
              accept=".json,application/json"
              onChange={elegirArchivo}
            />
          </div>
          <h2>Historial</h2>
          <button className="sec" onClick={() => ir('calendario')}>
            <I n="calendario" />
            {fechaLarga(fecha, true, true)}
          </button>
          {delDia.length ? (
            delDia.map((f) => (
              <button
                className="copia"
                disabled={ocupado}
                key={f.id}
                onClick={() =>
                  hacer(async () => confirmar(JSON.parse(await historial.leer(f.id)), f.fecha))
                }
              >
                <span>
                  {tipos[f.tipo]} · {new Date(f.fecha).toLocaleTimeString('es-ES')}
                  <small>{f.detalle}</small>
                </span>
                <I n="ir" size={18} />
              </button>
            ))
          ) : (
            <p>No hay copias de este día.</p>
          )}
          <p>
            El historial está en el dispositivo. Para conservar una copia fuera de él, usa «Descargar
            copia».
          </p>
          {/* Al cerrar, el calendario sigue anclado a la pantalla mientras se aclara la lista. */}
          {createPortal(<Presencia>
            {modo === 'calendario' && (
              <Panel titulo="Fechas de las copias" cerrar={() => ir()}>
                <Calendario
                  fecha={fecha}
                  lista={[...calendario.keys()].map((fecha) => ({ fecha }))}
                  elegir={(f) => {
                    mostrar(f)
                    ir()
                  }}
                />
              </Panel>
            )}
          </Presencia>, document.getElementById('root'))}
        </>
      )}
      {mensaje && (
        <p className="resultado-copia" role="status">
          {mensaje}
        </p>
      )}
    </section>
  )
}
