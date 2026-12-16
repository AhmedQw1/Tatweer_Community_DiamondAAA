import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  build: {
    // Firestore (~540 kB) is loaded on demand, so the size warning is expected for that one chunk.
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        // Vendor code rarely changes; keeping it apart means redeploys only re-download app code.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/, priority: 20 },
            { name: 'i18n', test: /node_modules[\\/](i18next|react-i18next)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Barza | برزة',
        short_name: 'Barza',
        description: 'Find farm shops, kitchens and makers in Al Dhafra, collect a stamp at each one, and spend your points locally.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#1f6b4d',
        background_color: '#faf5ec',
        categories: ['travel', 'shopping', 'lifestyle'],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Explore', url: '/explore', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'Darb', url: '/passport', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'Account', url: '/login', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'Vendor', url: '/vendor', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        // The 3D scene chunk (three.js) is only fetched by devices that can show it, so it isn't precached for everyone.
        globIgnores: ['**/scene3d-*.js'],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/scene3d-.*\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'scene3d', expiration: { maxEntries: 2 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            // Self-hosted Readex Pro subsets are fetched only when a script needs them, then kept for offline use.
            urlPattern: ({ request }: { request: Request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: {
              cacheName: 'fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Map tiles: cache what the visitor has seen so the map still works offline and loads faster next time.
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Licensed place photos from Wikimedia Commons: kept once seen, so they show offline.
            urlPattern: /^https:\/\/upload\.wikimedia\.org\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'place-photos',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
