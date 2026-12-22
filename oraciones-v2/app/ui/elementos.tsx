import type { ReactNode } from 'react';
export function Icon({ name }: { name: string }) {
  return (
    <svg className="ico" aria-hidden="true">
      <use href={'#i-' + name} />
    </svg>
  );
}
export function Tool({ icon, label, action }: { icon: string; label: string; action: () => void }) {
  return (
    <button className="tool" type="button" onClick={action} aria-label={label} title={label}>
      <Icon name={icon} />
    </button>
  );
}
export function LinkRow({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={'#' + to} className="indice-link">
      <span>{children}</span>
      <Icon name="chevron-right" />
    </a>
  );
}
export function Button({
  action,
  children,
  icon,
  style = 'indice-link',
}: {
  action: () => void;
  children: ReactNode;
  icon?: string;
  style?: string;
}) {
  return (
    <button className={style} type="button" onClick={action}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function Dibujo({ d, ico = false }: { d: string; ico?: boolean }) {
  return (
    <svg className={ico ? 'ico' : undefined} viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
