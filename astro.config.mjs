import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// Dominio propio: cambia `site` a 'https://tudominio.org', pon `base: '/'`
// y crea public/CNAME con una sola línea (el dominio, sin https:// ni comentarios).
// GitHub Pages lee ese archivo tal cual: un comentario dentro rompería el dominio.
export default defineConfig({
  site: 'https://javicanton.github.io',
  base: '/conecta-desconecta',
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [sitemap()],
});
