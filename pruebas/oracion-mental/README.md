# Oración mental · Palabra de Vida

La edición de pruebas incorpora **Palabra de Vida**, de D. Jesús Higueras, publicado por la parroquia Santa María de Caná. Los episodios se consultan con el mismo catálogo que los otros canales y se escuchan desde su fuente de publicación. En **Hoy** aparecen junto a las meditaciones del día. **Buscar** permite filtrar por el canal o por el nombre del predicador.

Esta instalación tiene su propio ámbito, sus propios datos del dispositivo y su propio historial de copias.

## Compilación

En una copia de la revisión `80b187c0290be934baacb64066d425884db4c4f0`, aplica [fuente.patch](fuente.patch) y ejecuta `npm ci`, `npm test` y `npm run build` dentro de `v2/mental/fuente`. Publica en `pruebas/oracion-mental/` los archivos que enumera `dist/sw.js`, el propio trabajador de servicio.
