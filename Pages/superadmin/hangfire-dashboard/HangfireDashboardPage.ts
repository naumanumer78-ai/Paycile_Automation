import { Page, Locator, FrameLocator } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { HangfireDashboardLocators as L } from '../../../locators/superadmin/hangfire-dashboard/HangfireDashboardLocators';

// Hangfire Dashboard: read-only. The embedded Hangfire UI can trigger or delete the platform's
// real recurring jobs, so this page object only offers navigation and reading - never add a
// helper that clicks Hangfire's "Trigger now" / "Delete".
// Don't route /api/** broadly here: Hangfire's own stats polling is a POST and the iframe stalls.
export class HangfireDashboardPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  async open() {
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
  }

  async getBreadcrumbItems(): Promise<string[]> {
    return (await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts()).map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  iframe(): Locator {
    return this.page.locator(L.iframe);
  }

  frame(): FrameLocator {
    return this.page.frameLocator(L.iframe);
  }

  // Hangfire's top navigation link, e.g. "Recurring Jobs" (its text includes a count badge).
  navLink(name: string): Locator {
    return this.frame().locator('.navbar a').filter({ hasText: new RegExp(`^\\s*${name}\\b`) });
  }

  async waitForFrameLoaded() {
    await this.navLink('Recurring Jobs').waitFor({ timeout: this.timeout_large });
  }

  async openFramePage(name: string) {
    await this.navLink(name).click();
    await this.frame().locator('h1.page-header').filter({ hasText: name }).waitFor({ timeout: this.timeout_large });
  }

  async getRecurringHeaders(): Promise<string[]> {
    return (await this.frame().locator(`${L.frame.table} thead th`).allInnerTexts()).map(t => t.trim()).filter(Boolean);
  }

  // Recurring Jobs rows as { id, cron, timeZone }: the job id is the row checkbox's value.
  async getRecurringJobs(): Promise<{ id: string; cron: string; timeZone: string }[]> {
    return this.frame().locator(`${L.frame.table} ${L.frame.jobRow}`).evaluateAll(trs => trs.map(tr => ({
      id: (tr.querySelector('input[type="checkbox"]') as HTMLInputElement | null)?.value || '',
      cron: (tr.querySelector('code.cron-badge')?.textContent || '').trim(),
      timeZone: (tr.querySelector('span[title*="UTC"], td:nth-child(4) span')?.textContent || '').trim(),
    })));
  }

  // Answers the access grant with an error, or holds it until the returned function is called.
  async mockAccessDenied(status = 403) {
    await this.page.route(url => url.pathname === L.api.access, route =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ success: false, statusCode: status, data: null, error: 'Access denied' }) }));
  }

  async holdAccess(): Promise<() => void> {
    let release: () => void = () => {};
    const gate = new Promise<void>(r => (release = r));
    await this.page.route(url => url.pathname === L.api.access, async route => { await gate; await route.fallback(); });
    return release;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }
}
