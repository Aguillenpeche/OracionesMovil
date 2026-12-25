# Oración mental · Reproductor y menú de pruebas

La versión **2.0.4-reproductor.1** presenta un control de posición que se puede arrastrar y muestra los tiempos transcurrido y restante. La velocidad y el temporizador están junto a los mandos de reproducción. La barra minimizada permite avanzar 15 segundos, reproducir, pausar y cerrar el audio. Palabra de Vida sigue disponible en el catálogo, con el título y la lectura separados en el reproductor.

El menú inferior aplica un acabado de vidrio translúcido con reflejos y una cápsula verde para la pestaña activa. Respeta la preferencia del dispositivo para reducir la transparencia.

Esta instalación tiene su propio ámbito, sus propios datos del dispositivo y su propio historial de copias.

## Compilación

En una copia de la revisión `48b5707181ef4329a14e32ad38e8e6d2ac9f1bed`, aplica [fuente.patch](fuente.patch) y ejecuta `npm ci`, `npm test` y `npm run build` dentro de `v2/mental/fuente`. Publica en `pruebas/oracion-mental/` los archivos enumerados en `dist/sw.js` y el propio trabajador de servicio.
