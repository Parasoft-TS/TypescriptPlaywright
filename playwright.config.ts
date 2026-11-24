import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { isCoverageEnabled, prepareCoverageSettings } from './scripts/coverage-config.ts';

const baseURL = process.env.BASE_URL ?? 'http://localhost:8080';
const targetURL = new URL(baseURL);
const coverageEnabled = isCoverageEnabled();

if (coverageEnabled) prepareCoverageSettings();

if (!['http:', 'https:'].includes(targetURL.protocol)) {
  throw new Error('BASE_URL must use HTTP or HTTPS.');
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: !coverageEnabled,
  forbidOnly: Boolean(process.env.CI),
  retries: coverageEnabled ? 0 : process.env.CI ? 1 : 0,
  workers: coverageEnabled ? 1 : process.env.CI ? 1 : undefined,
  globalSetup: coverageEnabled
    ? fileURLToPath(import.meta.resolve('coverage-integration-typescript/global-setup'))
    : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  outputDir: 'test-results/artifacts',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL,
    ignoreHTTPSErrors: targetURL.hostname === 'heavyarms' && process.env.IGNORE_HTTPS_ERRORS === 'true',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});