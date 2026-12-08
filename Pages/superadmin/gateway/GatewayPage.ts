import { Page, Locator, Response, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { GatewayLocators as L } from '../../../locators/superadmin/gateway/GatewayLocators';

export type RecordedWrite = { method: string; path: string; body: any };
// A mocked API reply: data, or an error status with an optional `error` message.
export type MockReply = { data: unknown } | { status: number; error?: string };

// The Gateway hub, plus helpers every Gateway sub-page object extends.
export class GatewayPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // Scoped to a.sidebar-link: on a sub-page the breadcrumb also has a "Gateway" link.

  async openHub() {
    await this.page.locator(L.sidebarLink, { hasText: L.sidebarLinkText }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    await this.card(L.cards[0].title).waitFor({ timeout: this.timeout_large });
  }

  card(title: string): Locator {
    return this.page.locator(L.cardSelector(title));
  }

  // Opens a sub-page from the hub card and returns the first GET to `api` (a path suffix or RegExp).
  async openSubPage(cardTitle: string, api?: string | RegExp): Promise<Response | null> {
    await this.closeModals();
    await this.openHub();
    const response = api ? this.waitForGet(api) : null;
    await this.card(cardTitle).click();
    const url = L.cards.find(c => c.title === cardTitle)!.url;
    await this.page.waitForURL(`**${url}**`, { timeout: this.timeout_large });
    const r = response ? await response : null;
    await this.waitForTime(500);
    return r;
  }

  // The forms open with backdrop "static", which can ignore Escape, so fall back to the modal's
  // own close / cancel button. A modal left open blocks every click on the page behind it.
  async closeModals() {
    for (let i = 0; i < 4 && await this.page.locator(L.modal).count(); i++) {
      const m = this.page.locator(L.modal).last();
      const close = m.locator('.btn-close').or(m.getByRole('button', { name: 'Cancel', exact: true })).first();
      if (await close.isVisible().catch(() => false)) await close.click({ timeout: 5000 }).catch(() => {});
      else await this.page.keyboard.press('Escape');
      await this.waitForTime(500);
    }
  }

  waitForGet(api: string | RegExp): Promise<Response> {
    return this.page.waitForResponse(r => r.request().method() === 'GET' && matches(new URL(r.url()).pathname, api), { timeout: this.timeout_large });
  }

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts();
    return items.map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  pageTitle(): Locator {
    return this.page.locator(L.pageTitle);
  }

  // ── Mocks ────────────────────────────────────────────────────────────────

  // Answers GETs whose path matches `api` (path suffix or RegExp) with `reply`.
  async mockGet(api: string | RegExp, reply: MockReply | ((url: URL) => MockReply)) {
    await this.page.route(url => matches(url.pathname, api), route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const r = typeof reply === 'function' ? reply(new URL(route.request().url())) : reply;
      return fulfill(route, r);
    });
  }

  // Records every non-GET API call and answers it with `reply(write)` (default: success, no data).
  // Gateway settings are system-wide, so every test that can reach a save calls this first.
  async interceptWrites(reply: (w: RecordedWrite) => MockReply = () => ({ data: null })): Promise<RecordedWrite[]> {
    const writes: RecordedWrite[] = [];
    await this.page.route('**/api/**', route => {
      const req = route.request();
      if (req.method() === 'GET') return route.fallback();
      let body: any = null;
      try { body = req.postDataJSON(); } catch { body = req.postData(); }
      const w = { method: req.method(), path: new URL(req.url()).pathname, body };
      writes.push(w);
      return fulfill(route, reply(w));
    });
    return writes;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  // ── Toasts, tables, modals ───────────────────────────────────────────────

  // Toasts auto-hide (they keep their element with only "fade"), so check that it was shown with
  // this text rather than that it is still visible.
  async verifyToast(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).last()).toBeAttached({ timeout: this.timeout_large });
  }

  modal(): Locator {
    return this.page.locator(L.modal).last();
  }

  async getHeaders(scope = '.page-wrapper'): Promise<string[]> {
    return (await this.page.locator(`${scope} table thead th`).allTextContents()).map(t => t.trim());
  }

  // Visible cell text of every body row (CSS text-transform applies, e.g. upper-case badges).
  async getRows(scope = '.page-wrapper'): Promise<string[][]> {
    return await this.page.locator(`${scope} table tbody tr`).evaluateAll(rs =>
      rs.map(r => Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.trim())));
  }

  row(text: string, scope = '.page-wrapper'): Locator {
    return this.page.locator(`${scope} table tbody tr`).filter({ hasText: text });
  }

  // Generic confirm dialog: title, message, Cancel / <confirmLabel>.
  async confirmDialog(): Promise<{ title: string; message: string }> {
    const m = this.modal();
    await m.waitFor({ timeout: this.timeout_large });
    return { title: (await m.locator('.modal-title').innerText()).trim(), message: (await m.locator('.modal-body').innerText()).trim() };
  }
}

function matches(path: string, api: string | RegExp): boolean {
  return typeof api === 'string' ? path.endsWith(api) : api.test(path);
}

function fulfill(route: any, r: MockReply) {
  if ('data' in r) {
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: r.data, error: null }) });
  }
  const body = r.error === undefined ? {} : { success: false, statusCode: r.status, data: null, error: r.error };
  return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(body) });
}
