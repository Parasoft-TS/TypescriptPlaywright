import { prepareCoverageSettings } from './coverage-config.ts';

try {
  const settings = prepareCoverageSettings();
  const application = new URL(process.env.BASE_URL ?? 'http://localhost:8080');
  if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0' && settings.ctpUrl.startsWith('https:')) {
    throw new Error('Clear NODE_TLS_REJECT_UNAUTHORIZED. Use trusted certificates or the scoped local CTP TLS exception.');
  }
  console.log(JSON.stringify({
    applicationURL: application.origin + application.pathname,
    ctpURL: settings.ctpUrl,
    environmentId: settings.environmentId,
    operatorId: settings.userId ?? 'single-user mode',
    parallelCoverage: settings.parallel,
    publishToDtp: settings.publishEnabled,
    ctpCertificateVerification: settings.ignoreHttpsErrors ? 'disabled for local testing' : 'enabled',
    networkRequestsMade: false,
  }, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Coverage configuration is invalid.');
  process.exitCode = 1;
}