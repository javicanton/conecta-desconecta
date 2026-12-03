# Conecta · Desconecta

Recursos para crecer (y vivir) con menos pantallas. Un catálogo estático de libros, estudios, informes, guías, herramientas, series, podcasts y organizaciones, pensado para familias, docentes y profesionales que quieren retrasar el smartphone y el acceso libre a internet.

La selección inicial procede de la guía *Tecnología y salud mental*, de Altxa Burua y la Biblioteca Municipal Ignacio Aldecoa.

## Arrancar en local

```bash
npm install
npm run dev
```

El sitio se abre en `http://localhost:4321/conecta-desconecta/`.

Otros comandos:

- `npm run build` construye el sitio y el índice de búsqueda.
- `npm run check` valida los tipos.
- `npm run check:enlaces` comprueba enlaces y DOI y escribe `informes/enlaces.md`.
- `npm run informe:verificar` lista las fichas pendientes en `informes/pendientes.md`. Ese informe no se publica.

## Añadir una ficha a mano

Crea `src/content/recursos/<id>.yaml`. El `id` tiene que coincidir con el nombre del archivo. Si falta un campo o un tema no está en `src/data/temas.yaml`, el build falla.

Campos obligatorios: `id`, `titulo`, `tipo`, `autoria`, `anio`, `idioma`, `publico`, `edad_min`, `temas`, `resumen`, `fuente` y `verificar`. No inventes autoría, año ni DOI: si no constan, déjalos vacíos. Los criterios están en `CONTRIBUTING.md`.

La vía habitual es abrir una propuesta con la plantilla de GitHub. Una persona mantenedora añade la etiqueta `aprobado` y una Action abre un pull request. Nada se publica hasta que ese PR se fusiona.

## Despliegue

Cada push a `main` publica el sitio con GitHub Actions (`withastro/action` y `actions/deploy-pages`).

La dirección es https://javicanton.github.io/conecta-desconecta/

Para un dominio propio, cambia `site` y `base` en `astro.config.mjs` (el comentario del archivo indica cómo) y crea `public/CNAME` con una sola línea: el dominio, sin `https://` y sin comentarios.

## Licencias

El código está bajo MIT (`LICENSE`). Los textos de las fichas y de la interfaz están bajo CC BY-SA 4.0 (`LICENSE-CONTENIDO`).
