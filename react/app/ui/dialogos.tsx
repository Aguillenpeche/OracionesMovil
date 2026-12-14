import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Tool } from './elementos';
import type { DialogName } from '../modelo';
const titles: Record<DialogName, string> = {
  more: 'Libro de oraciones',
  advanced: 'Interlineado y voz',
  screen: 'Leer pantalla',
  install: 'Instalación y uso sin conexión',
  jump: 'Índice del capítulo',
  copy: 'Copiar del otro libro',
  delete: 'Quitar intención',
  decade: 'Contador del Rosario',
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
  useLayoutEffect(() => {
    const dialog = ref.current!;
    document.body.classList.add('modal-open');
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('button')?.focus({
      preventScroll: true,
    });
    return () => {
      dialog.close();
      document.body.classList.remove('modal-open');
    };
  }, [name]);
  return (
    <dialog
      id="dialogo"
      aria-labelledby="modal-heading"
      ref={ref}
      onCancel={(e) => {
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
      <div className="modal-header">
        <h2 id="modal-heading">{titles[name]}</h2>
        <Tool icon="x" label="Cerrar" action={close} />
      </div>
      <div className="modal-content">{children}</div>
    </dialog>
  );
}
