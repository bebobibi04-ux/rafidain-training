import { execSync } from 'node:child_process'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the app from /<repository name>/.
const base = '/rafidain-training/'

// When this version was published. The library import uses it to know which library is newest.
const publishedAt = process.env.CI ? execSync('git log -1 --format=%cI').toString().trim() : Date.now()
const builtAt = new Date(publishedAt).toISOString()

export default defineConfig({
  base,
  define: { __BUILT_AT__: JSON.stringify(builtAt) },
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: null,
      injectManifest: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'] },
      manifest: {
        id: base,
        name: 'Rafidain Training',
        short_name: 'Rafidain',
        description: 'Solo football training for a centre back.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0c2a1b',
        theme_color: '#0c2a1b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ],
  test: { include: ['tests/**/*.test.ts'], testTimeout: 20000 }
})
