const iconos = {
  salida: (
    <>
      <path d="M6 17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-1" />
      <path d="m12 14 5 6H7z" />
    </>
  ),
  inicio: <path d="M3 9.5 12 2l9 7.5V20a1.7 1.7 0 0 1-1.7 1.7H15V14H9v7.7H4.7A1.7 1.7 0 0 1 3 20Z"/>,
  estrella: <path d="M20.7 5.3a5.6 5.6 0 0 0-7.9 0l-.8.8-.8-.8a5.6 5.6 0 1 0-7.9 7.9L12 21.7l8.7-8.5a5.6 5.6 0 0 0 0-7.9Z" />,
  especiales: <path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5" />,
  ajustes: <><circle cx="12" cy="12" r="3.5"/><path d="m9.5 3.9.9-2.1h3.2l.9 2.1 1.9.8 2.2-.8 2.2 2.3-.9 2.2.9 2 2.1.8v2.7l-2.2.8-.9 1.8.8 2.2-2.2 2.1-2.1-.9-1.9.8-.8 2H10l-.8-2-2-.9-2 .8-2.2-2.3.9-2.2-.8-1.9-2-.8v-3.1l2.2-.8.8-1.9-.8-2.1 2.1-2.1 2.1.9Z" transform="translate(.6 .2) scale(.95)"/></>,
  cola: <path d="M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2"/>,
  opciones: <g fill="currentColor" stroke="none"><circle cx="4.5" cy="12" r="1.85"/><circle cx="12" cy="12" r="1.85"/><circle cx="19.5" cy="12" r="1.85"/></g>,
  siguiente: <path d="m4 4 12 8-12 8ZM20 4v16" fill="currentColor"/>,
  anterior: <path d="m20 4-12 8 12 8ZM4 4v16" fill="currentColor"/>,
  buscar: (
    <>
      <circle cx="10.5" cy="10.5" r="7.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  nota: (
    <>
      <path d="M20 13v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h5" />
      <path d="m9 15 1-4 8.3-8.3a2 2 0 0 1 3 3L13 14z" />
    </>
  ),
  notas: (
    <>
      <path d="M6 3h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2ZM8 3v18M12 8h4m-4 4h3" />
    </>
  ),
  tiempo: (
    <>
      <circle cx="12" cy="14" r="8" />
      <path d="M12 6V2M9 2h6m3 6 2-2m-8 8V9.5" />
    </>
  ),
  reloj: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  calendario: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7.5 3v4m9-4v4M3 10h18M8 14h.1m3.9 0h.1m3.9 0h.1M8 17.5h.1m3.9 0h.1" />
    </>
  ),
  renovar: <path d="M20.5 5v5h-5m5-.5A8.8 8.8 0 0 0 4 8M3.5 19v-5h5m-5 .5A8.8 8.8 0 0 0 20 16" />,
  cerrar: <path d="m6 6 12 12M6 18 18 6" />,
  volver: <path d="m15 5-7 7 7 7" />,
  ir: <path d="m9 5 7 7-7 7" />,
  bajar: <path d="m5 9 7 7 7-7" />,
  play: <path d="M7 4.7Q7 3 8.5 4l12 7q1.6 1 0 2l-12 7Q7 21 7 19z" fill="currentColor" stroke="none" />,
  ondas: <path d="M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4" />,
  pausa: (
    <g fill="currentColor" stroke="none">
      <rect x="5" y="4" width="5" height="16" rx="1.5" />
      <rect x="14" y="4" width="5" height="16" rx="1.5" />
    </g>
  ),
  mas: (
    <>
      <path strokeWidth="1.25" d="M22 8.2A10.4 10.4 0 1 0 22.2 14M22 2v6.2h-6.2" />
      <text
        x="12"
        y="15.2"
        fontSize="8.3"
        fontWeight="750"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
      >
        15
      </text>
    </>
  ),
  menos: (
    <>
      <path strokeWidth="1.25" d="M2 8.2A10.4 10.4 0 1 1 1.8 14M2 2v6.2h6.2" />
      <text
        x="12"
        y="15.2"
        fontSize="8.3"
        fontWeight="750"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
      >
        15
      </text>
    </>
  ),
  compartir: <path d="M12 15V2m-5 5 5-5 5 5M6 10H4v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9h-2" />,
  enlace: <path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M10 14 21 3m-7 0h7v7" />,
  borrar: <path d="M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7" />,
  listo: <path d="m4 12 5 5L20 6" />,
}
export function I({ n, size = 22, lleno = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={lleno ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconos[n]}
    </svg>
  )
}
export function Boton({ n, label, size, className = '', ...rest }) {
  return (
    <button type="button" className={'icono ' + className} aria-label={label} title={label} {...rest}>
      <I n={n} size={size} />
    </button>
  )
}
