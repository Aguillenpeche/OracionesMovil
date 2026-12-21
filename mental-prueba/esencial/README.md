# Oración mental · Esencial

Esta prueba de diseño se sirve desde [mental-prueba/esencial/](https://aguillenpeche.github.io/OracionesMovil/mental-prueba/esencial/). Parte de Oración mental 0.3.13. La segunda revisión de Esencial recupera la portada por fecha y la barra de navegación de la versión habitual. La instalación independiente se llama «Oración prueba».

## Uso

- En **Hoy** aparecen la fecha y el calendario, las meditaciones del día, el acceso a las cinco colecciones especiales y los días anteriores. Al elegir una pista se abre el reproductor. La flecha lo minimiza y el aspa lo cierra.
- La onda permite desplazarse por el audio. Su trazado es gráfico. El tramo coloreado y el tiempo corresponden a la posición del reproductor. No se descargan los MP3 completos para calcular amplitudes.
- Al reabrir la aplicación, la barra pequeña permite reanudar el audio. **Seguir escuchando** muestra las otras meditaciones a medias.
- En **Buscar** están 10 minutos con Jesús, D. José Brage y cinco series especiales. Los audios requieren conexión. Las fuentes y sus enlaces originales se conservan.
- **Aa** permite ajustar letra y aspecto y abrir **Ajustes**. El área superior comparte el color de inicio del degradado en todos los temas. **Ajustes** reúne el temporizador, la velocidad, las notas, el calendario y las copias.

## Separación de la prueba

La instalación, el inicio y el ámbito del servicio son relativos al directorio actual. Las preferencias, el progreso, el catálogo y las copias locales utilizan claves propias de Esencial. El servicio solo administra su caché. Los audios se solicitan directamente al proveedor.

## Desarrollo

Desde esta carpeta con Node.js 22.12 o posterior, ejecutar `npm ci`. Para desarrollo se usa `npm run dev`. Con `npm test` se ejecutan las pruebas y con `npm run build` se genera `dist/`.

`npm run publicar` ejecuta las pruebas, compila y copia el resultado en esta misma carpeta. El comando solo genera archivos locales. Antes de publicar, comprobar que todos los cambios quedan dentro de `mental-prueba/esencial/`. El catálogo inicial se puede regenerar con `npm run catalogo`.

La versión de partida del repositorio es `03846217453ab70f382e0ebed83581febc1d2c49`. Para retirar esta prueba basta con revertir la incorporación de este subdirectorio.
