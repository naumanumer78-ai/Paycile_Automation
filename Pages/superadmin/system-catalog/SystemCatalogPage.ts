import { Page, Locator, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { SystemCatalogLocators as L } from '../../../locators/superadmin/system-catalog/SystemCatalogLocators';

export type ServiceDefinition = {
  serviceDefinitionId: number; organizationId: number | null; isSystemDefined: boolean; code: string; name: string;
  description: string | null; defaultBillingType: string; defaultUnitOfMeasure: string | null; isActive: boolean;
};
export type RecordedWrite = { method: string; path: string; body: any };
// A mocked API reply: data, or an error status with an optional `error` message.
export type MockReply = { data: unknown } | { status: number; error?: string };

// System Catalog: the platform-wide service definitions every organization copies from.
// Create / edit / activate / deactivate / delete change what every org sees, so tests that can
// reach them call interceptWrites() first.
export class SystemCatalogPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already on the page is a no-op, so leave via Dashboard first.
  // Set any mocks before calling this.

  async open() {
    await this.closeModals();
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    await this.page.locator(L.root).waitFor({ timeout: this.timeout_large });
    await this.waitForLoaded();
  }

  async waitForLoaded() {
    await this.waitForTime(300);
    await expect(this.page.locator(L.spinner)).toHaveCount(0, { timeout: this.timeout_large });
  }

  // The modals use backdrop "static", so close them with their own X / Cancel.
  async closeModals() {
    if (await this.page.locator(L.openMenu).count()) await this.page.keyboard.press('Escape');
    for (let i = 0; i < 3 && await this.page.locator(L.modal).count(); i++) {
      const m = this.page.locator(L.modal).last();
      const close = m.locator('.btn-close').or(m.getByRole('button', { name: 'Cancel', exact: true })).first();
      if (await close.isVisible().catch(() => false)) await close.click({ timeout: 5000 }).catch(() => {});
      else await this.page.keyboard.press('Escape');
      await this.waitForTime(500);
    }
  }

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts();
    return items.map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  pageTitle(): Locator {
    return this.page.locator(L.pageTitle);
  }

  // ── Mocks ────────────────────────────────────────────────────────────────

  // Answers the list GET; returns a function giving how many times it was called.
  async mockList(reply: MockReply | ((call: number) => MockReply)): Promise<() => number> {
    let calls = 0;
    await this.page.route(url => url.pathname === L.api.list, async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      calls++;
      await fulfill(route, typeof reply === 'function' ? reply(calls) : reply);
    });
    return () => calls;
  }

  // Counts live list GETs without changing them.
  async countListCalls(): Promise<() => number> {
    let calls = 0;
    this.page.on('request', r => { if (r.method() === 'GET' && new URL(r.url()).pathname === L.api.list) calls++; });
    return () => calls;
  }

  // Records every non-GET API call and answers it with `reply(write)` (default: success, no data).
  async interceptWrites(reply: (w: RecordedWrite) => MockReply = () => ({ data: null })): Promise<RecordedWrite[]> {
    const writes: RecordedWrite[] = [];
    await this.page.route('**/api/**', async route => {
      const req = route.request();
      if (req.method() === 'GET') return route.fallback();
      let body: any = null;
      try { body = req.postDataJSON(); } catch { body = req.postData(); }
      const w = { method: req.method(), path: new URL(req.url()).pathname, body };
      writes.push(w);
      await fulfill(route, reply(w));
    });
    return writes;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  // ── Table ────────────────────────────────────────────────────────────────

  async getHeaders(): Promise<string[]> {
    return (await this.page.locator(`${L.table} thead th`).allInnerTexts()).map(t => t.trim());
  }

  async getRows(): Promise<{ code: string; name: string; billing: string; unit: string; status: string }[]> {
    const rows = await this.page.locator(`${L.table} tbody tr`).evaluateAll(rs =>
      rs.map(r => Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.trim())));
    return rows.map(([code, name, billing, unit, status]) => ({ code, name, billing, unit, status }));
  }

  // Exact, case-sensitive match on the Code cell.
  row(code: string): Locator {
    return this.page.locator(`${L.table} tbody tr`).filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^${escape(code)}$`) }) });
  }

  async search(term: string) {
    await this.page.locator(L.search).fill(term);
    await this.waitForTime(300);
  }

  // Opens the row's "More actions" menu and returns the menu.
  async openMenu(code: string): Promise<Locator> {
    await this.row(code).locator(L.moreActions).click();
    const menu = this.page.locator(L.openMenu);
    await menu.waitFor({ timeout: this.timeout_large });
    return menu;
  }

  async menuAction(code: string, action: string) {
    const menu = await this.openMenu(code);
    await menu.getByRole('menuitem', { name: action, exact: true }).or(menu.getByRole('button', { name: action, exact: true })).first().click();
  }

  // ── Modal ────────────────────────────────────────────────────────────────

  modal(): Locator {
    return this.page.locator(L.modal).last();
  }

  field(name: keyof typeof L.fields): Locator {
    return this.page.locator(L.fields[name]);
  }

  async openAdd() {
    await this.page.locator(L.root).getByRole('button', { name: L.addButton }).click();
    await this.modal().waitFor({ timeout: this.timeout_large });
  }

  submit(): Locator {
    return this.modal().locator('button[type="submit"]');
  }

  async selectedBillingType(): Promise<string> {
    return (await this.field('billingType').locator('option:checked').innerText()).trim();
  }

  async getFieldErrors(): Promise<string[]> {
    return (await this.page.locator(L.fieldError).filter({ visible: true }).allInnerTexts()).map(t => t.trim());
  }

  // Toasts auto-hide, so check that one was shown with this text rather than that it is still visible.
  async verifyToast(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).last()).toBeAttached({ timeout: this.timeout_large });
  }
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function fulfill(route: any, r: MockReply) {
  if ('data' in r) {
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: r.data, error: null }) });
  }
  const body = r.error === undefined ? {} : { success: false, statusCode: r.status, data: null, error: r.error };
  return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(body) });
}
