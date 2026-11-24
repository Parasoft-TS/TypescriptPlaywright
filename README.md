# TypeScript and Playwright Example for Parasoft ParaBank

This example demonstrates TypeScript [Playwright Test](https://playwright.dev/)
integration with the [Parasoft ParaBank application](https://github.com/parasoft/parabank).
Run browser tests on their own, or capture Java application coverage through
Parasoft Continuous Testing Platform (CTP) and optionally publish it to Parasoft DTP.

The measured code is ParaBank's Java code, not the TypeScript test source.
This is a starter project, not a comprehensive banking application test suite.

The tests run in Chromium and produce HTML and JUnit XML reports. ParaBank must
already be running and reachable over HTTP or HTTPS. This project does not
include, build, deploy, or manage ParaBank or its Docker containers.

## Example Tests

| Test | Demonstration |
| --- | --- |
| Smoke (`@smoke`) | Opens the configured URL and checks the HTTP response, ParaBank page title, and customer login controls. |
| Login (`@login`) | Signs in, verifies Accounts Overview and the logout link, then logs out and checks the login form returns. |

The tests do not create accounts or change banking data. Each test runs in an
isolated browser context. These tests depend on ParaBank's UI and are not generic
tests for any website; changing the URL does not change the application's expected behavior.

## Prerequisites

- Windows, macOS, or a Playwright-supported Linux environment.
- A supported [Node.js LTS](https://nodejs.org/) release, version 22.18.0 or newer, with npm.
- A running ParaBank instance reachable from the machine executing the tests.
- An existing ParaBank user account for the login test.
- Network access to install npm dependencies and Playwright's Chromium browser.

For Java coverage, ParaBank must run with a compatible Java Application Coverage
Agent, online in the intended CTP environment. You need that environment's ID
and a CTP account allowed to control coverage sessions. For DTP publication,
your administrator must configure the intended reporting destination and
matching application build/source information.

Verify Node.js and npm in the terminal you will use:

```sh
node --version
npm --version
```

After installing Node.js, reopen your terminal or editor so PATH changes take
effect. If using a version manager such as fnm, initialize it and select a Node.js
version in that terminal. On Windows, use `npm.cmd` instead of `npm` if PowerShell
blocks npm.ps1; all npm examples below support that substitution.

## Install

Open a terminal in the project root, the folder containing [package.json](package.json).
Install the locked dependencies and browser:

```sh
npm ci
npm run browsers:install
```

Keep [package-lock.json](package-lock.json) in source control for reproducible
installs. On Linux, Chromium may also need operating-system packages:

```sh
npx playwright install --with-deps chromium
```

Installing system dependencies may require administrator permissions. Provision
them through your environment's normal setup process if the runner is restricted.

The stable coverage library is included under `vendor/` as
`coverage-integration-typescript-0.1.6.tgz`. Commit that artifact with the manifest
and lockfile. No sibling source project or library build is required.

## Configure Credentials

Create `.env` from [.env.example](.env.example) without overwriting an existing
local configuration:

```powershell
# Windows PowerShell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

```sh
# macOS / Linux
test -f .env || cp .env.example .env
```

Edit `.env` with the account for your test instance:

```dotenv
BASE_URL=http://localhost:8080/parabank/index.htm
IGNORE_HTTPS_ERRORS=false
PARABANK_USERNAME=your-test-user
PARABANK_PASSWORD=your-test-password
COVERAGE_ENABLED=false
```

For a demo instance configured with the `john` / `demo` account, use those values
for `PARABANK_USERNAME` and `PARABANK_PASSWORD`. They are not guaranteed to exist
in every deployment; use an account present in your instance. The smoke test does
not require credentials, but the login test fails if either credential is missing.

The `.env` file is ignored by Git. Do not commit credentials or pass passwords as
command-line arguments. CI/CD should inject these variables through its credential
or secret-management mechanism instead of relying on a local `.env` file.

## Configure CTP Coverage

Coverage is off by default. The dependency, global setup, and shared fixtures
are already wired; no manual session API calls are needed. Coverage runs use
one worker and no retries.

### Create the Local Properties File

Copy [coverage-integration.properties.example](coverage-integration.properties.example)
without replacing an existing configuration:

```powershell
if (-not (Test-Path coverage-integration.properties)) { Copy-Item coverage-integration.properties.example coverage-integration.properties }
```

On macOS/Linux:

```sh
test -f coverage-integration.properties || cp coverage-integration.properties.example coverage-integration.properties
```

### Supply Your CTP Connection

Add these variables to your local `.env`, replacing the example values:

```dotenv
CTP_URL=https://ctp.example.test/em/
CTP_ENV_ID=1
CTP_USERNAME=your-ctp-user
CTP_PASSWORD=your-ctp-password
CTP_USER_ID=
```

`CTP_URL` is CTP's application base URL, not its `/welcome` page or ParaBank's
address. `CTP_ENV_ID` identifies the environment containing the ParaBank agent.
Application login credentials and CTP credentials are separate.

Leave `CTP_USER_ID` blank for a unique generated operator per run, or supply an
ID not shared with another concurrent session. The template assumes a multi-user
agent with serial tests. For a single-user agent, remove the `ctp.userId`
property from your local properties file and keep serial execution.

For bearer authentication, follow the alternative in the properties template:
remove the Basic authentication properties, enable the token property, and
provide `CTP_TOKEN`. Do not commit either credential type.

### Check Configuration and Collect

First validate configuration without contacting CTP or ParaBank:

```sh
npm run coverage:check
```

This prints a credential-free summary but does not authenticate or prove the
agent is online. The template sets `parasoft.coverage.integration.dtp.publish=false`;
your existing local file may differ, so review it before starting a real session.

Run the login flow with coverage, or run both tests:

```sh
npm run test:coverage:login
npm run test:coverage
```

These commands explicitly enable coverage even with `COVERAGE_ENABLED=false`.
They start and stop real CTP sessions/tests. Disabling publication does not make
collection read-only. To run without CTP, leave coverage disabled and use
`npm test` or `npm run test:login`.

### Publish to DTP

After confirming the intended DTP destination and application build mapping,
change this line in your local properties file and rerun a coverage command:

```properties
parasoft.coverage.integration.dtp.publish=true
```

Session cleanup and publication through CTP are automatic. In DTP, verify the
session tag, build, test identities, and covered Java classes/lines. A passing
Playwright test alone does not prove that Java coverage was captured.

This example uses Chromium and the default `page` fixture for automatic
multi-user correlation, including login redirects. Custom pages and popups
require their own correlation validation.

### Validate Wiring Without Live Services

```sh
npm run verify
```

This type-checks the project and runs both modes against temporary loopback
ParaBank/CTP fixtures using the actual example test files and installed package.
It verifies login/logout, cookies, redirect correlation, operator IDs, credential
separation, serial test start/stop events, and no publication request. It uses
synthetic credentials and an empty temporary dotenv file, not your live settings,
and does not replace the normal HTML/JUnit reports. It is not a substitute for
verifying per-test Java coverage in the real CTP environment.

## Select the URL

Without an override, the starting page is `http://localhost:8080`. Tests open the
configured URL directly; no ParaBank context path is appended automatically.
If ParaBank runs below a context path, provide its complete starting page URL.

Override the target for a local container or another environment:

```sh
npm test -- --base-url http://localhost:8080/parabank/index.htm
npm test -- --base-url https://parabank.example.test/parabank/index.htm
```

These are example URLs; replace the host, port, and path with your deployment's
actual address. The `--base-url=https://host/path` form is also supported.
The `--` separator forwards arguments through npm to the test launcher.

URL settings are applied in this order, highest priority first:

1. The `--base-url` command-line flag.
2. The `BASE_URL` environment variable supplied by the terminal or CI system.
3. `BASE_URL` in the local `.env` file.
4. The built-in default, `http://localhost:8080`.

The flag changes only that invocation; it does not edit configuration files.
`localhost` means the machine or container running the tests, not necessarily
the machine hosting ParaBank.

## Run Tests

| Command | Purpose |
| --- | --- |
| `npm test` | Run all tests headlessly in Chromium. |
| `npm run test:smoke` | Run only the page-load smoke test. |
| `npm run test:login` | Run only the login/accounts/logout test. |
| `npm run coverage:check` | Validate coverage configuration without network calls or printing credentials. |
| `npm run test:coverage:login` | Run the login flow with CTP collection explicitly enabled. |
| `npm run test:coverage` | Run both example tests with CTP collection explicitly enabled. |
| `npm run verify` | Type-check and validate both wiring modes against loopback fixtures. |
| `npm run test:wiring` | Run only the no-live-services wiring acceptance checks. |
| `npm run test:headed` | Run with a visible browser. |
| `npm run test:ui` | Open Playwright's interactive test runner. |
| `npm run test:debug` | Debug with Playwright Inspector. |
| `npm run test:list` | List tests without opening a browser or overwriting HTML/JUnit reports. |
| `npm run report` | Serve and open the latest HTML report. |

The test commands accept the URL flag and standard Playwright options:

```sh
npm run test:login -- --base-url http://localhost:8080/parabank/index.htm
npm test -- --base-url http://localhost:8080 --headed --workers=1
```

## View Results

After a test run:

```sh
npm run report
```

| Output | Contents |
| --- | --- |
| `playwright-report/index.html` | Interactive HTML summary, test steps, timings, failures, and attachments. |
| `test-results/junit.xml` | JUnit XML results for CI/CD reporting. |
| `test-results/artifacts/` | Screenshots, videos, and traces retained for failed tests. |

The report server stays running until you press Ctrl+C. Subsequent test runs
replace the previous reports, so archive outputs when history is needed. A failed
test returns a nonzero exit code even when a report is generated.

Artifacts can contain account details, page content, session data, or credentials.
Store them privately and apply appropriate access and retention controls.

## CI/CD

Check out the project including `vendor/`, provision Node.js and Chromium's system dependencies, and
start or otherwise make ParaBank available before running tests. Supply
`PARABANK_USERNAME` and `PARABANK_PASSWORD` through CI credentials, and set `CI=true`
if the CI platform does not already do so. The configuration uses one worker and
one retry for UI-only CI runs; coverage runs use one worker and no retries.
Focused tests (`test.only`) are rejected in CI.

```sh
npm ci
npm run browsers:install
npm run verify
npm test -- --base-url https://parabank.example.test/parabank/index.htm
```

Replace the example URL with the address reachable from the CI agent. On Linux,
use the browser/system-dependency installation described above where necessary.
On Windows agents, `npm.cmd` can be used for the same commands.

Always publish `playwright-report/` and `test-results/` as private build artifacts,
including on test failure. Configure the CI platform to ingest
`test-results/junit.xml` as JUnit test results. Preserve the test command's exit
code so failures are reflected in the build status.

## HTTPS Certificates

Use certificates trusted by the test environment for HTTPS targets. The current
configuration includes a hostname-scoped development exception controlled by
`IGNORE_HTTPS_ERRORS`; it is not a general certificate-trust switch. Leave it
`false` for normal use and review [playwright.config.ts](playwright.config.ts)
before relying on a browser certificate exception.

CTP uses a separate Node.js HTTPS connection. Prefer trusted certificates or
set `NODE_EXTRA_CA_CERTS` to an approved CA PEM file before starting Node. For an
approved isolated self-signed sandbox only,
`PARASOFT_COVERAGE_IGNORE_HTTPS_ERRORS=true` disables verification for the CTP
client; it does not change browser trust. Restore verification afterward.

Do not use `NODE_TLS_REJECT_UNAUTHORIZED=0` to configure these tests. It disables
certificate verification for Node.js HTTPS traffic, including package downloads,
and is separate from Playwright's browser certificate handling. If your network
requires a private certificate authority, configure the appropriate trusted CA
certificates for Node.js and the browser environment.

## Add Tests

Add TypeScript files named `*.spec.ts` under `tests/` and import `test` and `expect`
from `./fixtures.ts`, not directly from `@playwright/test`. The shared fixture
keeps added tests compatible with coverage-enabled runs. Use the configured
`baseURL` rather than hard-coding environment-specific hosts. Prefer accessible
roles and labels, or stable application selectors, with Playwright's auto-retrying
assertions rather than fixed delays.

Keep tests independent. Future tests that create or modify data should use
dedicated accounts, independent test data, and cleanup appropriate for parallel
execution. Extend this example's assertions to match the ParaBank behavior you
need to validate.

## GitHub Checklist

Commit source, templates, the lockfile, and the vendored stable package. The
existing ignore rules exclude local `.env` files, local coverage properties,
`node_modules/`, and generated reports. Do not force-add them. Review staged
changes for credentials and private deployment details before publishing.

`npm run verify` provides local validation without live services. `npm run build`
and `npm run typecheck` only validate TypeScript; no application is built or
deployed. This repository does not include a GitHub Actions workflow.
