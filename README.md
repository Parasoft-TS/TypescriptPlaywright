# TypeScript and Playwright Example for Parasoft ParaBank

This example runs TypeScript Playwright tests against Parasoft ParaBank and captures its Java application coverage through Parasoft CTP.

## Install

Use Node.js 22.18.0 or newer. Keep the supplied `coverage-integration-typescript.tgz` anywhere accessible; no `vendor/` directory or extraction is required. From the project root, install it using an absolute or relative path. Replace the example path below with your actual tarball location:

```sh
npm install --save-dev "/path/to/coverage-integration-typescript.tgz"
npm run browsers:install
npm ls coverage-integration-typescript
```

On Windows, use `npm.cmd` if PowerShell blocks `npm`.

In this workspace, the dependency uses `../coverage-integration-typescript/releases/coverage-integration-typescript.tgz`. You can install from another location with the same command above. npm installs the library and TypeScript declarations into `node_modules` and records the tarball's source path in the manifest and lockfile; it does not copy the tarball into your project.

Verify the supplied tarball's SHA-256 against its `SHA256SUMS.txt`. The checksum identifies the exact build; `npm ls` shows the installed npm version. To update the library, rerun the install command with the new tarball and commit the updated manifest and lockfile.

For clean installs, use `npm ci` with the tarball available at the recorded path. Other workstations and CI runners must provide that path or install from their own location to update the dependency first.

## Configure ParaBank and CTP

ParaBank must already be running with its Java Application Coverage Agent online in your CTP environment.

Copy [coverage-integration.properties.example](coverage-integration.properties.example) to `coverage-integration.properties`. The `.env` file is optional: copy [.env.example](.env.example) to `.env` if you want to configure values there. Keep your existing files if already configured.

Place the properties file and optional `.env` in the project root, alongside [package.json](package.json), and run the npm commands from that folder. When present, `.env` loads automatically; you do not need to export its values manually. Existing terminal or CI environment variables take precedence over values in `.env`.

If using `.env`, enter your ParaBank URL, an existing ParaBank account, and your CTP details:

```dotenv
BASE_URL=http://localhost:8080/parabank/index.htm
PARABANK_USERNAME=your-parabank-user
PARABANK_PASSWORD=your-parabank-password

CTP_URL=https://ctp.example.test/em/
CTP_ENV_ID=your-environment-id
CTP_USERNAME=your-ctp-user
CTP_PASSWORD=your-ctp-password
CTP_USER_ID=
COVERAGE_ENABLED=true
```

- `CTP_URL`: CTP's base URL ending in `/em/`.
- `CTP_ENV_ID`: the CTP environment ID containing your ParaBank coverage agent.
- `CTP_USERNAME` / `CTP_PASSWORD`: your CTP credentials, separate from ParaBank's.
- `CTP_USER_ID`: leave blank to generate a unique operator per run. For single-user agents, remove `parasoft.coverage.integration.ctp.userId` from your properties file.

Alternatively, enter CTP values directly in `coverage-integration.properties`, replacing the `${env_var:...}` placeholders with your actual values. Without `.env`, supply `BASE_URL`, `PARABANK_USERNAME`, and `PARABANK_PASSWORD` through terminal or CI environment variables; these application settings do not belong in the coverage properties file.

To publish collected coverage to DTP, configure the DTP destination in CTP and set this in your local `coverage-integration.properties`:

```properties
parasoft.coverage.integration.dtp.publish=true
```

The template uses `false` to collect without publishing. Keep local credentials out of Git and use trusted HTTPS certificates; do not disable Node.js TLS globally.

## Run Tests

Check configuration locally, then run the login test with coverage:

```sh
npm run coverage:check
npm run test:coverage:login
```

Or run both example tests with coverage:

```sh
npm run test:coverage
```

The coverage commands enable collection even with `COVERAGE_ENABLED=false` and manage the CTP session automatically. `coverage:check` only validates settings; it does not test the connection.

For normal `npx playwright test` or VS Code Playwright runs to use the integration, set `COVERAGE_ENABLED=true` in `.env`. The setup and shared fixtures are already wired.

## Debug logs
For debug logs, add this to `.env` or set it in the terminal running the tests:

```dotenv
PARASOFT_COVERAGE_LOG_LEVEL=debug
```

To run without coverage, keep `COVERAGE_ENABLED=false` and use:

```sh
npm test
```
