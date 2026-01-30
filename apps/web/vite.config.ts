import path from 'node:path'
import { TanStackRouterVite } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  const plugins = [TanStackRouterVite({ autoCodeSplitting: true }), react()]

  // Add Cloudflare plugin only for production builds
  if (command === 'build') {
    // Cloudflare Pages handles static assets, no special plugin needed
  }

  return {
    plugins,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@starter/gateway': path.resolve(__dirname, '../../services/gateway')
      }
    },
    server: {
      port: 3000,
      proxy: {
        '/rpc': {
          target: 'http://localhost:8790',
          changeOrigin: true
        }
      }
    }
  }
})
