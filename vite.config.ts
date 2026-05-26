import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      // Aumenta limite de aviso de chunk para evitar falsos alarmes
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          // Manual chunks para code splitting otimizado
          manualChunks: {
            // Vendor React — carregado primeiro, cacheado entre deploys
            'vendor-react': ['react', 'react-dom'],
            // Motion library separada — pesada, lazy carregada
            'vendor-motion': ['motion'],
            // Supabase separado — não necessário no initial render
            'vendor-supabase': ['@supabase/supabase-js'],
            // Lucide icons — tree-shakeable mas separar ajuda no cache
            'vendor-icons': ['lucide-react'],
          },
          // Nomes de arquivo com hash para cache busting eficiente
          entryFileNames: 'assets/[name]-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
        },
      },
      // Minificação agressiva para produção
      minify: 'esbuild' as const,
      // Source maps apenas em dev
      sourcemap: process.env.NODE_ENV === 'development',
      // Target moderno para mobile Chrome/Safari
      target: ['es2020', 'chrome80', 'safari13'],
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
    // Pré-bundling mais inteligente
    optimizeDeps: {
      include: ['react', 'react-dom', 'lucide-react'],
      exclude: ['motion'], // motion tem ESM próprio, não prebundle
    },
  };
});
