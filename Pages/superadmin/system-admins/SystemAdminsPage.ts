import { Page, Locator, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { SystemAdminsLocators as L } from '../../../locators/superadmin/system-admins/SystemAdminsLocators';

export type SystemAdmin = { externalUserId: string; userId: number | null; email: string | null; displayName: string | null; lastLoginUtc: string | null; hasPortalAccount: boolean };
export type SystemAdminInvite = { userInviteId: number; email: string; inviteStatus: string; expiresUtc: string; organizationId: number | null };
export type Lookup = { lookupSucceeded: boolean; existsInExternalId: boolean; existsInPaycile: boolean; error: string | null };
export type RecordedWrite = { method: string; path: string; body: any };
// A mocked API reply: data, or an error status with an optional `error` message.
export type MockReply = { data: unknown; delayMs?: number } | { status: number; error?: string; delayMs?: number };

// System Admins: invite a platform-wide SystemAdmin, list the current ones (from Microsoft External
// ID) and the pending SystemAdmin invitations. Every write here changes real platform access, so
// tests that can reach Send / Revoke / Decline call interceptWrites() first.
export class SystemAdminsPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already on the page is a no-op (SPA state bleed), so leave via
  // Dashboard first. Set any mocks before calling this.

  async open(waitForLists = true) {
    await this.closeModals();
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    await this.page.locator(L.root).waitFor({ timeout: this.timeout_large });
    if (waitForLists) await this.waitForLoaded();
  }

  // Both lists show a spinner until their GET returns; the admin list is read from External ID and
  // can take several seconds.
  async waitForLoaded() {
    await expect(this.page.locator(L.spinner)).toHaveCount(0, { timeout: 60000 });
  }

  async closeModals() {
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

  // Answers the admin-list GET. `reply` may depend on how many times it has been called (1-based).
  async mockAdmins(reply: MockReply | ((call: number) => MockReply)): Promise<() => number> {
    return this.mockGet(p => p === L.api.admins, reply);
  }

  // Answers the pending-invites GET (`?status=Sent`).
  async mockInvites(reply: MockReply | ((call: number) => MockReply)): Promise<() => number> {
    return this.mockGet(p => p === L.api.invites, reply);
  }

  async mockLookup(reply: MockReply | ((call: number) => MockReply)): Promise<() => number> {
    return this.mockGet(p => p === L.api.lookup, reply);
  }

  // Returns a function giving the number of GETs answered so far.
  private async mockGet(match: (path: string) => boolean, reply: MockReply | ((call: number) => MockReply)): Promise<() => number> {
    let calls = 0;
    await this.page.route(url => match(url.pathname), async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      calls++;
      await fulfill(route, typeof reply === 'function' ? reply(calls) : reply);
    });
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

  // ── Invite form ──────────────────────────────────────────────────────────

  field(name: keyof typeof L.fields): Locator {
    return this.page.locator(L.fields[name]);
  }

  submitButton(): Locator {
    return this.page.locator(L.submitButton);
  }

  lookupHint(): Locator {
    return this.page.locator(L.lookupHint).first();
  }

  async getFieldErrors(): Promise<string[]> {
    return (await this.page.locator(L.fieldError).filter({ visible: true }).allInnerTexts()).map(t => t.trim());
  }

  // Fills the email, blurs it and waits for the lookup GET it triggers (debounced 400 ms).
  async enterEmail(email: string) {
    const lookup = this.page.waitForResponse(r => new URL(r.url()).pathname === L.api.lookup && new URL(r.url()).searchParams.get('email') === email.trim(), { timeout: this.timeout_large });
    await this.field('email').fill(email);
    await this.field('email').blur();
    await lookup;
  }

  async enterPhone(digits: string) {
    await this.field('phone').fill('');
    await this.field('phone').pressSequentially(digits);
    await this.field('phone').blur();
  }

  // ── Tables ───────────────────────────────────────────────────────────────

  async getHeaders(table: string): Promise<string[]> {
    return (await this.page.locator(`${table} thead th`).allInnerTexts()).map(t => t.trim());
  }

  // Cells are space-normalised: Angular's date pipe puts a narrow no-break space (U+202F) before AM/PM.
  async getAdminRows(): Promise<{ email: string; displayName: string; record: string; lastLogin: string; action: string }[]> {
    const rows = await this.page.locator(`${L.adminsTable} tbody tr`).evaluateAll(rs =>
      rs.map(r => Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.replace(/\s+/g, ' ').trim())));
    return rows.map(([email, displayName, record, lastLogin, action]) => ({ email, displayName, record, lastLogin, action }));
  }

  async getInviteRows(): Promise<{ email: string; status: string; expires: string; action: string }[]> {
    const rows = await this.page.locator(`${L.invitesTable} tbody tr`).evaluateAll(rs =>
      rs.map(r => Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.replace(/\s+/g, ' ').trim())));
    return rows.map(([email, status, expires, action]) => ({ email, status, expires, action }));
  }

  // Exact match on the Email cell: hasText is case-insensitive and partial.
  adminRow(email: string): Locator {
    return this.page.locator(`${L.adminsTable} tbody tr`).filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^${escape(email)}$`) }) });
  }

  inviteRow(email: string): Locator {
    return this.page.locator(`${L.invitesTable} tbody tr`).filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^${escape(email)}$`) }) });
  }

  adminRowAt(index: number): Locator {
    return this.page.locator(`${L.adminsTable} tbody tr`).nth(index);
  }

  revokeButton(email: string): Locator {
    return this.adminRow(email).getByRole('button');
  }

  // Angular's "medium" date pipe in the browser's time zone, e.g. "Oct 5, 2026, 7:30:00 PM".
  async mediumDate(iso: string): Promise<string> {
    return await this.page.evaluate(d => new Date(d).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit',
    }).replace(/\s/g, ' '), iso);
  }

  // ── Modals and toasts ────────────────────────────────────────────────────

  modal(): Locator {
    return this.page.locator(L.modal).last();
  }

  async confirmDialog(): Promise<{ title: string; message: string; buttons: string[] }> {
    const m = this.modal();
    await m.waitFor({ timeout: this.timeout_large });
    return {
      title: (await m.locator('.modal-title').innerText()).trim(),
      message: (await m.locator('.modal-body').innerText()).trim(),
      buttons: (await m.locator('.modal-footer button').allInnerTexts()).map(t => t.trim()),
    };
  }

  // Toasts auto-hide, so check that one was shown with this text rather than that it is still visible.
  async verifyToast(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).last()).toBeAttached({ timeout: this.timeout_large });
  }
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function fulfill(route: any, r: MockReply) {
  if (r.delayMs) await new Promise(res => setTimeout(res, r.delayMs));
  if ('data' in r) {
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: r.data, error: null }) });
  }
  const body = r.error === undefined ? {} : { success: false, statusCode: r.status, data: null, error: r.error };
  return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(body) });
}
