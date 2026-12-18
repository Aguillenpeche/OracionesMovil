# Libro de oraciones · Versión de prueba

Esta edición se abre en [prueba/](https://aguillenpeche.github.io/OracionesMovil/prueba/). La [edición habitual](https://aguillenpeche.github.io/OracionesMovil/react/) sigue en su dirección de siempre. La base de esta prueba es la versión 0.2.7 del proyecto, en el commit `31c89830f37fc3741726511b32435bc58c5f2257`.

## Cómo probarla

- En la portada, cambia el momento del día y pulsa **Personalizar accesos**. Se pueden añadir y ordenar hasta seis por franja.
- En **Mi plan de vida**, añade una práctica y márcala. Al cambiar el día local se mantienen las prácticas y el orden, con las casillas en blanco.
- En **Rosario**, escoge un grupo y ofrece un misterio por una intención. Tras unas avemarías, cierra la página y ábrela de nuevo. **Continuar el Rosario** recupera el misterio y la cuenta. Las referencias bíblicas acompañan a pasajes parafraseados y meditaciones originales.
- En una oración, pulsa **En oración** para ocultar los controles. Un toque en la pantalla los devuelve.
- En **Favoritas**, crea una carpeta y añade una oración del libro o una propia.
- En **Buscar**, escribe «Alma de Cristo» o una frase del texto. El resultado muestra el fragmento y resalta las coincidencias.

## Datos y vuelta a la edición habitual

La prueba tiene su propio manifiesto, ámbito de servicio, caché e historial de copias. Los datos se guardan en el navegador bajo el prefijo `oraciones-prueba-1:` y la ruta de la aplicación. La prueba comparte el origen web con la edición habitual. La separación es lógica y los cambios no se sincronizan entre ambas. Los archivos cifrados de la prueba se reconocen por el identificador `libro-oraciones-prueba`.

Para dejar de usar esta edición, basta con volver al icono o al enlace habitual. No hace falta desinstalar nada ni borrar los datos del navegador. Se puede guardar una copia cifrada desde **Copias de seguridad** en la prueba antes de dejarla.

## Compilación

Desde la raíz del repositorio con Node.js 22.12 o posterior y las dependencias de `react/` instaladas, ejecuta `node prueba/compilar.mjs`.

El script combina `react/app/` con `prueba/src/` en una carpeta temporal. Lee el libro ya generado y las imágenes de la edición base, comprueba los tipos y compila con Vite. El resultado se escribe únicamente en `prueba/`. Los recursos vigentes se enumeran en `prueba/sw.js`. Para probar el uso sin conexión, sirve el repositorio completo en localhost o mediante HTTPS.

