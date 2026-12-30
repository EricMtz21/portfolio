// @ts-check
import { defineConfig } from 'astro/config';
import icon from 'astro-icon';

// https://astro.build/config
export default defineConfig({
  site: "https://www.ericmartinez.dev", // the bare domain redirects here,
  integrations: [icon()],
  devToolbar: { enabled: false },
  prefetch: {
    defaultStrategy: "viewport",
  },
  i18n: {
    defaultLocale: "es",
    locales: ["es", "en"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
