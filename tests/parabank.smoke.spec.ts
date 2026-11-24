import { expect, test } from './fixtures.ts';

test('ParaBank home page displays the customer login form @smoke', async ({ page, baseURL }) => {
  if (!baseURL) {
    throw new Error('Set baseURL in playwright.config.ts or BASE_URL in .env.');
  }

  await test.step('Open the sandbox home page', async () => {
    const response = await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
    expect(response, 'The home page should return an HTTP response').not.toBeNull();
    expect(response!.ok(), 'The home page should return a successful HTTP status').toBeTruthy();
    await expect(page).toHaveTitle(/ParaBank/i);
  });

  await test.step('Verify the customer login controls', async () => {
    const loginPanel = page.locator('#loginPanel');
    await expect(page.getByRole('heading', { name: 'Customer Login', exact: true })).toBeVisible();
    await expect(loginPanel.locator('input[name="username"]')).toBeVisible();
    await expect(loginPanel.locator('input[name="username"]')).toBeEditable();
    await expect(loginPanel.locator('input[name="password"]')).toHaveAttribute('type', 'password');
    await expect(loginPanel.locator('input[name="password"]')).toBeVisible();
    await expect(loginPanel.locator('input[name="password"]')).toBeEditable();
    await expect(loginPanel.getByRole('button', { name: 'Log In', exact: true })).toBeEnabled();
  });
});