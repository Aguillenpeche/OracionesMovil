import { readFileSync, readdirSync, writeFileSync, cpSync } from 'node:fs'
import { createHash } from 'node:crypto'
const ficheros = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name !== 'sw.js')
  .map((e) => (e.parentPath + '/' + e.name).replaceAll('\\', '/').replace(/^dist\//, ''))
  .sort()
const base = readFileSync('scripts/sw-base.js', 'utf8')
const hash = createHash('sha256').update(base)
for (const ruta of ficheros) hash.update(ruta).update(readFileSync('dist/' + ruta))
const version = hash.digest('hex').slice(0, 16)
writeFileSync(
  'dist/sw.js',
  base.replace('__VERSION__', version).replace('__ARCHIVOS__', JSON.stringify(ficheros)),
)
if (process.argv.includes('--copiar')) {
  for (const entry of readdirSync('dist')) cpSync('dist/' + entry, entry, { recursive: true })
}
console.log('Instalación preparada', version, ficheros.length, 'recursos')
