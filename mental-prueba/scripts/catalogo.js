import { readFile, writeFile } from 'node:fs/promises'
import { canales, episodios, leerCanal, combinar } from '../src/canales.js'
const listas = await Promise.all(
  canales.map(async (c) => {
    const carpeta = process.argv[2]
    const lista = carpeta
      ? episodios(c, JSON.parse(await readFile(carpeta + '/' + c.coleccion + '.json', 'utf8')))
      : await leerCanal(c)
    if (lista.length < 7) throw Error('Faltan episodios de ' + c.nombre)
    console.log(c.nombre, lista.length, lista[0].fecha, lista[0].titulo)
    return lista.slice(0, 14)
  }),
)
await writeFile('src/inicial.json', JSON.stringify(combinar(...listas), null, 2) + '\n')
