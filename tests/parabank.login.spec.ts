import { expect, test } from './fixtures.ts';

// This starter test targets ParaBank. For another application, update the URL,
// form selectors, authenticated-page assertions, and logout checks below.
// The shared fixture enables Java application coverage only for an explicit
// coverage run. Configure the CTP settings before using npm run test:coverage.

// Rename the test and step labels to describe your application's login workflow.
test('Customer can log in, view accounts, and log out @login', async ({ page, baseURL }) => {
  // Use a dedicated test account. Keep credentials in .env or CI secrets, not here.
  // These variable names can stay, or be renamed consistently in this test,
  // .env.example, your local .env, and your CI configuration for another application.
  const username = process.env.PARABANK_USERNAME;
  const password = process.env.PARABANK_PASSWORD;
  if (!baseURL || !username || !password) {
    throw new Error('Configure BASE_URL, PARABANK_USERNAME, and PARABANK_PASSWORD in the environment or .env.');
  }

  await test.step('Log in to the sandbox', async () => {
    // Set BASE_URL or pass --base-url with the complete login-page URL.
    // Changing only the URL is not enough if your application's UI differs.
    await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
    // Replace ParaBank's form and input selectors with your application's controls.
    // Prefer page.getByLabel('Email') / page.getByLabel('Password') when available,
    // and getByRole('button', { name: 'Sign in', exact: true }) for its submit button.
    const loginPanel = page.locator('#loginPanel');
    await loginPanel.locator('input[name="username"]').fill(username);
    await loginPanel.locator('input[name="password"]').fill(password);
    await loginPanel.getByRole('button', { name: 'Log In', exact: true }).click();
  });

  await test.step('Verify the authenticated accounts page', async () => {
    // Replace these with authenticated-only UI, such as a Dashboard heading or
    // account menu. A successful click or HTTP response alone does not prove login.
    // Playwright's assertions wait for the redirect and rendered elements.
    await expect(page.getByRole('heading', { name: 'Accounts Overview', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Log Out', exact: true })).toBeVisible();
    await expect(page.locator('#loginPanel input[name="password"]')).toHaveCount(0);
  });

  await test.step('Log out and verify the login form returns', async () => {
    // Update the logout locator if your app uses a button or an account-menu item.
    // Assert the signed-out state your app actually shows; it may be a landing
    // page rather than a login form. Do not leave ParaBank-only checks unchanged.
    await page.getByRole('link', { name: 'Log Out', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Customer Login', exact: true })).toBeVisible();
    await expect(page.locator('#loginPanel input[name="username"]')).toBeEditable();
    await expect(page.locator('#loginPanel input[name="password"]')).toBeEditable();
  });
});