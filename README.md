# TypeScript and Playwright Example for Parasoft ParaBank

This example runs TypeScript Playwright tests against Parasoft ParaBank and captures its Java application coverage through Parasoft CTP.

## Install

Use Node.js 22.18.0 or newer. From the project folder, run:

```sh
npm ci
npm run browsers:install
```

On Windows, use `npm.cmd` if PowerShell blocks `npm`.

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
COVERAGE_ENABLED=false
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

To run without coverage, keep `COVERAGE_ENABLED=false` and use:

```sh
npm test
```
