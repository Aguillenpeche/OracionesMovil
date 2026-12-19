# Libro de oraciones

[Abrir la aplicación](https://aguillenpeche.github.io/OracionesMovil/react/) · [Abrir la edición clásica](https://aguillenpeche.github.io/OracionesMovil/)

[Instalar en iPhone con el icono blanco](https://aguillenpeche.github.io/OracionesMovil/react/iphone.html). En Safari, pulsa **Compartir → Añadir a pantalla de inicio** y activa **Abrir como app web**. Si ya hay otro icono instalado, consérvalo mientras compruebas el nuevo. Las dos instalaciones pueden tener datos locales distintos.

## Instalar y usar

En iPhone, abre el libro en Safari y pulsa **Compartir → Añadir a pantalla de inicio**. En Android, abre el menú de Chrome y elige **Instalar aplicación** o **Añadir a pantalla de inicio**. Una vez descargada, comprueba el estado en **Más opciones → Instalación y uso sin conexión**.

- Elige **Mañana**, **Mediodía**, **Tarde** o **Noche**. En **Personalizar accesos** puedes escoger hasta seis oraciones por franja y ordenarlas. El Ángelus cambia al Regina Caeli en tiempo pascual.
- **Lectura espiritual** muestra un breve consejo. Pulsa **Entendido** para seguir en la misma pantalla.
- En **Mi plan de vida** puedes añadir, vincular y ordenar las prácticas del día. Cada día comienza con las casillas en blanco.
- En **Rosario** puedes ofrecer cada misterio por una intención y continuar en la cuenta que dejaste. Los veinte misterios incluyen una referencia bíblica, una paráfrasis y una meditación.
- **Favoritas** permite crear carpetas y guardar oraciones propias. **Buscar** encuentra títulos y fragmentos también sin tildes.
- Pulsa **En oración** para ocultar los controles y toca la pantalla para recuperarlos. La app intenta mantener la pantalla encendida.
- En **Aa → Interlineado y voz** puedes escoger entre las voces disponibles en el dispositivo. En iPhone también puedes utilizar «Leer pantalla». Algunas voces pueden requerir conexión.

En **Aa → Fondo**, elige **Blanco**, **Claro** (marfil) o **Noche**. Al abrir la aplicación aparece el logotipo sobre blanco. La portada lo sustituye en cuanto está lista, sin temporizador, con el fondo elegido. Quienes usaban Azul pasan a Blanco y las demás preferencias se conservan.

## Actualizaciones

Cuando hay una versión nueva lista, al abrir la app o volver a ella puedes elegir **Actualizar ahora** o **Más tarde**. Si lo dejas para más tarde, seguirás usando la misma versión aunque cierres la app. Se te volverá a preguntar al abrirla. La primera instalación no muestra este aviso.

## Datos del dispositivo

Esta versión utiliza sus propios ajustes, favoritas, intenciones, punto de lectura y contador. Si el mismo navegador puede acceder a los datos del libro anterior, **Más opciones → Copiar favoritas e intenciones** permite añadirlos una vez. Las copias quedan separadas. Al cambiar de día se reinician las casillas de las intenciones y del plan. El Rosario guiado sigue disponible hasta que lo completes o empieces otro.

Los datos personales se guardan en el almacenamiento local del navegador. La aplicación no los envía a GitHub ni a un servidor de datos. Se pueden perder si se borran los datos del sitio.

## Desarrollo y publicación

El proyecto usa React, TypeScript y Vite con Node.js 24. Desde la raíz del repositorio, ejecuta

```sh
cd react
npm ci --ignore-scripts
npm test
npm run dev
```

El código de la interfaz está en `app/`. El script `scripts/libro.mjs` extrae los 16 capítulos y el índice del documento `../index.html`. El calendario, el buscador, la división silábica, los gestos y los estilos aprovechan módulos del libro móvil. Los recursos de la versión compilada se sirven desde esta carpeta. No se requiere un servidor adicional.

Para preparar la publicación usa `npm run publicar`. Vuelve a compilar, ejecuta las pruebas y copia la salida verificada a esta carpeta. Revisa los cambios de `react/` y conserva las ramas `main` y `gh-pages` sincronizadas. GitHub Pages sirve directamente la rama `gh-pages`. Los cambios futuros en los textos o recursos de la edición móvil se incorporan al volver a compilar.

Las licencias de las tipografías se conservan en [licencias.txt](../licencias.txt).

## Copias de seguridad

En la edición React y su acceso para iPhone, abre **Mis intenciones → Copias de seguridad** o **Más opciones → Copias de seguridad**. Las dos entradas usan el almacenamiento que iOS o el navegador asigne a cada instalación. La primera copia se crea al abrir la nueva versión. Cada día de uso se actualiza al volver al libro y al guardar intenciones, favoritas, oraciones propias, carpetas, el plan, los ajustes, el punto de lectura y el progreso del Rosario. Si el libro permanece cerrado no se realizan tareas en segundo plano.

El calendario muestra los días con copias, del más reciente al más antiguo. Pulsa una fecha o elígela en **Ir a una fecha** y pulsa **Ir**. Verás cada copia de ese día con su hora, tipo y número de intenciones y favoritas. Pulsa una para revisarla antes de confirmar. **Todas las fechas** vuelve al calendario.

El historial local en IndexedDB conserva las 12 últimas copias diarias, 12 manuales, el cambio anterior, 3 anteriores a editar o quitar intenciones u oraciones propias y 3 previas a restaurar. Las fechas muestran la hora local. El listado muestra cantidades y fechas sin nombres ni motivos. Las copias locales, como los datos de la app, dependen del almacenamiento del navegador. Se pueden perder si se borran los datos o se pierde el dispositivo.

- **Crear copia ahora** añade una copia manual al dispositivo.
- **Descargar copia** genera un archivo cifrado en el dispositivo con AES-GCM de 256 bits y PBKDF2-SHA-256 con 600 000 iteraciones. Elige una contraseña de 10 caracteres o más y guárdala por separado. Sin ella no podrás abrir el archivo. La app no guarda esta contraseña ni envía el archivo a ningún servidor.
- **Abrir archivo** permite recuperar la copia en otro móvil. Revisa las cantidades y elige **Añadir intenciones que faltan** para conservar la lista actual, o **Restaurar todo** para volver al estado de la copia.
- El libro guarda una copia antes de cada restauración que cambia datos. Recupera **Antes de restaurar** para deshacerla. Las copias de la edición 0.2.7 se pueden abrir con su contraseña original. Al restaurar una de ellas por completo, el plan recupera su configuración inicial.

La edición clásica mantiene su propio almacenamiento. Para incorporar sus intenciones, usa la opción de copia del libro anterior cuando esté disponible.

## Recuperación de la edición anterior

La rama [respaldo/oraciones-v0.2.7](https://github.com/Aguillenpeche/OracionesMovil/tree/respaldo/oraciones-v0.2.7) conserva la versión 0.2.7, en el commit `31c89830f37fc3741726511b32435bc58c5f2257`. Para recuperarla, prepara un nuevo commit con los archivos de `react/` de esa rama, comprueba los cambios y publícalo en `main` y `gh-pages`. Mantén intactas la edición clásica, la prueba y las direcciones de instalación.

El respaldo de GitHub contiene el código y los archivos publicados. Las copias de datos personales permanecen en cada dispositivo. La versión 0.3.0 conserva las claves de la versión anterior y guarda las nuevas funciones en una clave local independiente. Al volver a la 0.2.7, estas nuevas funciones dejan de estar visibles. La prueba mantiene su propio almacenamiento.
