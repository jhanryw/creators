import { defineConfig } from '@playwright/test';
import { SECRET } from './tests/support/fake-gas.mjs';

// Sempre contra o build de produção e o webhook simulado: nunca grava na planilha real.
export default defineConfig({
  testDir: './tests',
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', channel: 'chrome' },
  webServer: [
    { command: 'node tests/support/fake-gas.mjs', url: 'http://localhost:4599/__rows', reuseExistingServer: false },
    {
      command: 'node scripts/start-standalone.mjs',
      url: 'http://localhost:4173/api/health',
      reuseExistingServer: false,
      env: {
        PORT: '4173',
        NEXT_PUBLIC_SITE_URL: 'http://localhost:4173',
        GOOGLE_SHEETS_WEBHOOK_URL: 'http://localhost:4599/exec',
        GOOGLE_SHEETS_WEBHOOK_SECRET: SECRET,
        NEXT_PUBLIC_META_PIXEL_ID: '000000000000000',
        META_CAPI_ACCESS_TOKEN: '',
      },
    },
  ],
});
