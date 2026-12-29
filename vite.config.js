import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    tailwindcss(),
    {
      name: 'route-rewrites',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith('/server/') || req.url === '/server' || req.url?.startsWith('/data/') || req.url === '/data') {
            res.statusCode = 403;
            res.end('Forbidden');
            return;
          }
          if (req.url === '/admin' || req.url === '/admin/') {
            req.url = '/admin.html';
          } else if (req.url === '/privacy' || req.url === '/privacy/' || req.url === '/terms' || req.url === '/terms/') {
            req.url = '/legal.html';
          }
          next();
        });
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html'),
        legal: resolve(__dirname, 'legal.html'),
        notfound: resolve(__dirname, '404.html'),
      },
    },
  },
  server: {
    port: 5173,
    fs: {
      deny: ['**/server/**', '**/data/**'],
    },
    watch: {
      ignored: ['**/data/**', '**/uploads/**', '**/server/**', '**/api/**'],
    },
    proxy: {
      '/api': 'http://localhost:3001',
      '/uploads': 'http://localhost:3001',
      '/sitemap.xml': 'http://localhost:3001',
      '/robots.txt': 'http://localhost:3001',
    },
  },
});
