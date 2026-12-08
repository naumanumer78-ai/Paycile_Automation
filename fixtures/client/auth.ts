import { test as base, Page, BrowserContext } from '@playwright/test';
import { LoginPage } from '../../Pages/client/LoginPage';
import fs from 'fs';

type WorkerState = { ctx: BrowserContext; page: Page };

const AUTH_FILE = '.auth/client.json';

export const test = base.extend<{ sharedPage: Page }, { _auth: WorkerState }>({
  _auth: [async ({ browser }, use) => {
    const storageStateExists = fs.existsSync(AUTH_FILE);
    const ctx = await browser.newContext(
      storageStateExists ? { storageState: AUTH_FILE } : {}
    );
    const page = await ctx.newPage();
    const loginPage = new LoginPage(page);

    await loginPage.loginIfNotAlreadyAuthenticated();
    await loginPage.verifyLoginSuccess();
    await ctx.storageState({ path: AUTH_FILE });

    await use({ ctx, page });
    await ctx.close();
  }, { scope: 'worker' }],

  sharedPage: async ({ _auth }, use) => {
    await use(_auth.page);
  },
});

export { expect } from '@playwright/test';
