import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const productionContentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
].join('; ');

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    react(),
    {
      name: 'siftshield-production-content-security-policy',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          if (mode !== 'production' || html.includes('http-equiv="Content-Security-Policy"')) {
            return html;
          }

          return html.replace(
            '</head>',
            `    <meta http-equiv="Content-Security-Policy" content="${productionContentSecurityPolicy}">
  </head>`,
          );
        },
      },
    },
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
}));
