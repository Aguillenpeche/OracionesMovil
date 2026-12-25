# Oración mental 2.0.5

[Abrir Oración mental](https://antonio-guillen-peche.github.io/OracionesMovil/v2/mental/)

El reproductor muestra el tiempo en el aro y sitúa los saltos de 15 segundos a los lados. El menú inferior y los filtros de búsqueda usan el mismo cristal. En Hoy, Ajustes está junto a Calendario.

Requiere Node 24. Desde esta carpeta, ejecutar `npm ci` y `npm test && npm run build`. Publicar el contenido de dist en v2/mental/ sin borrar las fuentes ni los recursos de versiones anteriores. El manifiesto y el servicio sin conexión se limitan a ese directorio.

## Menús emergentes

En **Hoy → Ajustes → Menús emergentes**, el interruptor **Desenfocar el fondo** permite volver al oscurecimiento anterior. La elección se guarda en el dispositivo y es independiente de **Respuesta rápida**. El efecto se omite si se detecta la preferencia del sistema para reducir la transparencia. Con movimiento reducido se omite la transición.

La app conserva el color de la cabecera en el borde superior. El sistema controla la franja de la hora y la batería. Al revisar una publicación en el iPhone, abrir Aa, el temporizador y el calendario desde el icono instalado. Comprobar el color al cerrar, al cambiar de tema y al volver desde otra app.

En iOS el desenfoque se aplica a una única capa fija detrás del diálogo. Para comprobar los bordes, abrir **Aa** desde **Hoy** y revisar el botón **Calendario**. Después, abrir el calendario desde **Buscar** y revisar los cinco filtros y el icono del calendario. Repetir al cambiar de pestaña y al cerrar el menú.

La rama `respaldo/oracion-mental-2.0.2-antes-del-contorno` conserva la versión anterior a esta corrección. La rama `respaldo/oracion-mental-2.0.1-antes-del-desenfoque` conserva la versión previa al desenfoque.

## Respuesta de los botones

En **Hoy → Ajustes → Botones**, desactivar **Respuesta rápida** recupera al instante el comportamiento anterior. Se guarda por dispositivo, independientemente de las notas, favoritas y ajustes de lectura. El efecto respeta Reducir movimiento. El corazón y los botones de pausa descartan el segundo toque de un doble clic y las repeticiones en menos de 240 ms. Los saltos de audio y los cambios de letra admiten pulsaciones consecutivas.

Para recuperar el paquete 2.0.0 completo, la rama `respaldo/oracion-mental-2.0.0-antes-de-pulsacion` conserva la versión previa. Restaurar únicamente las fuentes de este cambio y `v2/mental/index.html` y `v2/mental/sw.js` en un nuevo commit, manteniendo los recursos de ambas versiones. Revisar cualquier modificación posterior antes de restaurar. Las instalaciones eligen la actualización desde Ajustes y conservan sus datos.
