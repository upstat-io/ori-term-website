// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://oriterm.com',
  integrations: [
    svelte(),
    // An address that only leads on is not for search engines.
    sitemap({ filter: (page) => !page.includes('/features/tui-client') }),
  ],
});
