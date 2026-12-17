/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Guide } from './src/Guide'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'prerender-guide',
      transformIndexHtml(html) {
        return html.replace('<!--gtimeline-guide-->', renderToStaticMarkup(createElement(Guide)))
      },
    },
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
