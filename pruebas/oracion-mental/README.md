# Oración mental · Reproductor y menú de pruebas

La versión **2.0.4-reproductor.7** aplica el cristal del menú a los filtros de búsqueda y distingue el canal seleccionado con el tono verde de la app. El reproductor centra Temporizador y Mi nota bajo Pausar, y Velocidad y Opciones bajo Terminar. Los paneles se abren con el fondo de la app visible.

El reproductor muestra el tiempo restante en el aro. El título del audio se alinea a la izquierda, con el corazón al lado, y los saltos de 15 segundos van a los lados del aro. A continuación muestra la siguiente meditación con su botón de escucha. El aro se puede arrastrar para ir a cualquier punto del audio. La app vuelve a entregar su icono al sistema al iniciar o reanudar la escucha. En Hoy, Ajustes está al lado de Calendario.

El menú inferior reutiliza el cristal, el canto y la gota elástica de [Visor](https://github.com/Antonio-Guillen-Peche/visor) y [Misas Cerca](https://github.com/Antonio-Guillen-Peche/misas-cerca). Conserva Hoy, Buscar, Favoritas y Mis notas, también en el reproductor. Respeta las preferencias de movimiento y transparencia del dispositivo.

Esta instalación tiene su propio ámbito, sus propios datos del dispositivo y su propio historial de copias.

## Compilación

En una copia de la revisión `48b5707181ef4329a14e32ad38e8e6d2ac9f1bed`, aplica [fuente.patch](fuente.patch) y ejecuta `npm ci`, `npm test` y `npm run build` dentro de `v2/mental/fuente`. Publica en `pruebas/oracion-mental/` los archivos enumerados en `dist/sw.js` y el propio trabajador de servicio.
