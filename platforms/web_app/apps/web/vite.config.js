import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    svgr(),
    // PWA plugin for offline support
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'manifest.json'],
      manifest: {
        name: 'Afya_Kakuma',
        short_name: 'Afya_Kakuma',
        description: 'Electronic Medical Record for Kakuma Refugee Camp',
        theme_color: '#086981',
        background_color: '#FFFFFF',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workboxOptions: {
        // Configure Workbox for offline caching
        // Runtime caching for API requests and assets
        runtimeCaching: [
          {
            urlPattern: /^https?:\/\/.*/i,
            handler: 'NetworkFirst',
            options: {
              urlMatchOptions: {
                // Only cache successful responses
                match: 'response',
              },
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 24 * 60 * 60, // 30 days
              },
              cacheName: 'api-cache',
            },
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  base: '/',
  define: {
    'process.env.NEXTAUTH_URL': 'location.origin',
    'process.env.NEXTAUTH_URL_INTERNAL': 'location.origin',
    'process.env.VERCEL_URL': '""',
  },
  server: {
    port: 5173,
    proxy: {
      '/api/auth': { target: 'http://localhost:3001', changeOrigin: false },
      '/api/staff': { target: 'http://localhost:3001', changeOrigin: false },
      '/api/clinicians': { target: 'http://localhost:3001', changeOrigin: false },
      '/api/consultations': { target: 'http://localhost:3001', changeOrigin: false },
      '/api/lab-orders': { target: 'http://localhost:3001', changeOrigin: false },
      '/api/pharmacy': { target: 'http://localhost:3001', changeOrigin: false },
      '/api/billing': { target: 'http://localhost:3001', changeOrigin: false },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        // Asset naming for cache busting
        assetFileNames: 'assets/[name]-[hash][extname]',
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
      },
    },
  },
  optimizeDeps: {
    include: ['dexie', 'zustand', 'react-router-dom'],
  },
  // Avoid reverting to SWR when going offline
  // This helps with the offline-first experience
  ssr: {
    noExternal: ['dexie', 'zustand'],
  },
});