import { Page, Locator, Route, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { AuditLogsLocators as L } from '../../../locators/superadmin/audit-logs/AuditLogsLocators';
import config from '../../../config';

export type AuditLog = {
  auditLogId: number; organizationId: number | null; accountId: number | null; userId: number | null;
  userDisplayName: string | null; userEmail: string | null; action: string; module: string | null;
  entityType: string | null; entityId: string | null; entityPublicId: string | null; summary: string | null;
  oldValues: Record<string, unknown> | null; newValues: Record<string, unknown> | null;
  changedProperties: string[] | null; valueDiff: Record<string, { old: unknown; new: unknown }> | null;
  isSuccess: boolean; statusCode: number | null; responseMessage: string | null; ipAddress: string | null;
  userAgent: string | null; userAgentRaw: string | null; correlationId: string | null; source: string | null;
  httpMethod: string | null; requestPath: string | null; severity: string; metadata: unknown; createdUtc: string;
};
export type ListResult = { url: URL; items: AuditLog[]; totalCount: number };
export type AuditRow = {
  action: string; module: string; entityType: string; entityId: string; user: string; summary: string; status: string;
  httpMethod: string; requestPath: string; severity: string; ip: string; userAgent: string; createdAt: string;
};

// Audit Logs: read-only. The page never writes, but tests still mock the list / detail
// responses where they need specific data (formatting, empty and error states).
export class AuditLogsPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // Leave via Dashboard first: a sidebar click on the current page is a no-op. Set mocks
  // before calling. Returns the first list load.

  async open(): Promise<ListResult> {
    await this.closeModals();
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const listed = this.waitForList();
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    const result = await listed;
    await this.waitForTime(500);
    return result;
  }

  // A hard load resets everything the component remembers (e.g. the Entity Type options).
  async openByUrl(): Promise<ListResult> {
    await this.closeModals();
    const listed = this.waitForList();
    await this.page.goto(config.superadminPortalUrl + L.pageUrl, { waitUntil: 'domcontentloaded', timeout: this.timeout_large });
    const result = await listed;
    await this.waitForTime(500);
    return result;
  }

  async closeModals() {
    for (let i = 0; i < 3 && await this.page.locator(L.modal).count(); i++) {
      const close = this.page.locator(L.modal).last().locator('.btn-close');
      if (await close.isVisible().catch(() => false)) await close.click({ timeout: 5000 }).catch(() => {});
      else await this.page.keyboard.press('Escape');
      await this.waitForTime(500);
    }
  }

  // Waits for the next list GET and returns its URL and data (empty on an error reply).
  async waitForList(): Promise<ListResult> {
    const r = await this.page.waitForResponse(res => new URL(res.url()).pathname === L.api.list && res.request().method() === 'GET', { timeout: this.timeout_large });
    const data = (await r.json().catch(() => null))?.data ?? { items: [], totalCount: 0 };
    return { url: new URL(r.url()), items: data.items ?? [], totalCount: data.totalCount ?? 0 };
  }

  // Runs an action that should reload the list and returns that load.
  async reloadingWith(action: () => Promise<unknown>): Promise<ListResult> {
    const listed = this.waitForList();
    await action();
    const result = await listed;
    await this.waitForTime(500);
    return result;
  }

  // ── Header / table ───────────────────────────────────────────────────────

  pageTitle(): Locator {
    return this.page.locator(L.pageTitle);
  }

  async getBreadcrumbItems(): Promise<string[]> {
    return (await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts()).map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  filtersButton(): Locator {
    return this.page.locator(L.root).getByRole('button', { name: /Filters/ });
  }

  pageSizeSelect(): Locator {
    return this.page.locator(L.pageSizeSelect);
  }

  resultSummary(): Locator {
    return this.page.locator(L.resultSummary).first();
  }

  pager(which: 'top' | 'bottom' = 'top'): Locator {
    return which === 'top' ? this.page.locator(L.pager).first() : this.page.locator(L.pager).last();
  }

  async pagerNumbers(which: 'top' | 'bottom' = 'top'): Promise<string[]> {
    return (await this.pager(which).locator('a.page-link').allInnerTexts()).map(t => t.trim()).filter(t => /^\d+$/.test(t));
  }

  async goToPage(label: string | 'First' | 'Previous' | 'Next' | 'Last', which: 'top' | 'bottom' = 'top'): Promise<ListResult> {
    const link = /^\d+$/.test(label)
      ? this.pager(which).locator('a.page-link', { hasText: new RegExp(`^\\s*${label}\\s*$`) })
      : this.pager(which).getByLabel(label, { exact: true });
    return this.reloadingWith(() => link.click());
  }

  rows(): Locator {
    return this.page.locator(`${L.table} tbody tr.audit-row-clickable`);
  }

  async getTableHeaders(): Promise<string[]> {
    return (await this.page.locator(`${L.table} thead th`).allTextContents()).map(t => t.trim());
  }

  async getRows(): Promise<AuditRow[]> {
    const result: AuditRow[] = [];
    for (const row of await this.rows().all()) {
      const c = (await row.locator('td').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim());
      result.push({ action: c[0], module: c[1], entityType: c[2], entityId: c[3], user: c[4], summary: c[5], status: c[6],
        httpMethod: c[7], requestPath: c[8], severity: c[9], ip: c[10], userAgent: c[11], createdAt: c[12] });
    }
    return result;
  }

  async columnValues(key: keyof AuditRow): Promise<string[]> {
    return (await this.getRows()).map(r => r[key]);
  }

  // ── Filters modal ────────────────────────────────────────────────────────

  modal(): Locator {
    return this.page.locator(L.modal).last();
  }

  async openFilters() {
    await this.filtersButton().click();
    await expect(this.modal().locator('.modal-title')).toHaveText(L.filters.title, { timeout: this.timeout_large });
  }

  filter(key: keyof typeof L.filters): Locator {
    return this.modal().locator(L.filters[key] as string);
  }

  async optionTexts(select: Locator): Promise<string[]> {
    return (await select.locator('option').allInnerTexts()).map(t => t.trim());
  }

  async selectedText(select: Locator): Promise<string> {
    return (await select.locator('option:checked').innerText()).trim();
  }

  async applyFilters(): Promise<ListResult> {
    return this.reloadingWith(() => this.modal().getByRole('button', { name: 'Apply Filters' }).click());
  }

  // Opens Filters, resets them (Clear All reloads and closes), reopens, runs `edit`, applies.
  async applyFresh(edit: () => Promise<void>): Promise<ListResult> {
    await this.openFilters();
    await this.reloadingWith(() => this.modal().getByRole('button', { name: 'Clear All' }).click());
    await expect(this.page.locator(L.modal)).toHaveCount(0);
    await this.openFilters();
    await edit();
    return this.applyFilters();
  }

  // ── Details modal ────────────────────────────────────────────────────────

  rowFor(log: Pick<AuditLog, 'summary' | 'createdUtc'>): Locator {
    return this.rows().filter({ hasText: log.summary ?? '' }).filter({ hasText: AuditLogsPage.dateTime(log.createdUtc) }).first();
  }

  async openDetails(row: Locator) {
    await row.getByTitle(L.viewButtonTitle).click();
    await expect(this.modal()).toBeVisible({ timeout: this.timeout_large });
  }

  async detailRows(): Promise<{ property: string; old: string; new: string; changed: boolean }[]> {
    const out = [];
    for (const tr of await this.modal().locator('table tbody tr').all()) {
      const c = (await tr.locator('td').allInnerTexts()).map(t => t.trim());
      out.push({ property: c[0], old: c[1], new: c[2], changed: ((await tr.getAttribute('class')) ?? '').includes('row-changed') });
    }
    return out;
  }

  // ── Mocks ────────────────────────────────────────────────────────────────

  // Answers list GETs from `items`, paging like the API. Returns the URLs it answered.
  async mockList(items: AuditLog[]): Promise<URL[]> {
    const calls: URL[] = [];
    await this.page.route(url => url.pathname === L.api.list, async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const u = new URL(route.request().url());
      calls.push(u);
      const page = Number(u.searchParams.get('Page') ?? 1);
      const size = Number(u.searchParams.get('PageSize') ?? 20);
      await fulfill(route, 200, { totalCount: items.length, page, pageSize: size, items: items.slice((page - 1) * size, page * size) });
    });
    return calls;
  }

  async mockListError(status: number) {
    await this.page.route(url => url.pathname === L.api.list, route =>
      route.request().method() === 'GET' ? fulfill(route, status, null, 'Audit store unavailable') : route.fallback());
  }

  async mockDetail(log: AuditLog) {
    await this.page.route(url => url.pathname === L.api.detail(log.auditLogId), route => fulfill(route, 200, log));
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── Formatting (how the page renders API values) ─────────────────────────

  static dateTime(iso: string): string {
    const d = new Date(iso);
    const p = (n: number) => String(n).padStart(2, '0');
    const h = d.getHours() % 12 || 12;
    return `${p(d.getMonth() + 1)}/${p(d.getDate())}/${d.getFullYear()} ${p(h)}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
  }

  static expectedRow(log: AuditLog): AuditRow {
    const dash = (v: string | null | undefined) => (v === null || v === undefined || v === '' ? '-' : v);
    // "name (email)"; just the e-mail when the name is the e-mail; "User #id" with neither.
    const name = log.userDisplayName, email = log.userEmail;
    const user = name && email && name !== email ? `${name} (${email})`
      : email || name ? (email ?? name)!
      : log.userId !== null ? `User #${log.userId}` : '-';
    const severity = log.severity === 'Information' ? 'Info' : log.severity;
    return {
      action: log.action, module: dash(log.module), entityType: dash(log.entityType), entityId: dash(log.entityId), user,
      summary: dash(log.summary), status: log.isSuccess ? 'Success' : 'Failed', httpMethod: dash(log.httpMethod),
      requestPath: dash(log.requestPath), severity, ip: dash(log.ipAddress), userAgent: dash(log.userAgent), createdAt: AuditLogsPage.dateTime(log.createdUtc),
    };
  }

  // "AcceptedUtc" -> "Accepted Utc", "TermsVersionId" -> "Terms Version Id".
  static propertyLabel(key: string): string {
    return key.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  }

  // The local-midnight UTC instants the page sends for a yyyy-mm-dd range.
  static rangeUtc(start: string, end: string): { start: string; end: string } {
    const [sy, sm, sd] = start.split('-').map(Number);
    const [ey, em, ed] = end.split('-').map(Number);
    return { start: new Date(sy, sm - 1, sd, 0, 0, 0, 0).toISOString(), end: new Date(ey, em - 1, ed, 23, 59, 59, 999).toISOString() };
  }

  static ymd(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}

function fulfill(route: Route, status: number, data: unknown, error: string | null = null) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ success: status < 400, statusCode: status, data, error }) });
}
