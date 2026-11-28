import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { PROJECT_EMBEDS } from './src/data/projectEmbeds';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      build: {
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'index.html'),
            ...Object.fromEntries([...new Set(Object.values(PROJECT_EMBEDS).map(module => module.entry))]
              .map((entry, index) => [`projectStudy${index}`, path.resolve(__dirname, entry)])),
          },
        },
      },
      base: mode === 'production' ? '/Young-Portfolio/' : '/',
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY || ''),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || '')
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
