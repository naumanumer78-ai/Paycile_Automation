import { Page, Locator, Request, Route, expect } from '@playwright/test';
import { SupportRequestsPage, SupportRequest } from '../account-setup/SupportRequestsPage';
import { SystemSupportRequestsLocators as L } from '../../../locators/superadmin/support-requests/SystemSupportRequestsLocators';
import config from '../../../config';

export type QueueItem = SupportRequest & {
  customerId: number; organizationId: number; accountId: number; unreadChatCount: number;
  isViewedByAdmin: boolean; isAssignedToSystemAdmin: boolean; assignedToSystemAdminUtc: string | null;
};
export type ChatMessage = { supportRequestChatId: number; supportRequestId: number; message: string; senderType: string; senderDisplayName: string; isRead: boolean; createdUtc: string };
export type WriteReply = { ok: true } | { status: number; error: string };

// /system-support-requests: the System Admin support queue. It reuses the org-level support
// component (Account Setup › Support Requests), so this extends that page object for the
// row / menu / modal helpers and adds navigation and mocks for the queue.
//
// Opening Manage or Chat already POSTs "viewed" / "chats/read", and Return to Organization
// Admin posts with no confirmation, so every test must call interceptQueueWrites() first.
export class SystemSupportRequestsPage extends SupportRequestsPage {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already on the page is a no-op, so leave via Dashboard first.
  // Set any mocks before calling this. Returns the first list response's items.

  async open(): Promise<QueueItem[]> {
    await this.closeAllModals();
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const listed = this.waitForList();
    await this.sidebarLink().click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    const items = (await listed).items;
    await this.waitForTime(500);
    return items;
  }

  // A hard load by typing the URL (not a browser reload).
  async openByUrl(): Promise<void> {
    await this.page.goto(config.superadminPortalUrl + L.pageUrl, { waitUntil: 'domcontentloaded', timeout: this.timeout_large });
  }

  sidebarLink(): Locator {
    return this.page.locator('aside').getByRole('link', { name: L.sidebarLinkText, exact: true });
  }

  // Closes stacked modals (Manage can open Chat on top of itself) with their own X.
  async closeAllModals() {
    if (await this.page.locator('.dropdown-menu.show').count()) await this.page.keyboard.press('Escape');
    for (let i = 0; i < 3 && await this.page.locator('.modal.show').count(); i++) {
      const close = this.page.locator('.modal.show').last().locator('.btn-close');
      if (await close.isVisible().catch(() => false)) await close.click({ timeout: 5000 }).catch(() => {});
      else await this.page.keyboard.press('Escape');
      await this.waitForTime(600);
    }
  }

  // Waits for the next table load (pageSize=10) and returns its URL and data.
  async waitForList(): Promise<{ url: URL; items: QueueItem[]; totalCount: number }> {
    const r = await this.page.waitForResponse(res => {
      const u = new URL(res.url());
      return u.pathname === L.api.list && u.searchParams.get('pageSize') === '10' && res.request().method() === 'GET';
    }, { timeout: this.timeout_large });
    const data = (await r.json()).data ?? { items: [], totalCount: 0 };
    return { url: new URL(r.url()), items: data.items ?? [], totalCount: data.totalCount ?? 0 };
  }

  // Changes the Status filter and returns the list request it caused.
  async filterStatus(label: string) {
    const list = this.waitForList();
    await this.chooseFilter('Status', label);
    const result = await list;
    await this.waitForTime(500);
    return result;
  }

  pageTitle(): Locator {
    return this.page.locator(L.pageTitle);
  }

  async getBreadcrumbItems(): Promise<string[]> {
    return (await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts()).map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  // Scoped: the header has another element titled "Refresh".
  refreshButton(): Locator {
    return this.page.locator('.support-requests-page').getByTitle(L.refreshTitle, { exact: true });
  }

  searchInput(): Locator {
    return this.page.locator('.support-requests-page input[type="search"]');
  }

  suggestions(): Locator {
    return this.page.locator(`${L.suggestionPanel} button`);
  }

  pagination(): Locator {
    return this.page.locator(L.pagination);
  }

  async clickPage(label: string) {
    await this.pagination().locator('a.page-link', { hasText: new RegExp(`^\\s*${label}\\s*$`) }).click();
  }

  // REAL write (cross-portal specs only): Row menu › Return to Organization Admin (no confirm).
  async returnToOrganizationAdmin(description: string) {
    await this.expectWrite('POST', /\/return-to-account-setup$/, () => this.clickSupportAction(description, 'Return to Organization Admin'));
    await this.verifyToastContains(L.toasts.returned);
  }

  // ── Mocks ────────────────────────────────────────────────────────────────

  // Records every non-GET call under /support-requests/** and answers it (success by
  // default). `reply` can be changed later through the returned controller.
  async interceptQueueWrites(): Promise<{ writes: Request[]; setReply: (r: WriteReply) => void }> {
    const writes: Request[] = [];
    let reply: WriteReply = { ok: true };
    await this.page.route(L.api.writeGlob, async route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      if ('ok' in reply) return fulfillOk(route, null);
      await route.fulfill({ status: reply.status, contentType: 'application/json', body: JSON.stringify({ success: false, statusCode: reply.status, data: null, error: reply.error }) });
    });
    return { writes, setReply: r => { reply = r; } };
  }

  // Answers the queue list (both the newest-request call and the table) from `items`,
  // applying the status / customerId / paging parameters like the API does. Pass a
  // function to change the data between calls. Returns the URLs it answered.
  async mockQueue(items: QueueItem[] | (() => QueueItem[])): Promise<URL[]> {
    const calls: URL[] = [];
    await this.page.route(url => url.pathname === L.api.list, async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const u = new URL(route.request().url());
      calls.push(u);
      let list = typeof items === 'function' ? items() : items;
      const status = u.searchParams.get('status');
      const customerId = u.searchParams.get('customerId');
      if (status) list = list.filter(i => i.status === status);
      if (customerId) list = list.filter(i => String(i.customerId) === customerId);
      const page = Number(u.searchParams.get('page') ?? 1);
      const size = Number(u.searchParams.get('pageSize') ?? 10);
      await fulfillOk(route, { totalCount: list.length, page, pageSize: size, items: list.slice((page - 1) * size, page * size) });
    });
    return calls;
  }

  async mockQueueError(status: number, error: string) {
    await this.page.route(url => url.pathname === L.api.list, async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ success: false, statusCode: status, data: null, error }) });
    });
  }

  async mockSummary(summary: { hasNewTickets: boolean; hasUnreadChat: boolean; newTicketCount: number }) {
    await this.page.route(url => url.pathname === L.api.summary, route => fulfillOk(route, summary));
  }

  async mockChats(messages: ChatMessage[]) {
    await this.page.route(url => /\/support-requests\/\d+\/chats$/.test(url.pathname), route =>
      route.request().method() === 'GET' ? fulfillOk(route, messages) : route.fallback());
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectNoModal() {
    await expect(this.page.locator('.modal.show')).toHaveCount(0, { timeout: this.timeout_large });
  }
}

function fulfillOk(route: Route, data: unknown) {
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data, error: null }) });
}
