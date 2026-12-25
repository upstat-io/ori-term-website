// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://oriterm.com',
  // Addresses that had a page once.
  redirects: {
    '/features/tui-client': '/features/multiplexer',
  },
  integrations: [svelte(), sitemap()],
});
