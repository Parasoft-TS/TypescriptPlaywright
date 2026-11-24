import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isCoverageEnabled, prepareCoverageSettings } from './coverage-config.ts';

const args = process.argv.slice(2);
const playwrightArgs: string[] = [];
let baseURL: string | undefined;

for (let index = 0; index < args.length; index += 1) {
  const argument = args[index];
  if (argument === '--coverage') {
    process.env.COVERAGE_ENABLED = 'true';
  } else if (argument === '--base-url' || argument.startsWith('--base-url=')) {
    const value = argument === '--base-url' ? args[++index] : argument.slice('--base-url='.length);
    if (!value || value.startsWith('--') || baseURL !== undefined) {
      console.error('Provide --base-url once, followed by a complete HTTP or HTTPS URL.');
      process.exit(1);
    }
    baseURL = value;
  } else {
    playwrightArgs.push(argument);
  }
}

if (isCoverageEnabled()) {
  try {
    prepareCoverageSettings();
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Coverage configuration is invalid.');
    process.exit(1);
  }
}

const result = spawnSync(
  process.execPath,
  [fileURLToPath(import.meta.resolve('@playwright/test/cli')), 'test', ...playwrightArgs],
  {
    stdio: 'inherit',
    env: { ...process.env, ...(baseURL === undefined ? {} : { BASE_URL: baseURL }) },
  },
);

if (result.error) {
  console.error(result.error.message);
}
process.exit(result.status ?? 1);