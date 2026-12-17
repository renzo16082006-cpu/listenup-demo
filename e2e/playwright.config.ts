import { defineConfig } from '@playwright/test';

/**
 * Pruebas de punta a punta contra la app entera (frontend + backend + base de datos), arrancada con
 * `docker compose up --build`. Se usa el Chrome instalado en el ordenador, así no hace falta
 * descargar los navegadores de Playwright.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  // Una prueba cada vez: comparten la misma base de datos.
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    channel: 'chrome',
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
  },
});
