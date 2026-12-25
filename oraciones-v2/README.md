# Libro de Oraciones 2.0.3

[Abrir Libro de Oraciones](https://antonio-guillen-peche.github.io/OracionesMovil/v2/oraciones/)

El menú inferior permite cambiar de sección con un toque o arrastrando la pestaña. El modo de lectura conserva sus controles de índice, concentración y voz.

La zona de la hora y la batería conserva el color de la cabecera durante el cierre de las ventanas. Al comprobar la transición, revisar también el desplazamiento largo y los fondos Claro y Noche.

En **Ajustes → Menús emergentes → Desenfocar el fondo** se puede volver al oscurecimiento anterior. La preferencia se guarda en el dispositivo y respeta las opciones de reducir el movimiento y la transparencia.

Al probar los menús, comprobar «Aa», «Más opciones», el índice de un capítulo, voz, copias, instalación y actualizaciones. Tras cerrar el menú se debe conservar el punto de lectura. La rama `respaldo/oraciones-2.0.1-antes-del-ajuste-superior` conserva la versión anterior. Para revertir este cambio en el repositorio compartido, restaurar solo `oraciones-v2/` y `v2/oraciones/`.

Requiere Node 24. Desde esta carpeta, ejecutar `npm ci` y `npm test`. Publicar el contenido de dist en v2/oraciones/ sin borrar las fuentes ni los recursos de versiones anteriores. El manifiesto y el servicio sin conexión se limitan a ese directorio.
