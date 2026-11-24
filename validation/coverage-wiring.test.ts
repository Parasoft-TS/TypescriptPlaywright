import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { parseSettings } from 'coverage-integration-typescript';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const loginPage = '<!doctype html><title>ParaBank</title><h2>Customer Login</h2><div id="loginPanel"><form method="post" action="/parabank/login.htm"><input name="username"><input name="password" type="password"><input type="submit" value="Log In"></form></div>';
const accountsPage = '<!doctype html><title>ParaBank</title><h1>Accounts Overview</h1><a href="/parabank/logout.htm">Log Out</a>';

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 65_536) throw new Error('Fixture request exceeded its size limit.');
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function runWiring(coverage: boolean): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), 'parabank-coverage-wiring-'));
  const events: Array<{ action: string; test?: string; testCase?: string; result?: string }> = [];
  const failures: string[] = [];
  let operator: string | undefined;
  let activeTest: { test: string; testCase: string } | undefined;
  let appRequests = 0;
  let signedOutURL = '';
  let externalRequests = 0;

  async function handleRequest(request: IncomingMessage, response: ServerResponse) {
    const path = new URL(request.url ?? '/', 'http://fixture.invalid').pathname;
    if (path.startsWith('/em/api/v3/environments/7/')) {
      assert.equal(coverage, true, 'UI-only mode must not contact CTP.');
      assert.equal(request.headers.authorization, `Basic ${Buffer.from('fixture-ctp-user:fixture-ctp-password').toString('base64')}`);
      const data = JSON.parse(await readBody(request)) as Record<string, unknown>;
      assert.ok(typeof data.userId === 'string');
      if (!operator) {
        operator = data.userId;
        assert.match(operator, /^playwright-[0-9a-f-]{36}$/);
      }
      assert.equal(data.userId, operator);
      response.setHeader('Content-Type', 'application/json');
      if (path.endsWith('/session/start')) {
        events.push({ action: 'session-start' });
        response.end(JSON.stringify({ session: 'wiring-session' }));
      } else if (path.endsWith('/test/start')) {
        assert.equal(activeTest, undefined, 'The initial coverage mode must remain serial.');
        assert.ok(typeof data.test === 'string');
        assert.ok(typeof data.testCase === 'string');
        activeTest = { test: data.test, testCase: data.testCase };
        events.push({ action: 'test-start', ...activeTest });
        response.end(JSON.stringify({ baggage: `test-operator-id=${operator}` }));
      } else if (path.endsWith('/test/stop')) {
        assert.ok(activeTest);
        assert.equal(data.test, activeTest.test);
        assert.equal(data.testCase, activeTest.testCase);
        events.push({ action: 'test-stop', ...activeTest, result: String(data.result) });
        activeTest = undefined;
        response.end('{}');
      } else if (path.endsWith('/session/stop')) {
        assert.equal(activeTest, undefined);
        events.push({ action: 'session-stop' });
        response.end('{}');
      } else {
        events.push({ action: 'unexpected-ctp-request' });
        response.writeHead(500).end('{}');
      }
      return;
    }
    if (!path.startsWith('/parabank/')) {
      response.writeHead(204).end();
      return;
    }
    appRequests += 1;
    assert.equal(request.headers.authorization, undefined, 'CTP credentials must not reach the application.');
    if (coverage) {
      assert.ok(activeTest, 'Application requests must occur inside an active CTP test.');
      assert.equal(request.headers.baggage, `test-operator-id=${operator}`);
    } else {
      assert.equal(request.headers.baggage, undefined);
    }
    response.setHeader('Content-Type', 'text/html');
    if (path === '/parabank/login.htm' && request.method === 'POST') {
      const form = new URLSearchParams(await readBody(request));
      assert.equal(form.get('username'), 'fixture-app-user');
      assert.equal(form.get('password'), 'fixture-app-password');
      response.writeHead(302, { Location: '/parabank/overview.htm', 'Set-Cookie': 'fixture_session=ok; Path=/parabank/; HttpOnly' }).end();
    } else if (path === '/parabank/overview.htm') {
      assert.ok(request.headers.cookie?.includes('fixture_session=ok'));
      response.end(accountsPage);
    } else if (path === '/parabank/logout.htm') {
      response.writeHead(302, { Location: signedOutURL, 'Set-Cookie': 'fixture_session=; Path=/parabank/; Max-Age=0' }).end();
    } else {
      response.end(loginPage);
    }
  }

  const server = createServer((request, response) => {
    void handleRequest(request, response).catch(error => {
      failures.push(error instanceof Error ? error.message : 'Fixture request failed.');
      if (!response.headersSent) response.writeHead(500);
      response.end('Fixture request failed.');
    });
  });
  const external = createServer((request, response) => {
    try {
      externalRequests += 1;
      assert.equal(request.headers.authorization, undefined);
      assert.doesNotMatch(String(request.headers.baggage ?? ''), /test-operator-id/i);
      response.setHeader('Content-Type', 'text/html');
      response.end(loginPage);
    } catch (error) {
      failures.push(error instanceof Error ? error.message : 'External fixture request failed.');
      response.writeHead(500).end('External fixture request failed.');
    }
  });
  try {
    await new Promise<void>((resolve, reject) => {
      external.once('error', reject);
      external.listen(0, '127.0.0.1', resolve);
    });
    const externalAddress = external.address();
    assert.ok(externalAddress && typeof externalAddress === 'object');
    signedOutURL = `http://127.0.0.1:${externalAddress.port}/signed-out`;
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const origin = `http://127.0.0.1:${address.port}`;
    const environment: NodeJS.ProcessEnv = {
      ...process.env,
      DOTENV_CONFIG_PATH: join(directory, 'empty.env'),
      COVERAGE_ENABLED: 'false',
      BASE_URL: `${origin}/parabank/index.htm`,
      PARABANK_USERNAME: 'fixture-app-user',
      PARABANK_PASSWORD: 'fixture-app-password',
      CTP_URL: `${origin}/em/`,
      CTP_ENV_ID: '7',
      CTP_USERNAME: 'fixture-ctp-user',
      CTP_PASSWORD: 'fixture-ctp-password',
      CTP_USER_ID: '',
      PARASOFT_COVERAGE_SETTINGS: join(directory, 'coverage-integration.properties'),
      PARASOFT_COVERAGE_PUBLISH: undefined,
      PARASOFT_COVERAGE_ALLOW_INSECURE_HTTP: 'true',
      PARASOFT_COVERAGE_IGNORE_HTTPS_ERRORS: 'false',
      NODE_TLS_REJECT_UNAUTHORIZED: undefined,
      PWDEBUG: '',
    };
    const template = await readFile(new URL('../coverage-integration.properties.example', import.meta.url), 'utf8');
    const settings = parseSettings(template, environment);
    assert.equal(settings.ctpUrl, `${origin}/em/`);
    assert.equal(settings.environmentId, 7);
    assert.equal(settings.publishEnabled, false);
    assert.equal(settings.parallel, false);
    await writeFile(environment.DOTENV_CONFIG_PATH!, '');
    await writeFile(environment.PARASOFT_COVERAGE_SETTINGS!, template);
    const result = await new Promise<{ code: number | null; output: string }>((resolve, reject) => {
      const args = ['scripts/run-tests.ts', ...(coverage ? ['--coverage'] : []), '--base-url', `${origin}/parabank/index.htm`, '--reporter=line', '--output', join(directory, 'artifacts')];
      const child = spawn(process.execPath, args, { cwd: projectRoot, env: environment, stdio: ['ignore', 'pipe', 'pipe'] });
      let output = '';
      const timer = setTimeout(() => child.kill(), 90_000);
      child.stdout.on('data', chunk => { output += String(chunk); });
      child.stderr.on('data', chunk => { output += String(chunk); });
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('close', code => { clearTimeout(timer); resolve({ code, output }); });
    });
    assert.deepEqual(failures, [], result.output);
    assert.equal(result.code, 0, result.output);
    assert.ok(appRequests > 0);
    assert.ok(externalRequests > 0, 'The cross-origin redirect must actually be exercised.');
    if (coverage) {
      assert.deepEqual(events.map(event => event.action), ['session-start', 'test-start', 'test-stop', 'test-start', 'test-stop', 'session-stop']);
      assert.equal(events.filter(event => event.result === 'PASS').length, 2);
    } else {
      assert.deepEqual(events, []);
    }
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
    external.closeAllConnections();
    await new Promise<void>(resolve => external.close(() => resolve()));
    await rm(directory, { recursive: true, force: true });
  }
}

test('UI-only project mode runs without any CTP requests', { timeout: 120_000 }, async () => {
  await runWiring(false);
});

test('coverage mode records both project tests with baggage and no publication', { timeout: 120_000 }, async () => {
  await runWiring(true);
});