import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, mode, isPreview }) => {
  const isStatic = mode === 'static'
  const { VITE_CONVEX_URL: convexUrl } = loadEnv(mode, '.')
  if (command === 'build' && !isPreview && !isStatic && !convexUrl?.trim()) {
    throw new Error('Set VITE_CONVEX_URL for production builds. Use npm run build:static for an offline preview.')
  }

  return {
    plugins: [react(), tailwindcss()],
    base: '/',
    ...(isStatic && { define: { 'import.meta.env.VITE_CONVEX_URL': JSON.stringify('') } }),
  }
});
