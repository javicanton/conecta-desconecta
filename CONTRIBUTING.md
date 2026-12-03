# Cómo contribuir

Conecta · Desconecta acepta recursos y correcciones. Nada entra en el sitio solo: una persona mantenedora revisa el cambio y hay que fusionar un pull request.

## Criterios de inclusión

- El recurso está en castellano o tiene edición en castellano. Los estudios pueden estar en otro idioma.
- El resumen está redactado con palabras propias. No se copia la sinopsis de la editorial ni el abstract.
- Los estudios llevan la referencia completa y el DOI cuando existen.
- No se aceptan materiales con un fin comercial encubierto.
- La imagen es opcional. Si se incluye, tiene que ser la portada o una imagen publicada con el propio recurso, no un montaje. Si no se indica, el sitio intenta tomarla de la página del enlace.

## Proponer un recurso

Abre una incidencia con la plantilla «Proponer un recurso». Cuando una persona mantenedora añade la etiqueta `aprobado` (la incidencia ya lleva `propuesta`), una acción crea `src/content/recursos/<slug>.yaml` con `fuente: contribucion` y `verificar: true`, y abre un pull request. Hasta que ese pull request se fusione, la ficha no se publica.

## Corregir una ficha

Abre una incidencia con la plantilla «Corregir un recurso». Hace falta el id de la ficha, qué está mal y la fuente de la corrección.

## Añadir una ficha a mano

1. Crea `src/content/recursos/<id>.yaml`. El `id` es un slug y tiene que coincidir con el nombre del archivo.
2. Respeta el esquema de `src/content.config.ts`. Si falta un tema, añádelo antes a `src/data/temas.yaml`.
3. Añade el id al final de `src/data/orden.yaml`.
4. `npm run build` tiene que terminar sin errores.

Las fichas nuevas que no vengan de la semilla usan `fuente: contribucion` o `fuente: ampliacion`, y `verificar: true` hasta que alguien compruebe autoría, año, enlace o DOI.
