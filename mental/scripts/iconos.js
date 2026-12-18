import { execFileSync } from 'node:child_process'
import { mkdirSync, copyFileSync } from 'node:fs'
import { arranque, icono, pantallas } from './pantallas.js'

// Cada pantalla y el HTML se componen con el mismo símbolo y los mismos trazados.
function exportar(nombre, svg) {
  execFileSync(
    'inkscape',
    [
      '--pipe',
      '--export-type=png',
      '--export-png-color-mode=RGB_8',
      '--export-png-compression=9',
      '--export-filename=public/' + nombre,
    ],
    { input: svg, stdio: ['pipe', 'pipe', 'pipe'] },
  )
}
mkdirSync('public/arranque', { recursive: true })
for (const n of [180, 192, 512]) {
  exportar('iphone-' + n + '.png', icono(n))
  // Las instalaciones anteriores pueden conservar los nombres iniciales.
  copyFileSync('public/iphone-' + n + '.png', 'public/icono-' + n + '.png')
}
exportar('iphone-maskable-512.png', icono(512, true))
for (const perfil of pantallas) exportar(perfil.archivo, arranque(perfil))
console.log('Se han generado 4 iconos y', pantallas.length, 'pantallas de arranque.')
