# Oración mental · Reproductor y menú de pruebas

La versión **2.0.4-reproductor.2** adopta el aro con tiempo restante de la maqueta de Vida interior. Debajo de los botones de reproducción y de terminar están Temporizador, Velocidad, Mi nota y Opciones. El aro permite avanzar o retroceder en el audio, y los controles completos, la cola y la salida de audio siguen disponibles al bajar.

El menú inferior reutiliza el cristal, el canto y la gota elástica de [Visor](https://github.com/Antonio-Guillen-Peche/visor) y [Misas Cerca](https://github.com/Antonio-Guillen-Peche/misas-cerca). Conserva Hoy, Buscar, Favoritas y Mis notas, también en el reproductor. Respeta las preferencias de movimiento y transparencia del dispositivo.

Esta instalación tiene su propio ámbito, sus propios datos del dispositivo y su propio historial de copias.

## Compilación

En una copia de la revisión `48b5707181ef4329a14e32ad38e8e6d2ac9f1bed`, aplica [fuente.patch](fuente.patch) y ejecuta `npm ci`, `npm test` y `npm run build` dentro de `v2/mental/fuente`. Publica en `pruebas/oracion-mental/` los archivos enumerados en `dist/sw.js` y el propio trabajador de servicio.
