# Oración mental

Aplicación React instalable para rezar con 10 Minutos con Jesús y las Meditaciones diarias de D. José Brage. Tiene dirección, icono, caché y preferencias propias. 

## Uso

- En **Hoy**, toca una meditación para escucharla. La flecha de la cabecera minimiza el reproductor. La **X** lo cierra desde cualquiera de sus dos tamaños y conserva el punto de escucha para la próxima vez.
- En **Hoy → Meditaciones especiales** se abre una página con cinco colecciones ilustradas. Puedes empezar por el primer audio, ir a una meditación concreta o continuar por la última que dejaste a medias en esa colección. **Buscar** y **Favoritas** incluyen el filtro **Especiales**.
- En **Calendario**, los días con grabaciones están activos. **Buscar** filtra por título, autor, tema y día.
- La estrella guarda una favorita. **Mi nota** permite escribir, editar o eliminar una nota de la meditación.
- En el temporizador, elige entre 10 y 60 minutos. El contador es independiente de la grabación. Puedes dejar que termine en silencio o pausarlo. El final se indica en pantalla.
- **Aa** ajusta el tamaño de letra y el aspecto. El sistema puede instalar esta aplicación desde el navegador cuando está publicada por HTTPS.

El contenido se desplaza entre la cabecera y el menú inferior. Puedes seleccionar texto en la búsqueda y al editar una nota. El menú responde directamente al toque aunque el navegador limite el historial. Al volver de una meditación se conservan los filtros y la posición. Las transiciones se interrumpen al tocar y respetan el ajuste de movimiento reducido del dispositivo.

## Pantalla de arranque

La aplicación usa el mismo símbolo y el mismo título sobre blanco en las imágenes de lanzamiento del sistema y en la primera pantalla de la web. Esta última funciona sin descargar tipografías, estilos externos ni el catálogo. Desaparece cuando la interfaz está preparada, con una transición breve que respeta el ajuste de movimiento reducido. Al volver del segundo plano se conserva la pantalla en uso.

Las 52 imágenes se corresponden con 26 combinaciones de tamaño y escala en vertical y horizontal. En iOS se preparan en segundo plano las dos de la pantalla detectada. Los iconos de instalación conservan el dibujo, con el degradado del Misal y el Libro de oraciones. El sistema puede seguir adaptando el icono según la apariencia seleccionada.

## Catálogo

Se consultan por separado las dos colecciones públicas del directorio de Apple Podcasts al abrir la aplicación, al recuperar la conexión, al cambiar de día y cada 20 minutos mientras está visible. El botón de actualización permite repetir la consulta. La aparición de un episodio depende de cuándo lo publique y lo indexe el canal.

- [10 Minutos con Jesús](https://10minutosconjesus.org/) · [pódcast](https://podcasts.apple.com/es/podcast/id1443244522).
- [Meditaciones diarias de D. José Brage](https://www.ivoox.com/podcast-meditaciones-diarias_sq_f1874295_1.html) · [pódcast](https://podcasts.apple.com/es/podcast/id1503745729).

Se piden los últimos 100 resultados de cada colección y se omiten los identificados como exclusivos. La fecha expresada en el título tiene prioridad sobre la fecha de publicación en Madrid. Los temas proceden de palabras clave del título y de la descripción breve. Los tiempos orientativos del catálogo pueden diferir de los que informa el reproductor al conectar con el proveedor.

La instalación incorpora un índice inicial de 14 episodios por canal. Las actualizaciones se combinan con el historial hasta 600 fichas. Las favoritas y las meditaciones con nota se conservan aparte. Al seleccionar un audio, el navegador lo solicita directamente al proveedor. La aplicación no aloja grabaciones ni utiliza un servidor de datos personales.

### Meditaciones especiales

Las cinco listas de [Meditaciones de fe cristiana](https://soundcloud.com/meditaciones-fe-cristiana/sets) se guardan en `src/especiales.json` con su orden original. La selección del 19 de diciembre de 2026 contiene 95 audios. Los domingos de san José incluye siete domingos y la solemnidad, Navidad tiene nueve meditaciones, Adviento 26, Semana Santa cinco y Pascua 47.

Cada pista se identifica por el número de la publicación en el [pódcast del Opus Dei](https://feeds.soundcloud.com/users/soundcloud:users:913176346/sounds.rss). `src/especiales.js` construye la dirección del episodio y su enlace de reproducción. La aplicación guarda el índice y las ilustraciones para poder abrirlos sin conexión. El audio se escucha por internet. El índice solo cambia con una nueva versión de la app. Las fechas litúrgicas de esas listas se conservan en los títulos y no se asignan al calendario de las meditaciones diarias.

## Datos del dispositivo

El navegador conserva notas, favoritos, tiempos y preferencias en el almacenamiento local con el prefijo `oracion-mental:v1:`. Los datos no se sincronizan entre dispositivos. Borrar los datos del sitio puede eliminarlos. El reproductor necesita conexión. Tras la primera carga se puede consultar el catálogo guardado y las notas sin conexión.

En **Aa → Copias de seguridad** puedes guardar una copia manual, ver el calendario y recuperar las notas, las favoritas y el aspecto. El historial local conserva hasta 12 copias diarias y 12 manuales, además de copias recientes anteriores a un borrado o una restauración. Si eliminas los datos de la web también puedes perder el historial. Con **Descargar copia** puedes guardar un archivo protegido por contraseña fuera del dispositivo. Para recuperarlo usa **Importar copia** y esa misma contraseña. Estos archivos no incluyen grabaciones, tiempos ni el progreso de escucha.

## Actualización

La app comprueba si hay una versión preparada y evita interrumpir la reproducción, la escritura o una sesión de oración en curso. **Más tarde** y la cruz descartan el aviso hasta la siguiente apertura. **Actualizar ahora** cierra el aviso al pulsar. Si la confirmación tarda puedes seguir trabajando. La app respeta los cambios que inicies mientras espera la respuesta.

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
- `node scripts/iconos.js` regenera con Inkscape los iconos y las imágenes de lanzamiento a partir de `public/simbolo.svg`, `scripts/nombre.svg` y los perfiles de `scripts/pantallas.js`. Los PNG ya están incluidos en el repositorio.
- `src/canales.js` contiene las fuentes, los filtros y el tratamiento de fechas.
- `src/audio.js` controla el reproductor y su posición. `src/tiempo.js` gestiona el contador independiente.
- `scripts/sw-base.js` es la plantilla del service worker. El empaquetado calcula una versión a partir del contenido.
