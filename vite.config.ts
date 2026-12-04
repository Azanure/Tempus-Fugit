import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: 'client',
  plugins: [react()],
  build: {
    outDir: '../dist/client',
    emptyOutDir: true,
    // three.js pèse à lui seul plus de 600 ko : l'avertissement par défaut (500 ko) ne nous apprend rien.
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        // Les bibliothèques à part : elles changent rarement, le navigateur les garde en cache d'une version à l'autre.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 3 },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 2 },
            { name: 'bibliotheques', test: /node_modules[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
})
