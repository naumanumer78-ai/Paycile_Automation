import { Page, Locator, FrameLocator, Response, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { HighYieldSavingsLocators as L } from '../../../locators/superadmin/high-yield-savings/HighYieldSavingsLocators';
import config from '../../../config';

// /high-yield-savings. Never interact with the iframe: it is a live bank account.
export class HighYieldSavingsPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // The SDK is loaded once per page load (window.Finopti and the loader are kept for the whole
  // session), so tests that change how the SDK or token loads start from a hard reload.
  async reloadPortal() {
    await this.page.goto(new URL('/dashboard', config.superadminPortalUrl).toString(), { waitUntil: 'domcontentloaded', timeout: this.timeout_large });
    await this.page.locator('aside').getByRole('link', { name: L.sidebarLinkText, exact: true }).waitFor({ timeout: this.timeout_large });
  }

  // Opens the page from the sidebar (leaving it first if already there) and returns the
  // embed-token response.
  async open(): Promise<Response> {
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const token = this.waitForToken();
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    return await token;
  }

  waitForToken(): Promise<Response> {
    return this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.embedTokenApi), { timeout: this.timeout_large });
  }

  // Answers POST embed-token with the given status and body (raw string or JSON).
  async mockToken(status: number, body: unknown, contentType = 'application/json') {
    await this.page.route(`**${L.embedTokenApi}`, route => route.fulfill({
      status, contentType, body: typeof body === 'string' ? body : JSON.stringify(body),
    }));
  }

  async blockSdk() {
    await this.page.route(L.sdkUrl, route => route.abort());
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts();
    return items.map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  spinner(): Locator {
    return this.page.locator(L.spinner);
  }

  // The spinner component keeps its element; it is visible only while loading.
  async waitForSpinnerGone() {
    await expect(this.spinner().locator('*').filter({ hasText: 'Loading High Yield Account' }).first()).toBeHidden({ timeout: 60000 });
  }

  iframe(): Locator {
    return this.page.locator(L.iframe);
  }

  frame(): FrameLocator {
    return this.page.frameLocator(L.iframe);
  }

  embedContainer(): Locator {
    return this.page.locator(L.embedContainer);
  }

  errorAlert(): Locator {
    return this.page.locator(`${L.root} ${L.errorAlert}`);
  }
}
