# Oración mental

Aplicación React instalable para rezar con 10 Minutos con Jesús y las Meditaciones diarias de D. José Brage. Tiene dirección, icono, caché y preferencias propias.

## Uso

- En **Hoy**, toca una meditación para escucharla. Con la flecha de la cabecera puedes seguir escuchándola desde otras pantallas.
- En **Calendario**, los días con grabaciones están activos. **Buscar** filtra por título, autor, tema y día.
- La estrella guarda una favorita. **Mi nota** permite escribir, editar o eliminar una nota de la meditación.
- En el temporizador, elige entre 10 y 60 minutos. El contador es independiente de la grabación. Puedes dejar que termine en silencio o pausarlo. El final se indica en pantalla.
- **Aa** ajusta el tamaño de letra y el aspecto. El sistema puede instalar esta aplicación desde el navegador cuando está publicada por HTTPS.

## Catálogo

Se consultan por separado las dos colecciones públicas del directorio de Apple Podcasts al abrir la aplicación, al recuperar la conexión, al cambiar de día y cada 20 minutos mientras está visible. El botón de actualización permite repetir la consulta. La aparición de un episodio depende de cuándo lo publique y lo indexe el canal.

- [10 Minutos con Jesús](https://10minutosconjesus.org/) · [pódcast](https://podcasts.apple.com/es/podcast/id1443244522).
- [Meditaciones diarias de D. José Brage](https://www.ivoox.com/podcast-meditaciones-diarias_sq_f1874295_1.html) · [pódcast](https://podcasts.apple.com/es/podcast/id1503745729).

Se piden los últimos 100 resultados de cada colección y se omiten los identificados como exclusivos. La fecha expresada en el título tiene prioridad sobre la fecha de publicación en Madrid. Los temas proceden de palabras clave del título y de la descripción breve. Los tiempos orientativos del catálogo pueden diferir de los que informa el reproductor al conectar con el proveedor.

La instalación incorpora un índice inicial de 14 episodios por canal. Las actualizaciones se combinan con el historial hasta 600 fichas. Las favoritas y las meditaciones con nota se conservan aparte. Al seleccionar un audio, el navegador lo solicita directamente al proveedor. La aplicación no aloja grabaciones ni utiliza un servidor de datos personales.

## Datos del dispositivo

El navegador conserva notas, favoritos, tiempos y preferencias en el almacenamiento local con el prefijo `oracion-mental:v1:`. Los datos no se sincronizan entre dispositivos. Borrar los datos del sitio puede eliminarlos. El reproductor necesita conexión. Tras la primera carga se puede consultar el catálogo guardado y las notas sin conexión.

## Desarrollo

Se necesita Node.js 22.12 o posterior. Ejecutar desde esta carpeta.

```sh
npm ci
npm run dev
npm test
npm run publicar
```

El último comando realiza las pruebas y genera en la propia carpeta los ficheros que sirve GitHub Pages. No cambia ninguna rama remota. La aplicación usa rutas relativas y un service worker limitado a este directorio.

- `npm run catalogo` renueva el índice inicial durante el desarrollo. Las actualizaciones normales de los dispositivos son automáticas.
- `node scripts/iconos.js` permite regenerar los iconos con Inkscape.
- `src/canales.js` contiene las fuentes, los filtros y el tratamiento de fechas.
- `src/audio.js` controla el reproductor y su posición. `src/tiempo.js` gestiona el contador independiente.
- `scripts/sw-base.js` es la plantilla del service worker. El empaquetado calcula una versión a partir del contenido.
