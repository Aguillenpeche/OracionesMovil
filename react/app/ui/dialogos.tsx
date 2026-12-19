import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Tool } from './elementos';
import type { DialogName } from '../modelo';
const titles: Record<DialogName, string> = {
  more: 'Libro de oraciones',
  lectura: 'Lectura espiritual',
  advanced: 'Interlineado y voz',
  screen: 'Leer pantalla',
  install: 'Instalación y uso sin conexión',
  jump: 'Índice del capítulo',
  copy: 'Copiar del otro libro',
  delete: 'Quitar intención',
  decade: 'Contador del Rosario',
  copias: 'Copias de seguridad',
};
export function Dialogo({
  name,
  close,
  children,
}: {
  name: DialogName;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const previous = useRef('');
  const height = useRef(0);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    document.body.classList.add('modal-open');
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.classList.remove('modal-open');
    };
  }, []);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.scrollTop = 0;
    (dialog.querySelector<HTMLInputElement>('#find') ?? dialog.querySelector('button'))?.focus({
      preventScroll: true,
    });
    const next = dialog.offsetHeight;
    const animations: Animation[] = [];
    if (
      previous.current &&
      previous.current !== name &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const options = { duration: 270, easing: 'cubic-bezier(.22,.75,.22,1)' };
      // El cuadro permanece abierto y el fondo no parpadea entre opciones.
      if (next !== height.current && !dialog.querySelector('#pickday')) {
        animations.push(
          dialog.animate([{ height: height.current + 'px' }, { height: next + 'px' }], options),
        );
      }
      const body = dialog.querySelector<HTMLElement>('.modal-content')!;
      animations.push(body.animate([{ opacity: 0 }, { opacity: 1 }], options));
    }
    previous.current = name;
    height.current = next;
    return () => {
      animations.forEach((a) => a.cancel());
    };
  }, [name]);
  return (
    <dialog
      id="dialogo"
      data-dialogo={name}
      aria-labelledby="modal-heading"
      aria-describedby={name === 'lectura' ? 'consejo-lectura' : undefined}
      ref={ref}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.currentTarget !== e.target) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)
          close();
      }}
    >
      <span className="color-estado-dialogo" aria-hidden="true" />
      <div className="modal-header">
        <h2 id="modal-heading">{titles[name]}</h2>
        <Tool icon="x" label="Cerrar" action={close} />
      </div>
      <div className="modal-content">{children}</div>
    </dialog>
  );
}
