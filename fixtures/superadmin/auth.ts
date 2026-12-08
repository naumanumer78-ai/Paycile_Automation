import { test as base, Page, BrowserContext } from '@playwright/test';
import { SuperAdminLoginPage } from '../../Pages/superadmin/LoginPage';
import config from '../../config';
import fs from 'fs';

type WorkerState = { ctx: BrowserContext; page: Page };
export type SuperAdminAccountName = keyof typeof config.superadminAccounts;

// The default account keeps the original file name so existing sessions stay valid.
export function authFileFor(account: SuperAdminAccountName): string {
  return account === 'superadmin' ? '.auth/superadmin.json' : `.auth/superadmin-${account}.json`;
}

// Pick the account per spec with test.use({ account: 'financeViewer' }). Each account has its
// own saved session; a valid one is reused without a password, and a login only happens when
// it has expired. The fresh session is saved straight away for later workers and runs.
export const test = base.extend<{ sharedPage: Page }, { account: SuperAdminAccountName; _auth: WorkerState }>({
  account: ['superadmin', { scope: 'worker', option: true }],

  _auth: [async ({ browser, account }, use) => {
    const authFile = authFileFor(account);
    const ctx = await browser.newContext(fs.existsSync(authFile) ? { storageState: authFile } : {});
    const page = await ctx.newPage();
    const loginPage = new SuperAdminLoginPage(page, config.superadminAccounts[account]);

    await loginPage.loginIfNotAlreadyAuthenticated();
    await loginPage.verifyLoginSuccess();
    await ctx.storageState({ path: authFile });

    await use({ ctx, page });
    await ctx.close();
  }, { scope: 'worker' }],

  sharedPage: async ({ _auth }, use) => {
    await use(_auth.page);
  },
});

export { expect } from '@playwright/test';
