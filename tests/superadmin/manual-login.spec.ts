// First-time / expired sign-in helper for a superadmin-portal account. Opens a headed browser,
// fills the account's email (choosing "Use another account" if CIAM lists other accounts) and
// waits for a person to type the password. Saves the session the fixture reuses afterwards.
//
//   $env:MANUAL_LOGIN='1'; $env:ACCOUNT='financeViewer'; npx playwright test tests/superadmin/manual-login.spec.ts --project=superadmin-login --headed
//
// ACCOUNT is a key of config.superadminAccounts (default 'superadmin'). Skipped in normal runs.
import { test } from '@playwright/test';
import { authFileFor, SuperAdminAccountName } from '../../fixtures/superadmin/auth';
import { SuperAdminLoginLocators as L } from '../../locators/superadmin/LoginLocators';
import config from '../../config';
import fs from 'fs';

test('manual superadmin-portal login', async ({ browser }) => {
  test.skip(process.env.MANUAL_LOGIN !== '1', 'Set MANUAL_LOGIN=1 to run the manual login helper');
  test.setTimeout(10 * 60 * 1000);

  const accountName = (process.env.ACCOUNT || 'superadmin') as SuperAdminAccountName;
  const account = config.superadminAccounts[accountName];
  if (!account) throw new Error(`Unknown ACCOUNT "${accountName}" - add it to config.superadminAccounts`);
  const authFile = authFileFor(accountName);

  const ctx = await browser.newContext(fs.existsSync(authFile) ? { storageState: authFile } : {});
  const page = await ctx.newPage();
  await page.goto(config.superadminPortalUrl, { waitUntil: 'domcontentloaded' });

  const msft = page.getByRole('button', { name: L.signInWithMicrosoftButton });
  await Promise.race([
    msft.waitFor({ state: 'visible', timeout: 60000 }),
    page.waitForURL(/ciamlogin\.com/, { timeout: 60000 }),
  ]).catch(() => {});
  if (await msft.isVisible()) await msft.click();
  await page.waitForTimeout(4000);

  // Another account remembered by CIAM: switch to this one.
  const pageText = await page.locator('body').innerText().catch(() => '');
  if (!pageText.toLowerCase().includes(account.email.toLowerCase())) {
    for (const label of [L.useAnotherAccount, L.signInWithAnotherAccount]) {
      const link = page.getByText(label, { exact: true }).first();
      if (await link.isVisible().catch(() => false)) { await link.click(); await page.waitForTimeout(3000); break; }
    }
  }
  const emailInput = page.getByPlaceholder(L.emailInputPlaceholder);
  if (await emailInput.isVisible().catch(() => false)) {
    await emailInput.fill(account.email);
    await page.getByRole('button', { name: L.nextButton }).click();
  } else {
    const tile = page.getByText(account.email, { exact: false }).first();
    if (await tile.isVisible().catch(() => false) && !(await page.getByPlaceholder(L.passwordInputPlaceholder).isVisible())) await tile.click();
  }

  console.log(`>>> WAITING: type the password for ${account.email} in the browser window and click Sign in.`);
  console.log('>>> If asked "Stay signed in?", click Yes - it keeps the session renewable without a password.');

  await page.waitForURL('**/dashboard**', { timeout: 9 * 60 * 1000 });
  await page.waitForTimeout(10000);
  if (!page.url().includes('/dashboard')) throw new Error('Dashboard did not stay - login not complete');
  await page.locator('aside').getByRole('link', { name: 'Dashboard', exact: true }).waitFor({ timeout: 30000 });

  await ctx.storageState({ path: authFile });
  console.log(`>>> SESSION SAVED to ${authFile}`);
  await ctx.close();
});
