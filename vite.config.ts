import { defineConfig } from 'vite';

// Relative base so the build works from any sub-path (GitHub Pages project sites, previews).
export default defineConfig({
  base: './',
  // Cloud saves: the Vercel Supabase integration names its public values NEXT_PUBLIC_SUPABASE_*
  // (project URL, anon and publishable keys). Only those reach the browser; secret and
  // service-role keys have other names and are never bundled.
  envPrefix: ['VITE_', 'NEXT_PUBLIC_SUPABASE_'],
  server: {
    host: '0.0.0.0',
    port: 4317,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4318,
    strictPort: true,
  },
  optimizeDeps: {
    entries: ['index.html'],
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('node_modules/phaser') ? 'phaser' : undefined),
      },
    },
  },
});
