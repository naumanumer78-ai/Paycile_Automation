import { test as base, Page, BrowserContext } from '@playwright/test';
import { SuperAdminLoginPage } from '../../Pages/superadmin/LoginPage';
import { LoginPage } from '../../Pages/client/LoginPage';
import { authFileFor } from '../superadmin/auth';
import fs from 'fs';

// Cross-portal tests drive the admin (superadmin) portal and the customer portal side by side.
// Each portal gets its own browser context, signed in once per worker and reusing the same saved
// sessions as the single-portal fixtures (.auth/superadmin.json and .auth/client.json).
type Portal = { ctx: BrowserContext; page: Page };

const CLIENT_AUTH_FILE = '.auth/client.json';

async function newContext(browser: import('@playwright/test').Browser, authFile: string) {
  return browser.newContext(fs.existsSync(authFile) ? { storageState: authFile } : {});
}

export const test = base.extend<{}, { _admin: Portal; _client: Portal; adminPage: Page; clientPage: Page }>({
  _admin: [async ({ browser }, use) => {
    const authFile = authFileFor('superadmin');
    const ctx = await newContext(browser, authFile);
    const page = await ctx.newPage();
    const login = new SuperAdminLoginPage(page);
    await login.loginIfNotAlreadyAuthenticated();
    await login.verifyLoginSuccess();
    await ctx.storageState({ path: authFile });
    await use({ ctx, page });
    await ctx.close();
  }, { scope: 'worker' }],

  _client: [async ({ browser }, use) => {
    const ctx = await newContext(browser, CLIENT_AUTH_FILE);
    const page = await ctx.newPage();
    const login = new LoginPage(page);
    await login.loginIfNotAlreadyAuthenticated();
    await login.verifyLoginSuccess();
    await ctx.storageState({ path: CLIENT_AUTH_FILE });
    await use({ ctx, page });
    await ctx.close();
  }, { scope: 'worker' }],

  // Worker-scoped so afterAll hooks (clean-up) can use them too.
  adminPage: [async ({ _admin }, use) => { await use(_admin.page); }, { scope: 'worker' }],
  clientPage: [async ({ _client }, use) => { await use(_client.page); }, { scope: 'worker' }],
});

export { expect } from '@playwright/test';
