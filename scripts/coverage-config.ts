import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadSettings } from 'coverage-integration-typescript';

/** Select coverage explicitly; ordinary UI tests never start a CTP session. */
export function isCoverageEnabled(): boolean {
  const value = process.env.COVERAGE_ENABLED ?? 'false';
  if (value !== 'true' && value !== 'false') {
    throw new Error('COVERAGE_ENABLED must be true or false.');
  }
  return value === 'true';
}

/** Resolve coverage settings without contacting CTP or the application. */
export function prepareCoverageSettings() {
  if (process.env.PARASOFT_COVERAGE_PUBLISH !== undefined) {
    throw new Error('Remove PARASOFT_COVERAGE_PUBLISH; use dtp.publish in coverage-integration.properties.');
  }
  process.env.PARASOFT_COVERAGE_SETTINGS ??= fileURLToPath(new URL('../coverage-integration.properties', import.meta.url));
  if (!process.env.CTP_USER_ID?.trim()) {
    process.env.CTP_USER_ID = `playwright-${randomUUID()}`;
  }
  return loadSettings(process.env.PARASOFT_COVERAGE_SETTINGS);
}