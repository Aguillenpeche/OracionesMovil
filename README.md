# Libro de oraciones

Edición móvil instalable de [Oraciones](https://github.com/Aguillenpeche/Oraciones) con los 16 capítulos originales, el Rosario del día, el Ángelus o Regina Caeli, las favoritas y las intenciones. [Abrir el libro](https://aguillenpeche.github.io/OracionesMovil/).

## Instalar

En Safari para iPhone, pulsa Compartir y elige «Añadir a pantalla de inicio». En Chrome para Android, abre el menú y selecciona «Instalar aplicación» o «Añadir a pantalla de inicio».

Abre la aplicación con conexión la primera vez. En «Más opciones → Instalación y uso sin conexión» puedes consultar si el libro ya está guardado.

## Usar el libro

- La estrella guarda una oración en Favoritas. El buscador localiza títulos y fragmentos del texto, con o sin tildes.
- «En oración» recoge las pestañas e intenta mantener la pantalla encendida mientras estás leyendo.
- Usa «Aa» para elegir el fondo, la letra, la alineación, el interlineado o la voz. La lectura está disponible desde «Más opciones» en cada capítulo. Las voces dependen del dispositivo y algunas requieren conexión.
- Las favoritas, la última oración, los ajustes y las intenciones se guardan en el navegador de este dispositivo. Las casillas de las intenciones se reinician cada día. Borrar los datos del sitio elimina la información guardada.
- Si el navegador tiene acceso a los datos del libro anterior, «Más opciones» permite copiar las favoritas y las intenciones una vez. No se modifica la otra edición.

## Mantenimiento

Aplicación estática en HTML, CSS y módulos de JavaScript. No necesita servidor de datos ni compilación. Para probarla en local, sirve esta carpeta en localhost. Para ejecutar las pruebas utiliza Node.js 24 y el comando `node --test pruebas.mjs`.

Al cambiar recursos de la aplicación, actualiza el identificador de caché de `sw.js` y la lista de recursos si procede. La caché está limitada a la ruta del libro. Las pruebas comparan los capítulos con la versión original `3e38536` y simulan la instalación sin red, la navegación y la lectura en voz alta.
