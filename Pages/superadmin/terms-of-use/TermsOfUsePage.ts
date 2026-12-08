import { Page, Locator, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { TermsOfUseLocators as L } from '../../../locators/superadmin/terms-of-use/TermsOfUseLocators';

export type TermsVersion = {
  termsVersionId: number; audience: string; versionLabel: string; contentHtml: string | null;
  publishedUtc: string; effectiveUtc: string; activatedUtc: string | null;
  isCurrent: boolean; requiresAcceptance: boolean; publishedByUserId: number;
};
export type RecordedWrite = { method: string; path: string; body: any };
export type MockReply = { data: unknown } | { status: number; error?: string };

// Terms of Use Management: versions of the terms every internal user, org user and customer must
// accept. Publishing a version changes what every user is prompted with, so publish() refuses to
// click unless interceptWrites() is active.
export class TermsOfUsePage extends CommonSteps {
  private writesMocked = false;

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // Leaves via Dashboard when already here (same-page sidebar click is a no-op), which also
  // resets the form and the view modal. Returns the versions from the page's own list GET.

  async open(): Promise<TermsVersion[]> {
    await this.closeViewModal();
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const response = this.page.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname === L.api.list, { timeout: this.timeout_large });
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    const versions: TermsVersion[] = (await (await response).json()).data;
    if (versions.length) await this.page.locator(`${L.table} ${L.versionRow}`).first().waitFor({ timeout: this.timeout_large });
    return versions;
  }

  // The view modal's backdrop covers the sidebar, and Escape / backdrop clicks don't close it.
  async closeViewModal() {
    const modal = this.page.locator(L.viewModal);
    if (await modal.count()) {
      await modal.locator('.btn-close').click({ timeout: 5000 }).catch(() => {});
      await expect(modal).toHaveCount(0, { timeout: 5000 }).catch(() => {});
    }
  }

  async getBreadcrumbItems(): Promise<string[]> {
    return (await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts()).map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  // ── Mocks ────────────────────────────────────────────────────────────────

  async interceptWrites(reply: (w: RecordedWrite) => MockReply = () => ({ data: null })): Promise<RecordedWrite[]> {
    const writes: RecordedWrite[] = [];
    await this.page.route(url => url.pathname.startsWith(L.api.list), async route => {
      const req = route.request();
      if (req.method() === 'GET') return route.fallback();
      let body: any = null;
      try { body = req.postDataJSON(); } catch { body = req.postData(); }
      const w = { method: req.method(), path: new URL(req.url()).pathname, body };
      writes.push(w);
      await fulfill(route, reply(w));
    });
    this.writesMocked = true;
    return writes;
  }

  // Counts list GETs from now on.
  countListCalls(): () => number {
    let calls = 0;
    this.page.on('request', r => { if (r.method() === 'GET' && new URL(r.url()).pathname === L.api.list) calls++; });
    return () => calls;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
    this.writesMocked = false;
  }

  // ── Table ────────────────────────────────────────────────────────────────

  table(): Locator {
    return this.page.locator(L.table);
  }

  async getHeaders(): Promise<string[]> {
    return (await this.page.locator(`${L.table} thead th`).allInnerTexts()).map(t => t.trim());
  }

  // Rows in table order: group headers become { group } entries, version rows carry their cells.
  async getGroups(): Promise<{ audience: string; rows: { version: string; published: string; effective: string; acceptance: string; status: string }[] }[]> {
    return this.page.locator(`${L.table} tbody tr`).evaluateAll(trs => {
      const groups: any[] = [];
      for (const tr of trs) {
        if (tr.classList.contains('table-light')) { groups.push({ audience: (tr as HTMLElement).innerText.trim(), rows: [] }); continue; }
        const [version, published, effective, acceptance, status] = Array.from(tr.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.trim());
        groups[groups.length - 1]?.rows.push({ version, published, effective, acceptance, status });
      }
      return groups;
    });
  }

  // The nth version row (0-based) inside an audience group.
  versionRow(audience: string, index: number): Locator {
    return this.page.locator(`${L.table} tbody tr`).filter({ has: this.page.locator('th', { hasText: new RegExp(`^${audience}$`) }) })
      .locator(`xpath=following-sibling::tr[@title="View content"]`).nth(index);
  }

  // ── View modal ───────────────────────────────────────────────────────────

  viewModal(): Locator {
    return this.page.locator(L.viewModal);
  }

  // Opens a version and returns the item the page fetched for it.
  async openVersion(audience: string, index: number): Promise<TermsVersion> {
    const response = this.page.waitForResponse(r => r.request().method() === 'GET' && /\/api\/v1\/terms\/versions\/\d+$/.test(new URL(r.url()).pathname), { timeout: this.timeout_large });
    await this.versionRow(audience, index).click();
    const item: TermsVersion = (await (await response).json()).data;
    await expect(this.viewModal().locator(L.viewContent)).toBeVisible({ timeout: this.timeout_large });
    return item;
  }

  // Rendered text of an HTML string, whitespace-collapsed (to compare with the modal content).
  async htmlToText(html: string): Promise<string> {
    return this.page.evaluate(h => { const d = document.createElement('div'); d.innerHTML = h; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }, html);
  }

  // ── Publish form ─────────────────────────────────────────────────────────

  form(): Locator {
    return this.page.locator(L.form);
  }

  field(name: keyof typeof L.fields): Locator {
    return this.page.locator(L.fields[name]);
  }

  publishButton(): Locator {
    return this.form().getByRole('button', { name: L.publishButton, exact: true });
  }

  async openPublishForm() {
    await this.page.locator(L.cardHeader).getByRole('button', { name: L.publishNewButton }).click();
    await this.form().waitFor({ timeout: this.timeout_large });
  }

  async publish() {
    if (!this.writesMocked) throw new Error('Publish would change the live Terms of Use: call interceptWrites() first');
    await this.publishButton().click();
  }

  async verifyToast(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).last()).toBeAttached({ timeout: this.timeout_large });
  }
}

function fulfill(route: any, r: MockReply) {
  if ('data' in r) {
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: r.data, error: null }) });
  }
  const body = r.error === undefined ? {} : { success: false, statusCode: r.status, data: null, error: r.error };
  return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(body) });
}
