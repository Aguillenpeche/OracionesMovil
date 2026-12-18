import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const simbolo = readFileSync('public/simbolo.svg', 'utf8')
const svg = simbolo
  .replace('viewBox="0 0 64 64"', 'viewBox="-14 -14 92 92"')
  .replace('<path', '<rect x="-14" y="-14" width="92" height="92" fill="#fffaf0"/><path')
for (const n of [180, 192, 512])
  execFileSync(
    'inkscape',
    [
      '--pipe',
      '--export-type=png',
      '--export-width=' + n,
      '--export-filename=public/icono-' + n + '.png',
    ],
    { input: svg },
  )
