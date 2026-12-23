# Libro de Oraciones 2.0.1

[Abrir Libro de Oraciones](https://aguillenpeche.github.io/OracionesMovil/v2/oraciones/)

En **Ajustes → Menús emergentes → Desenfocar el fondo** se puede volver al oscurecimiento anterior. La preferencia se guarda en el dispositivo y respeta las opciones de reducir el movimiento y la transparencia.

Al probar los menús, comprobar «Aa», «Más opciones», el índice de un capítulo, voz, copias, instalación y actualizaciones. Tras cerrar el menú se debe conservar el punto de lectura. La rama `respaldo/oraciones-2.0.0-antes-del-desenfoque` conserva la versión anterior. Para revertir este cambio en el repositorio compartido, restaurar solo `oraciones-v2/` y `v2/oraciones/`.

Requiere Node 24. Desde esta carpeta, ejecutar `npm ci` y `npm test`. Publicar el contenido de dist en v2/oraciones/ sin borrar las fuentes ni los recursos de versiones anteriores. El manifiesto y el servicio sin conexión se limitan a ese directorio.
