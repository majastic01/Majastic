import process from 'node:process';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';

const siteUrl = process.env.PUBLIC_SITE_URL || 'https://majasticstudio.com';

export default defineConfig({
  site: siteUrl,
  output: 'static',
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/citadel'),
      i18n: {
        defaultLocale: 'id',
        locales: {
          id: 'id-ID',
          en: 'en-US',
        },
      },
    }),
  ],
  i18n: {
    defaultLocale: 'id',
    locales: ['id', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [
      tailwindcss(),
      glsl({
        minify: true,
        defaultExtension: 'glsl',
      }),
    ],
    build: {
      chunkSizeWarningLimit: 600,
      // Keep Three.js, Postprocessing, and Motion vendors cleanly split & cacheable
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/postprocessing')) {
              return 'postprocessing-vendor';
            }
            if (id.includes('node_modules/three')) {
              return 'three-vendor';
            }
            if (id.includes('node_modules/gsap') || id.includes('node_modules/lenis')) {
              return 'motion-vendor';
            }
          },
        },
      },
    },
  },
});
