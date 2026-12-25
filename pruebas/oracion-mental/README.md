# Oración mental · Reproductor y menú de pruebas

La versión **2.0.4-reproductor.4** adopta el aro con tiempo restante de la maqueta de Vida interior. El título del audio se alinea a la izquierda, con letra de mayor tamaño y el corazón al lado. Los saltos de 15 segundos van a los lados del aro. Debajo de Pausar y Terminar están los cuatro accesos. A continuación muestra la siguiente meditación con su botón de escucha. El aro se puede arrastrar para ir a cualquier punto del audio. La app vuelve a entregar su icono al sistema al iniciar o reanudar la escucha. En Hoy, Ajustes está al lado de Calendario.

El menú inferior reutiliza el cristal, el canto y la gota elástica de [Visor](https://github.com/Antonio-Guillen-Peche/visor) y [Misas Cerca](https://github.com/Antonio-Guillen-Peche/misas-cerca). Conserva Hoy, Buscar, Favoritas y Mis notas, también en el reproductor. Respeta las preferencias de movimiento y transparencia del dispositivo.

Esta instalación tiene su propio ámbito, sus propios datos del dispositivo y su propio historial de copias.

## Compilación

En una copia de la revisión `48b5707181ef4329a14e32ad38e8e6d2ac9f1bed`, aplica [fuente.patch](fuente.patch) y ejecuta `npm ci`, `npm test` y `npm run build` dentro de `v2/mental/fuente`. Publica en `pruebas/oracion-mental/` los archivos enumerados en `dist/sw.js` y el propio trabajador de servicio.
