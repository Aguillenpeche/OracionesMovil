# Oración mental · Prueba de arranque

[Abrir la prueba](https://aguillenpeche.github.io/OracionesMovil/mental-prueba/) · [Abrir la versión habitual](https://aguillenpeche.github.io/OracionesMovil/mental/)

Esta edición parte de Oración mental 0.1.8. Tiene su propio acceso «Oración prueba», preferencias, notas, favoritas, historial de copias y caché. Los cambios que hagas aquí se quedan en la prueba.

Para repetir la transición, abre **Hoy → Aa → Repetir arranque**. El botón aparece cuando el reproductor está cerrado y el temporizador está parado. Para probar también el paso desde la imagen que muestra iOS, añade la prueba a la pantalla de inicio y ábrela desde su propio icono.

La vela se dibuja en el HTML y en las imágenes de iOS con la misma geometría. La pantalla principal se prepara debajo. Una vez dibujada, el logotipo y su fondo se desvanecen sin mover las tarjetas. Al volver del segundo plano se conserva la vista actual. Con «Reducir movimiento» se omite la animación.

## Desarrollo

En esta carpeta, usa Node 22.12 o posterior y ejecuta `npm ci`. Para ejecutar las pruebas y generar los archivos estáticos de esta edición, usa `npm run publicar`. El comando solo escribe en esta carpeta. No modifica la versión habitual.
