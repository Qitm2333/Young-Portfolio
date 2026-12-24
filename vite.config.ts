import path from 'path';
import { connectionPlayground, connectionStudio } from './src/data/connection';
import { sheepLineTest00Entry } from './src/data/sheepLine';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { projectStudyPages, studyPages } from './server/projectStudyPages';
import { aiChatPlugin } from './server/aiChat';
import { projectStudyRedirects } from './server/projectStudyRedirects';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), projectStudyPages(), projectStudyRedirects(), aiChatPlugin(process.env.DEEPSEEK_API_KEY || env.DEEPSEEK_API_KEY || '')],
      build: {
        rollupOptions: {
          input: {
            connectionPlayground: path.resolve(__dirname, connectionPlayground),
            connectionStudio: path.resolve(__dirname, connectionStudio),
            sheepLineReset: path.resolve(__dirname, 'projects/sheep-line/index.html'),
            sheepLineTest00: path.resolve(__dirname, sheepLineTest00Entry),
            main: path.resolve(__dirname, 'index.html'),
            ...Object.fromEntries([...studyPages.values()]
              .map((source, index) => [`projectStudy${index}`, path.resolve(__dirname, source)])),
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
