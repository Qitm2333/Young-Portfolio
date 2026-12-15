import path from 'path';
import { connectionPlayground, connectionStudio } from './src/data/connection';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { PROJECT_EMBEDS } from './src/data/projectEmbeds';
import { aiChatPlugin } from './server/aiChat';
import { PROJECT_RESOURCES } from './src/data/projectResources';
import { projectStudyRedirects } from './server/projectStudyRedirects';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), projectStudyRedirects(), aiChatPlugin(process.env.DEEPSEEK_API_KEY || env.DEEPSEEK_API_KEY || '')],
      build: {
        rollupOptions: {
          input: {
            connectionPlayground: path.resolve(__dirname, connectionPlayground),
            connectionStudio: path.resolve(__dirname, connectionStudio),
            main: path.resolve(__dirname, 'index.html'),
            ...Object.fromEntries([...new Set([...Object.values(PROJECT_EMBEDS), ...Object.values(PROJECT_RESOURCES)].map(module => module.entry))]
              .map((entry, index) => [`projectStudy${index}`, path.resolve(__dirname, entry)])),
          },
        },
      },
      base: mode === 'production' ? '/Young-Portfolio/' : '/',
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
