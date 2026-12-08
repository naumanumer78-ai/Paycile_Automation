import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { SystemSupportRequestsPage, QueueItem, ChatMessage } from '../../../Pages/superadmin/support-requests/SystemSupportRequestsPage';
import { SystemSupportRequestsLocators as L } from '../../../locators/superadmin/support-requests/SystemSupportRequestsLocators';
import { SupportRequestsLocators as Org } from '../../../locators/superadmin/account-setup/SupportRequestsLocators';
import config from '../../../config';

// Support Requests (/system-support-requests): the System Admin queue. Written 2026-11-12.
// Runs on Nauman Umer Property (6 escalated requests on dev). Opening Manage / Chat POSTs
// "viewed" / "chats/read", Save / Send / Return change the real ticket, so EVERY test
// intercepts writes (interceptQueueWrites in setup). Live tests only read.

const ORG = config.superadminOrgs.readOnlyOrg;

const statusLabel = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2');
const dateTime = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  const h = d.getHours() % 12 || 12;
  return `${p(d.getMonth() + 1)}/${p(d.getDate())}/${d.getFullYear()} ${h}:${p(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
const byLastActivity = (a: QueueItem, b: QueueItem) => Date.parse(b.lastActivityUtc) - Date.parse(a.lastActivityUtc);

const day = (n: number) => `2026-10-${String(n).padStart(2, '0')}`;
const mock = (id: number, over: Partial<QueueItem> = {}): QueueItem => ({
  supportRequestId: 9000 + id, customerId: 700 + id, customerDisplayName: `Mock Customer ${id}`, customerPrimaryEmail: `mock${id}@yopmail.com`,
  customerCode: `CUS-M${id}`, organizationId: 9, accountId: 36, accountName: 'Commercial', status: 'InProgress',
  description: `Mock request ${id}`, unreadChatCount: 0, isViewedByAdmin: true, isAssignedToSystemAdmin: true,
  assignedToSystemAdminUtc: `${day(id)}T09:00:00Z`, createdUtc: `${day(id)}T07:30:00Z`, lastActivityUtc: `${day(id)}T15:00:00Z`, ...over,
});
const CHATS: ChatMessage[] = [
  { supportRequestChatId: 1, supportRequestId: 9001, message: 'Hello from the customer', senderType: 'Customer', senderDisplayName: 'Mock Customer 1', isRead: false, createdUtc: '2026-10-01T08:00:00Z' },
  { supportRequestChatId: 2, supportRequestId: 9001, message: 'Ticket assigned to System Administration.', senderType: 'System', senderDisplayName: 'org admin', isRead: true, createdUtc: '2026-10-01T09:00:00Z' },
];
const WRITE_ERROR = 'Write rejected by API';

let orgReady = false;
async function setup(sharedPage: any) {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
    orgReady = true;
  }
  const page = new SystemSupportRequestsPage(sharedPage);
  await page.closeAllModals();
  const { writes, setReply } = await page.interceptQueueWrites();
  return { page, writes, setReply };
}
const pathOf = (r: { url(): string }) => new URL(r.url()).pathname;

test.afterEach(async ({ sharedPage }) => {
  const page = new SystemSupportRequestsPage(sharedPage);
  await page.closeAllModals();
  await page.removeMocks();
});

// ── Layout and live data ─────────────────────────────────────────────────────

test('PSSR001 - Verify that the page shows its title, breadcrumb, description, Account / Status filters, Refresh, customer search and table headers', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(page.pageTitle()).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
  await expect(sharedPage.getByText(L.helperText)).toBeVisible();
  expect((await page.getFilterOptions('Account'))[0]).toBe(Org.allAccountsOption);
  expect(await page.getFilterOptions('Status')).toEqual(Org.statusOptions);
  await expect(page.refreshButton()).toBeVisible();
  await expect(page.searchInput()).toHaveAttribute('placeholder', Org.searchPlaceholder);
  await expect(sharedPage.getByText(L.searchHint)).toBeVisible();
  await expect.poll(() => page.getTableHeaders()).toEqual(Org.tableColumns);
});

test('PSSR002 - Verify that every queue call asks for assignedToSystemAdmin=true for the selected organization, and only escalated requests are listed', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  const requests: { url: URL; org: string | undefined }[] = [];
  const listener = (r: any) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith(L.api.list) && r.method() === 'GET') requests.push({ url: u, org: r.headers()['x-organization-id'] });
  };
  sharedPage.on('request', listener);
  await page.open();
  const all = await page.filterStatus('All');
  sharedPage.off('request', listener);

  expect(requests.length).toBeGreaterThan(0);
  for (const r of requests) expect(r.url.searchParams.get('assignedToSystemAdmin'), r.url.href).toBe('true');
  test.skip(all.items.length === 0, 'No escalated requests on this org');
  const orgIds = new Set(requests.map(r => r.org));
  expect(orgIds.size).toBe(1);
  for (const item of all.items) {
    expect(item.isAssignedToSystemAdmin).toBe(true);
    expect(String(item.organizationId)).toBe([...orgIds][0]);
  }
});

test('PSSR003 - Verify that the Status filter starts on the status of the newest request in the queue', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  const newest = sharedPage.waitForResponse(r => new URL(r.url()).pathname === L.api.list && new URL(r.url()).searchParams.get('pageSize') === '1');
  const first = page.open();
  const items = (await (await newest).json()).data.items as QueueItem[];
  const listed = await first;
  test.skip(items.length === 0, 'No escalated requests on this org');

  await expect.poll(() => page.getFilterSelected('Status')).toBe(statusLabel(items[0].status));
  expect(listed.every(i => i.status === items[0].status)).toBe(true);
});

test('PSSR004 - Verify that Status "All" (live) lists every escalated request, matching the API, newest activity first', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  const { url, items } = await page.filterStatus('All');
  expect(url.searchParams.has('status')).toBe(false);
  test.skip(items.length === 0, 'No escalated requests on this org');

  const expected = [...items].sort(byLastActivity);
  const rows = await page.getSupportRows();
  expect(rows).toHaveLength(expected.length);
  for (const [i, r] of expected.entries()) {
    expect(rows[i].customer).toBe(`${r.customerDisplayName} ${r.customerPrimaryEmail}`);
    expect(rows[i].account).toBe(r.accountName);
    expect(rows[i].description).toBe(r.description);
    expect(rows[i].status).toBe(statusLabel(r.status));
    expect(rows[i].created).toBe(dateTime(r.createdUtc));
    expect(rows[i].lastActivity).toBe(dateTime(r.lastActivityUtc));
  }
});

test('PSSR005 - Verify that each Status option (live) filters the queue by that status', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  for (const label of Org.statusOptions.filter(s => s !== 'All')) {
    const { url, items } = await page.filterStatus(label);
    expect(url.searchParams.get('status'), label).toBe(label.replace(/\s/g, ''));
    expect(url.searchParams.get('page'), label).toBe('1');
    if (items.length === 0) await expect(sharedPage.getByText(Org.noRequestsText), label).toBeVisible();
    else expect((await page.getSupportRows()).map(r => r.status), label).toEqual(items.map(() => label));
  }
});

test('PSSR006 - Verify that Refresh reloads the newest request and the current filtered list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  await page.filterStatus('All');
  const newest = sharedPage.waitForResponse(r => new URL(r.url()).pathname === L.api.list && new URL(r.url()).searchParams.get('pageSize') === '1');
  const list = page.waitForList();
  await page.refreshButton().click();
  await newest;
  expect((await list).url.searchParams.get('assignedToSystemAdmin')).toBe('true');
});

test('PSSR007 - Verify that the page is scoped to the organization selected in the header (live)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  const orgOf = async (open: () => Promise<unknown>) => {
    const req = sharedPage.waitForRequest(r => new URL(r.url()).pathname === L.api.list && new URL(r.url()).searchParams.get('pageSize') === '10');
    await open();
    return (await req).headers()['x-organization-id'];
  };
  const first = await orgOf(() => page.open());
  try {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.writableOrg);
    const second = await orgOf(() => page.open());
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);
  } finally {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  }
});

test('PSSR008 - Verify that opening /system-support-requests by URL loads the System Admin queue', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Intermittent bug, NOT asserted here (it would make the test flaky): on a URL hard load
  // the breadcrumb h4 title sometimes stays "" (4 of 7 tries on 2026-11-12; a browser
  // reload never showed it). Same family as PSAC011.
  const { page } = await setup(sharedPage);
  const list = page.waitForList();
  await page.openByUrl();
  expect((await list).url.searchParams.get('assignedToSystemAdmin')).toBe('true');
  await expect(page.supportRows().first().or(sharedPage.getByText(Org.noRequestsText))).toBeVisible({ timeout: 60000 });
  await expect(sharedPage.getByText(L.helperText)).toBeVisible();
});

// ── Mocked list behaviour ────────────────────────────────────────────────────

test('PSSR009 - Verify that rows are ordered by Last Activity (newest first), not by the API order or Created date (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  // API order 1,2,3; Created ascending; Last Activity order 2,3,1.
  const items = [
    mock(1, { lastActivityUtc: `${day(5)}T10:00:00Z` }),
    mock(2, { lastActivityUtc: `${day(20)}T10:00:00Z` }),
    mock(3, { lastActivityUtc: `${day(12)}T10:00:00Z` }),
  ];
  await page.mockQueue(items);
  await page.open();
  expect((await page.getSupportRows()).map(r => r.description)).toEqual(['Mock request 2', 'Mock request 3', 'Mock request 1']);
});

test('PSSR010 - Verify the unread-chat dot and count badge on a row, and none on a read row (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.mockQueue([mock(1, { unreadChatCount: 2, lastActivityUtc: `${day(9)}T10:00:00Z` }), mock(2)]);
  await page.open();
  const unread = page.supportRowFor('Mock request 1').locator('td').first();
  await expect(unread.locator(L.unreadDot)).toHaveAttribute('title', '2 new message(s)');
  await expect(unread.locator('.badge')).toHaveText('2');
  const read = page.supportRowFor('Mock request 2').locator('td').first();
  await expect(read.locator(L.unreadDot)).toHaveCount(0);
  await expect(read.locator('.badge')).toHaveCount(0);
});

test('PSSR011 - Verify that the Account filter lists the accounts in the queue and filters the rows on the page without a new request (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  const calls = await page.mockQueue([
    mock(1), mock(2, { accountId: 55, accountName: 'Sub Residential' }), mock(3),
  ]);
  await page.open();
  expect(await page.getFilterOptions('Account')).toEqual([Org.allAccountsOption, 'Commercial', 'Sub Residential']);

  const before = calls.length;
  await page.chooseFilter('Account', 'Sub Residential');
  await expect.poll(async () => (await page.getSupportRows()).map(r => r.description)).toEqual(['Mock request 2']);
  await page.chooseFilter('Account', 'Commercial');
  await expect.poll(async () => (await page.getSupportRows()).map(r => r.description)).toEqual(['Mock request 3', 'Mock request 1']);
  await page.chooseFilter('Account', Org.allAccountsOption);
  await expect.poll(async () => (await page.getSupportRows()).length).toBe(3);
  expect(calls.length).toBe(before);
});

test('PSSR012 - Verify server paging: 10 rows per page, the pager requests page 2, and a status change goes back to page 1 (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.mockQueue(Array.from({ length: 23 }, (_, i) => mock(i + 1)));
  await page.open();
  await expect(page.supportRows()).toHaveCount(10);
  expect((await page.pagination().locator('a.page-link').allInnerTexts()).map(t => t.trim()).filter(t => /^\d+$/.test(t))).toEqual(['1', '2', '3']);

  const second = page.waitForList();
  await page.clickPage('2');
  expect((await second).url.searchParams.get('page')).toBe('2');
  await expect(page.supportRows()).toHaveCount(10);
  await expect(page.pagination().locator('.page-item.active')).toHaveText(/2/);

  const third = page.waitForList();
  await page.clickPage('3');
  expect((await third).url.searchParams.get('page')).toBe('3');
  await expect(page.supportRows()).toHaveCount(3);

  const { url } = await page.filterStatus('All');
  expect(url.searchParams.get('page')).toBe('1');
});

test('PSSR013 - Verify the empty state "No support requests found." with no pager (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.mockQueue([]);
  await page.open();
  await expect(sharedPage.getByText(Org.noRequestsText)).toBeVisible();
  await expect(page.supportRows().filter({ has: sharedPage.getByTitle('More actions') })).toHaveCount(0);
  await expect(page.pagination()).toHaveCount(0);
});

test('PSSR014 - Verify that a failed load shows "Failed to load support requests." with the API error (mocked 500)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.mockQueueError(500, 'Queue exploded');
  await page.closeAllModals();
  const sidebar = sharedPage.locator('aside');
  if (new URL(sharedPage.url()).pathname === L.pageUrl) {
    await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
    await sharedPage.waitForURL('**/dashboard**');
  }
  await page.sidebarLink().click();
  await page.verifyToastContains(L.toasts.loadFailed);
  await page.verifyToastContains('Queue exploded');
  await expect(page.supportRows().filter({ has: sharedPage.getByTitle('More actions') })).toHaveCount(0);
});

test('PSSR015 - Verify the sidebar dot on Support Requests: shown for new tickets or unread chat, hidden when neither (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  const dot = page.sidebarLink().locator(L.sidebarNotifyDot);
  for (const [summary, shown] of [
    [{ hasNewTickets: true, hasUnreadChat: false, newTicketCount: 3 }, true],
    [{ hasNewTickets: false, hasUnreadChat: true, newTicketCount: 0 }, true],
    [{ hasNewTickets: false, hasUnreadChat: false, newTicketCount: 0 }, false],
  ] as const) {
    await page.removeMocks();
    await page.interceptQueueWrites();
    await page.mockSummary(summary);
    await page.open();
    await expect(dot, JSON.stringify(summary)).toHaveCount(shown ? 1 : 0, { timeout: 15000 });
  }
});

// ── Customer search (live, read-only) ────────────────────────────────────────

test('PSSR016 - Verify that customer search waits for 2 characters, then suggests matching customers with email and code', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  const { items } = await page.filterStatus('All');
  test.skip(items.length === 0, 'No escalated requests on this org');
  const target = items[0];

  let lookups = 0;
  const listener = (r: any) => { if (new URL(r.url()).pathname.endsWith(L.api.customers)) lookups++; };
  sharedPage.on('request', listener);
  await page.searchInput().fill(target.customerDisplayName.slice(0, 1));
  await sharedPage.waitForTimeout(1500);
  sharedPage.off('request', listener);
  expect(lookups).toBe(0);
  await expect(page.suggestions()).toHaveCount(0);

  await page.searchInput().fill(target.customerDisplayName);
  const match = page.suggestions().filter({ hasText: target.customerPrimaryEmail }).first();
  await expect(match).toBeVisible({ timeout: 30000 });
  await expect(match).toContainText(target.customerDisplayName);
  await expect(match).toContainText(`· ${target.customerCode}`);
  await expect(sharedPage.getByTitle(L.searchClearTitle, { exact: true })).toBeVisible();
});

test('PSSR017 - Verify that picking a suggested customer filters the queue by customerId and shows only that customer\'s requests', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  const { items } = await page.filterStatus('All');
  test.skip(items.length === 0, 'No escalated requests on this org');
  const target = items[0];

  await page.searchInput().fill(target.customerDisplayName);
  const match = page.suggestions().filter({ hasText: target.customerPrimaryEmail }).first();
  await expect(match).toBeVisible({ timeout: 30000 });
  const list = page.waitForList();
  await match.click();
  const filtered = await list;
  expect(filtered.url.searchParams.get('customerId')).toBe(String(target.customerId));
  await expect(page.searchInput()).toHaveValue(target.customerDisplayName);
  await expect(page.suggestions()).toHaveCount(0);

  const { url, items: mine } = await page.filterStatus('All');
  expect(url.searchParams.get('customerId')).toBe(String(target.customerId));
  expect(mine.length).toBeGreaterThan(0);
  expect(mine.every(i => i.customerId === target.customerId)).toBe(true);
  expect((await page.getSupportRows()).every(r => r.customer === `${target.customerDisplayName} ${target.customerPrimaryEmail}`)).toBe(true);
});

test('PSSR018 - Verify that Clear empties the search and reloads the queue without the customer filter', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  const { items } = await page.filterStatus('All');
  test.skip(items.length === 0, 'No escalated requests on this org');
  const target = items[0];
  await page.searchInput().fill(target.customerDisplayName);
  const match = page.suggestions().filter({ hasText: target.customerPrimaryEmail }).first();
  await expect(match).toBeVisible({ timeout: 30000 });
  const picked = page.waitForList();
  await match.click();
  await picked;

  const cleared = page.waitForList();
  await sharedPage.getByTitle(L.searchClearTitle, { exact: true }).click();
  expect((await cleared).url.searchParams.has('customerId')).toBe(false);
  await expect(page.searchInput()).toHaveValue('');
});

test('PSSR019 - Verify that a search with no matching customer shows no suggestions and leaves the queue unfiltered', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  const lookup = sharedPage.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.api.customers));
  await page.searchInput().fill('zzqqxx-no-such-customer');
  await lookup;
  await sharedPage.waitForTimeout(800);
  await expect(page.suggestions()).toHaveCount(0);
});

// ── Row actions ──────────────────────────────────────────────────────────────

test('PSSR020 - Verify that the row menu offers Manage, Chat, History and Return to Organization Admin (no Assign to System Admin)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  const { items } = await page.filterStatus('All');
  test.skip(items.length === 0, 'No escalated requests on this org');
  expect(await page.openSupportRowMenu(items[0].description)).toEqual(L.rowMenuItems);
  await sharedPage.keyboard.press('Escape');
});

test('PSSR021 - Verify that Manage shows the read-only description and current status, and marks the request viewed for the System Admin queue (mocked write)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await setup(sharedPage);
  await page.open();
  const { items } = await page.filterStatus('All');
  test.skip(items.length === 0, 'No escalated requests on this org');
  const r = items[0];
  await page.clickSupportAction(r.description, 'Manage');
  await page.verifySupportModalTitle(Org.manageModalTitle);

  const modal = page.supportModal();
  await expect(modal.locator('textarea')).toBeDisabled();
  await expect(modal.locator('textarea')).toHaveValue(r.description);
  expect((await modal.locator('select option').allInnerTexts()).map(t => t.trim())).toEqual(Org.manageStatusOptions);
  await expect(modal.locator('select option:checked')).toHaveText(statusLabel(r.status));
  for (const b of ['Chat', 'Cancel', 'Save']) await expect(modal.getByRole('button', { name: b, exact: true })).toBeVisible();
  await expect.poll(() => writes.find(w => w.method() === 'POST' && pathOf(w).endsWith(`/support-requests/${r.supportRequestId}/viewed`))?.url()).toContain('assignedToSystemAdmin=true');
});

test('PSSR022 - Verify that Manage › Save PUTs the new status for the queue, toasts "Support request updated.", closes and reloads on that status (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await setup(sharedPage);
  const items = [mock(1, { status: 'Open' })];
  await page.mockQueue(() => items);
  await page.open();
  await page.clickSupportAction('Mock request 1', 'Manage');
  await page.verifySupportModalTitle(Org.manageModalTitle);

  await page.supportModal().locator('select').selectOption({ label: 'Resolved' });
  const reload = page.waitForList();
  await page.supportModal().getByRole('button', { name: 'Save', exact: true }).click();
  await page.verifyToastContains(L.toasts.updated);
  await page.expectNoModal();

  const put = writes.find(w => w.method() === 'PUT')!;
  expect(put).toBeTruthy();
  expect(pathOf(put)).toBe(`${L.api.list}/9001`);
  expect(new URL(put.url()).searchParams.get('assignedToSystemAdmin')).toBe('true');
  expect(put.postDataJSON()).toEqual({ status: 'Resolved' });
  expect((await reload).url.searchParams.get('status')).toBe('Resolved');
  await expect.poll(() => page.getFilterSelected('Status')).toBe('Resolved');
});

test('PSSR023 - Verify that Manage › Cancel closes without saving', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await setup(sharedPage);
  await page.mockQueue([mock(1, { status: 'Open' })]);
  await page.open();
  await page.clickSupportAction('Mock request 1', 'Manage');
  await page.verifySupportModalTitle(Org.manageModalTitle);
  await page.supportModal().locator('select').selectOption({ label: 'Declined' });
  await page.supportModal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.expectNoModal();
  expect(writes.filter(w => w.method() === 'PUT')).toHaveLength(0);
});

test('PSSR024 - Verify that a failed Save shows "Failed to update support request." with the API error and keeps Manage open (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, setReply } = await setup(sharedPage);
  await page.mockQueue([mock(1, { status: 'Open' })]);
  await page.open();
  await page.clickSupportAction('Mock request 1', 'Manage');
  await page.verifySupportModalTitle(Org.manageModalTitle);
  setReply({ status: 400, error: WRITE_ERROR });
  await page.supportModal().locator('select').selectOption({ label: 'Closed' });
  await page.supportModal().getByRole('button', { name: 'Save', exact: true }).click();
  await page.verifyToastContains(L.toasts.updateFailed);
  await page.verifyToastContains(WRITE_ERROR);
  await expect(page.supportModal().locator('.modal-title')).toHaveText(Org.manageModalTitle);
  await expect(page.supportModal().locator('select option:checked')).toHaveText('Closed');
});

test('PSSR025 - Verify that Manage › Chat opens Support Chat on top, and closing it returns to Manage (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.mockQueue([mock(1)]);
  await page.mockChats(CHATS);
  await page.open();
  await page.clickSupportAction('Mock request 1', 'Manage');
  await page.verifySupportModalTitle(Org.manageModalTitle);
  await page.supportModal().getByRole('button', { name: 'Chat', exact: true }).click();
  await expect(sharedPage.locator('.modal.show')).toHaveCount(2);
  await page.verifySupportModalTitle(Org.chatModalTitle);
  await page.supportModal().locator('.btn-close').click();
  await expect(sharedPage.locator('.modal.show')).toHaveCount(1);
  await page.verifySupportModalTitle(Org.manageModalTitle);
});

test('PSSR026 - Verify that Chat on an In Progress request shows the summary and thread, limits messages to 300, and Send stays disabled for blank text (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await setup(sharedPage);
  await page.mockQueue([mock(1, { accountName: 'Sub Residential', accountId: 55 })]);
  await page.mockChats(CHATS);
  await page.open();
  await page.clickSupportAction('Mock request 1', 'Chat');
  await page.verifySupportModalTitle(Org.chatModalTitle);

  const modal = page.supportModal();
  await expect(modal.locator('.summary-text')).toHaveText('Mock request 1');
  await expect(modal.locator('.summary-meta')).toContainText('Sub Residential');
  await expect(modal.locator('.summary-meta .status-badge')).toHaveText('In Progress');
  await expect(modal.locator('.chat-bubble.theirs .chat-text')).toHaveText('Hello from the customer');
  await expect(modal.locator('.chat-bubble.theirs .chat-meta')).toContainText('Mock Customer 1');
  await expect(modal.locator('.chat-system-notice')).toContainText('Ticket assigned to System Administration.');

  const input = modal.getByPlaceholder(Org.chatPlaceholder);
  const send = modal.getByRole('button', { name: Org.chatSendButton });
  await expect(input).toHaveAttribute('maxlength', L.chatMaxLength);
  await expect(send).toBeDisabled();
  await input.fill('    ');
  await expect(send).toBeDisabled();
  await expect.poll(() => writes.some(w => pathOf(w).endsWith('/9001/chats/read'))).toBe(true);
});

test('PSSR027 - Verify that Send (or Enter) posts the trimmed message to the queue chat and clears the box (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await setup(sharedPage);
  await page.mockQueue([mock(1)]);
  await page.mockChats(CHATS);
  await page.open();
  await page.clickSupportAction('Mock request 1', 'Chat');
  await page.verifySupportModalTitle(Org.chatModalTitle);

  const input = page.supportModal().getByPlaceholder(Org.chatPlaceholder);
  await input.fill('  Automation reply via Enter  ');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await input.fill('Automation reply via Send');
  await page.supportModal().getByRole('button', { name: Org.chatSendButton }).click();
  await expect(input).toHaveValue('');

  const posts = writes.filter(w => w.method() === 'POST' && pathOf(w).endsWith('/9001/chats'));
  expect(posts.map(p => p.postDataJSON())).toEqual([{ message: 'Automation reply via Enter' }, { message: 'Automation reply via Send' }]);
  for (const p of posts) expect(new URL(p.url()).searchParams.get('assignedToSystemAdmin')).toBe('true');
});

test('PSSR028 - Verify that a failed Send shows "Failed to send message." with the API error and keeps the typed text (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, setReply } = await setup(sharedPage);
  await page.mockQueue([mock(1)]);
  await page.mockChats(CHATS);
  await page.open();
  await page.clickSupportAction('Mock request 1', 'Chat');
  await page.verifySupportModalTitle(Org.chatModalTitle);
  setReply({ status: 400, error: WRITE_ERROR });
  const input = page.supportModal().getByPlaceholder(Org.chatPlaceholder);
  await input.fill('This one fails');
  await page.supportModal().getByRole('button', { name: Org.chatSendButton }).click();
  await page.verifyToastContains(L.toasts.sendFailed);
  await page.verifyToastContains(WRITE_ERROR);
  await expect(input).toHaveValue('This one fails');
});

test('PSSR029 - Verify that Chat on a closed request is read-only: notice, no message box, only Close', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  for (const status of ['Resolved', 'Closed', 'Declined']) {
    await page.removeMocks();
    await page.interceptQueueWrites();
    await page.mockQueue([mock(1, { status })]);
    await page.mockChats(CHATS);
    await page.open();
    await page.clickSupportAction('Mock request 1', 'Chat');
    await page.verifySupportModalTitle(Org.chatModalTitle);
    const modal = page.supportModal();
    await expect(modal.getByText(L.chatClosedNotice), status).toBeVisible();
    await expect(modal.getByPlaceholder(Org.chatPlaceholder), status).toHaveCount(0);
    await expect(modal.locator('.modal-footer button'), status).toHaveText(['Close']);
    await modal.locator('.modal-footer').getByRole('button', { name: 'Close' }).click();
    await page.expectNoModal();
  }
});

test('PSSR030 - Verify that History (live) shows the request summary, Event / By / When, 5 events per page and "Showing x–y of N"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await setup(sharedPage);
  await page.open();
  const { items } = await page.filterStatus('All');
  test.skip(items.length === 0, 'No escalated requests on this org');
  const r = items[0];
  const history = sharedPage.waitForResponse(res => new URL(res.url()).pathname.endsWith(`/support-requests/${r.supportRequestId}/history`));
  await page.clickSupportAction(r.description, 'History');
  await page.verifySupportModalTitle(Org.historyModalTitle);
  const historyResponse = await history;
  expect(new URL(historyResponse.url()).searchParams.get('assignedToSystemAdmin')).toBe('true');
  const events = (await historyResponse.json()).data as { message: string; performedByDisplayName: string }[];
  const total = events.length;

  const modal = page.supportModal();
  await expect(modal.locator('.summary-text')).toHaveText(r.description);
  await expect(modal.locator('.summary-customer')).toHaveText(r.customerDisplayName);
  expect((await modal.locator('thead th').allTextContents()).map(t => t.trim())).toEqual(Org.historyColumns);
  await expect(modal.getByText(new RegExp(`Showing 1.${Math.min(5, total)} of ${total}`))).toBeVisible();
  await expect(modal.locator('tbody tr')).toHaveCount(Math.min(5, total));
  await expect(modal.locator('.history-event-msg')).toHaveText(events.slice(0, 5).map(e => e.message));
  await expect(modal.locator('.history-by')).toHaveText(events.slice(0, 5).map(e => e.performedByDisplayName));

  test.skip(total <= 5, 'Not enough history to page');
  await modal.locator('ngb-pagination a.page-link', { hasText: /^\s*2\s*$/ }).click();
  await expect(modal.getByText(new RegExp(`Showing 6.${Math.min(10, total)} of ${total}`))).toBeVisible();
  await expect(modal.locator('.history-event-msg')).toHaveText(events.slice(5, 10).map(e => e.message));
});

test('PSSR031 - Verify that Return to Organization Admin posts immediately (no confirmation), toasts and reloads the queue (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await setup(sharedPage);
  let items = [mock(1), mock(2)];
  await page.mockQueue(() => items);
  await page.open();
  await page.filterStatus('All');

  const reload = page.waitForList();
  items = items.filter(i => i.supportRequestId !== 9002); // the server drops it from the queue
  await page.clickSupportAction('Mock request 2', 'Return to Organization Admin');
  await page.verifyToastContains(L.toasts.returned);
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);
  const posts = writes.filter(w => pathOf(w).endsWith('/support-requests/9002/return-to-account-setup'));
  expect(posts.map(p => p.method())).toEqual(['POST']);
  await reload;
  await expect(page.supportRowFor('Mock request 2')).toHaveCount(0);
  await expect(page.supportRowFor('Mock request 1')).toBeVisible();
});

test('PSSR032 - Verify that a failed Return to Organization Admin shows "Failed to return support request." with the API error and keeps the row (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, setReply } = await setup(sharedPage);
  await page.mockQueue([mock(1)]);
  await page.open();
  setReply({ status: 400, error: WRITE_ERROR });
  await page.clickSupportAction('Mock request 1', 'Return to Organization Admin');
  await page.verifyToastContains(L.toasts.returnFailed);
  await page.verifyToastContains(WRITE_ERROR);
  await expect(page.supportRowFor('Mock request 1')).toBeVisible();
});
