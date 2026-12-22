# Libro de oraciones · Esencial

Esta variante se sirve en [/OracionesMovil/react/pruebas/esencial/](https://aguillenpeche.github.io/OracionesMovil/react/pruebas/esencial/). Comparte el texto, el buscador, la lectura en voz alta, el Rosario, los formularios y las copias con el código del libro. La instalación, la caché y los datos de uso se separan por ruta.

## Compilación y pruebas

Desde `react/`, con Node 24 y las dependencias del archivo de bloqueo, ejecuta

```sh
npm ci
node esencial/compilar.mjs
node --test pruebas/*.test.mjs esencial/comprobar.test.mjs
```

La compilación regenera los ficheros temporales del libro y solo sustituye la salida de `pruebas/esencial/`. El último test contrasta el contenido de las oraciones con la edición publicada en `react/assets/`. Al preparar una actualización de la prueba, incrementa el sufijo de versión en `esencial/compilar.mjs` y revisa los cambios de `react/esencial/` y `react/pruebas/esencial/` antes de subirlos.

## Revisión en móvil

Comprueba las cuatro franjas de Hoy, el regreso a la oración anterior y al Rosario, la estrella de favoritas y las opciones de lectura. Verifica los modos claro y noche, el tamaño máximo, los cambios rápidos de pestaña y la opción de reducir movimiento. Después de la primera descarga abre la prueba sin red para comprobar los datos locales.
