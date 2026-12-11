// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Production runs on https://cartium.store (Vercel). SITE_URL and BASE_PATH let the same build run
// elsewhere, e.g. on GitHub Pages under /<repo>/ (the Pages workflow passes both).
const site = process.env.SITE_URL || 'https://cartium.store';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  // One URL per page: /guides/ with the slash. vercel.json redirects /guides to /guides/ (308).
  trailingSlash: 'always',
  build: {
    inlineStylesheets: 'always',
  },
  image: {
    responsiveStyles: false,
  },
  integrations: [
    // Only canonical, indexable pages: 404 and the noindex cookies note are left out.
    sitemap({ filter: (page) => !/\/(404|cookies)\/?$/.test(page) }),
  ],
  devToolbar: { enabled: false },
});
