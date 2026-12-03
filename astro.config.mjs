import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// GitHub Pages sirve el sitio en /conecta-desconecta.
// Vercel lo sirve en la raíz de conecta-desconecta.vercel.app.
// VERCEL=1 lo define la plataforma durante el build.
const enVercel = process.env.VERCEL === '1';
const dominioVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'https://conecta-desconecta.vercel.app';

// Dominio propio en GitHub Pages: cambia el sitio de Pages, pon su base en '/'
// y crea public/CNAME con una sola línea (el dominio, sin https:// ni comentarios).
export default defineConfig({
  site: enVercel ? dominioVercel : 'https://javicanton.github.io',
  base: enVercel ? '/' : '/conecta-desconecta',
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
