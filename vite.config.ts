import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const base = mode === 'pages' ? '/pulso/' : '/';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['pwa-icon.svg', 'pwa-maskable.svg'],
        manifest: {
          name: 'Pulso · Planificador Personal',
          short_name: 'Pulso',
          description:
            'Planificador personal minimalista y modular 100% local con vistas diaria, semanal y mensual.',
          theme_color: '#2f6f55',
          background_color: '#f7f5f0',
          display: 'standalone',
          orientation: 'portrait-primary',
          lang: 'es',
          start_url: base,
          scope: base,
          icons: [
            {
              src: 'pwa-icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
  };
});
