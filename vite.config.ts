import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import {VitePWA} from "vite-plugin-pwa"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), 
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "autoUpdate",
      manifest: {
      name: "Dispensa Familiare", short_name: "Dispensa",
      start_url: "/", display: "standalone",
      theme_color: "#ffffff", background_color: "#ffffff",
      icons: [
        { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
        { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
        { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
      ]
    }
  })
  ],
  
})

