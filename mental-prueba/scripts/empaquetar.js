import { readFileSync, readdirSync, writeFileSync, cpSync, unlinkSync } from 'node:fs'
import { createHash } from 'node:crypto'
// En WebKit una hoja pendiente puede impedir el primer fotograma incluso
// si el logotipo va antes en el HTML. Incluir el CSS de esta página en la
// propia respuesta evita ese bloqueo sin aplazar el arranque de React.
const indice = 'dist/index.html'
const estilos = []
// Usar Manrope desde el primer fotograma, incluso cuando la red tarda.
// Así el texto no se vuelve a medir con otra fuente durante el fundido.
const fuente = readFileSync('dist/manrope.woff2').toString('base64')
const pagina = readFileSync(indice, 'utf8').replace(
  /<link rel="stylesheet"[^>]*href="\.\/(recursos\/[\w-]+\.css)"[^>]*>/g,
  (_, ruta) => {
    estilos.push(ruta)
    const css = readFileSync('dist/' + ruta, 'utf8')
      .replace(/url\((["']?)\.\.\//g, 'url($1./')
      .replace(/url\(["']?\.\/manrope\.woff2["']?\)/g, 'url(data:font/woff2;base64,' + fuente + ')')
    return '<style data-interfaz>' + css + '</style>'
  },
)
if (!pagina.includes('<style data-interfaz>') || pagina.includes('<link rel="stylesheet"'))
  throw Error('Falta el estilo de la aplicación')
if (!pagina.includes('data:font/woff2;base64,' + fuente))
  throw Error('Falta la fuente integrada del arranque')
if (estilos.length) {
  writeFileSync(indice, pagina)
  for (const hoja of estilos) unlinkSync('dist/' + hoja)
}

const recursos = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name !== 'sw.js')
  .map((e) => (e.parentPath + '/' + e.name).replaceAll('\\', '/').replace(/^dist\//, ''))
  .sort()
const pantallas = recursos.filter((ruta) => ruta.startsWith('arranque/'))
// El paquete esencial no descarga todas las resoluciones del catálogo de iOS.
const ficheros = recursos.filter(
  (ruta) => ruta !== 'manrope.woff2' && !ruta.startsWith('arranque/') && !/^icono-[0-9]+[.]png$/.test(ruta),
)
const base = readFileSync('scripts/sw-base.js', 'utf8')
const hash = createHash('sha256').update(base)
for (const ruta of recursos) hash.update(ruta).update(readFileSync('dist/' + ruta))
const version = hash.digest('hex').slice(0, 16)
writeFileSync(
  'dist/sw.js',
  base
    .replace('__VERSION__', version)
    .replace('__ARCHIVOS__', JSON.stringify(ficheros))
    .replace('__PANTALLAS__', JSON.stringify(pantallas)),
)
if (process.argv.includes('--copiar')) {
  for (const entry of readdirSync('dist')) cpSync('dist/' + entry, entry, { recursive: true })
}
console.log('Instalación preparada', version, ficheros.length, 'recursos')
