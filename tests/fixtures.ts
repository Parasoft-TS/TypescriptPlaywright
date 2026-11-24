import { test as playwrightTest, expect } from '@playwright/test';
import { test as coverageTest } from 'coverage-integration-typescript/playwright';
import { isCoverageEnabled } from '../scripts/coverage-config.ts';

/** Keep one import for UI-only tests and explicitly enabled coverage runs. */
export const test: typeof playwrightTest = isCoverageEnabled() ? coverageTest : playwrightTest;
export { expect };