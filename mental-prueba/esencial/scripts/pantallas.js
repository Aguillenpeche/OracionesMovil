import { readFileSync } from 'node:fs'

// Medidas de pantalla en puntos y escala, incluidas las vistas ampliadas.
// iOS utiliza las dimensiones verticales también en las consultas apaisadas.
export const equipos = [
  [440, 956, 3],
  [430, 932, 3],
  [420, 912, 3],
  [402, 874, 3],
  [393, 852, 3],
  [428, 926, 3],
  [390, 844, 3],
  [375, 812, 3],
  [414, 896, 3],
  [414, 896, 2],
  [375, 667, 2],
  [414, 736, 3],
  [320, 568, 2],
  [320, 693, 3],
  [320, 694, 3],
  [375, 667, 3],
  [375, 812, 2],
  [820, 1180, 2],
  [834, 1194, 2],
  [1024, 1366, 2],
  [810, 1080, 2],
  [744, 1133, 2],
  [768, 1024, 2],
  [834, 1112, 2],
  [834, 1210, 2],
  [1032, 1376, 2],
]
export const pantallas = equipos.flatMap(([w, h, dpr]) =>
  ['portrait', 'landscape'].map((orientacion) => {
    const vertical = orientacion === 'portrait'
    const ancho = (vertical ? w : h) * dpr
    const alto = (vertical ? h : w) * dpr
    return {
      ancho,
      alto,
      dpr,
      archivo: 'arranque/verde-' + ancho + 'x' + alto + '.png',
      media:
        'screen and (device-width:' +
        w +
        'px) and (device-height:' +
        h +
        'px) and (-webkit-device-pixel-ratio:' +
        dpr +
        ') and (orientation:' +
        orientacion +
        ')',
    }
  }),
)

function contenido(ruta) {
  const svg = readFileSync(new URL(ruta, import.meta.url), 'utf8')
  return svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>')).trim()
}
const trazo =
  '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
  contenido('../public/simbolo.svg') +
  '</g>'
export const marca =
  '<g transform="translate(239.6 -5.5) scale(3.45)">' + trazo + '</g>' + contenido('nombre.svg')
export const vector =
  '<svg viewBox="0 0 700 328" aria-hidden="true" focusable="false">' + marca + '</svg>'

export function arranque({ ancho, alto, dpr }) {
  const lado = Math.min(Math.min(ancho, alto) * 0.7, 392 * dpr)
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    ancho +
    '" height="' +
    alto +
    '">' +
    '<rect width="100%" height="100%" fill="#fff"/>' +
    '<g transform="translate(' +
    ancho / 2 +
    ' ' +
    alto / 2 +
    ') scale(' +
    lado / 700 +
    ') translate(-350 -164)">' +
    marca +
    '</g></svg>'
  )
}

// Icono como el resto de apps: símbolo arriba y nombre debajo, sobre papel claro.
export function icono(lado, seguro = false) {
  const escala = seguro ? 0.8 : 1
  const s = 0.119
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    lado +
    '" height="' +
    lado +
    '" viewBox="0 0 92 92">' +
    '<defs><linearGradient id="papel" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#f4f0e8"/></linearGradient></defs>' +
    '<rect width="92" height="92" fill="url(#papel)"/>' +
    '<g transform="translate(46 46) scale(' +
    escala +
    ') translate(-46 -46)">' +
    '<g transform="translate(46 34) scale(0.67) translate(-32 -32.6)">' +
    trazo +
    '</g><g transform="translate(' +
    (46 - 350 * s) +
    ' ' +
    (67 - 240 * s) +
    ') scale(' +
    s +
    ')">' +
    contenido('nombre.svg') +
    '</g></g></svg>'
  )
}
export const enlaces = pantallas
  .map(
    ({ archivo, media }) =>
      '<link rel="apple-touch-startup-image" media="' + media + '" href="./' + archivo + '">',
  )
  .join('\n    ')
