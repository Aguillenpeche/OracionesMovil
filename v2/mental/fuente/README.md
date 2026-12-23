# Oración mental 2.0.1

[Abrir Oración mental](https://aguillenpeche.github.io/OracionesMovil/v2/mental/)

Requiere Node 24. Desde esta carpeta, ejecutar `npm ci` y `npm test && npm run build`. Publicar el contenido de dist en v2/mental/ sin borrar las fuentes ni los recursos de versiones anteriores. El manifiesto y el servicio sin conexión se limitan a ese directorio.

## Respuesta de los botones

En **Hoy → Ajustes → Botones**, desactivar **Respuesta rápida** recupera al instante el comportamiento anterior. Se guarda por dispositivo, independientemente de las notas, favoritas y ajustes de lectura. El efecto respeta Reducir movimiento. El corazón y los botones de pausa descartan el segundo toque de un doble clic y las repeticiones en menos de 240 ms. Los saltos de audio y los cambios de letra admiten pulsaciones consecutivas.

Para recuperar el paquete 2.0.0 completo, la rama `respaldo/oracion-mental-2.0.0-antes-de-pulsacion` conserva la versión previa. Restaurar únicamente las fuentes de este cambio y `v2/mental/index.html` y `v2/mental/sw.js` en un nuevo commit, manteniendo los recursos de ambas versiones. Revisar cualquier modificación posterior antes de restaurar. Las instalaciones eligen la actualización desde Ajustes y conservan sus datos.
