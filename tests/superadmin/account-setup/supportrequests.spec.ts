import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { SupportRequestsPage } from '../../../Pages/superadmin/account-setup/SupportRequestsPage';
import { AccountSetupLocators as Hub } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import { SupportRequestsLocators as L } from '../../../locators/superadmin/account-setup/SupportRequestsLocators';
import config from '../../../config';

// Automated 2026-10-29. Account Setup › Support Requests. Uses Nauman Umer Property (the
// read-only org). Every test mocks writes (interceptSupportWrites): opening Manage/Chat
// POSTs "viewed" / "chats/read", and Assign to System Admin posts with no confirmation.
const ORG = config.superadminOrgs.readOnlyOrg;

const SUPPORT = Hub.cards[3];

async function openHub(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new SupportRequestsPage(sharedPage);
  await page.openHub();
  return page;
}

test.afterEach(async ({ sharedPage }) => {
  await new SupportRequestsPage(sharedPage).removeMocks();
});

const statusLabel = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2');
const dateTime = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  const h = d.getHours() % 12 || 12;
  return `${p(d.getMonth() + 1)}/${p(d.getDate())}/${d.getFullYear()} ${h}:${p(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};

async function openSupport(sharedPage: any) {
  const page = await openHub(sharedPage);
  const writes = await page.interceptSupportWrites();
  await page.openSupportRequests();
  const all = await page.filterSupportStatus('All');
  return { page, writes, all: all.items };
}

test('PSAC015 - Verify that Support Requests shows the Account and Status filters, Refresh, customer search and table columns', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  await page.openCard(SUPPORT);

  await expect(sharedPage.getByText(L.helperText)).toBeVisible();
  expect((await page.getFilterOptions('Account'))[0]).toBe(L.allAccountsOption);
  expect(await page.getFilterOptions('Status')).toEqual(L.statusOptions);
  await expect(sharedPage.getByRole('button', { name: L.refreshButton })).toBeVisible();
  await expect(sharedPage.getByPlaceholder(L.searchPlaceholder)).toBeVisible();
  await expect.poll(() => page.getTableHeaders()).toEqual(L.tableColumns);
});

test('PSAC016 - Verify that the Support Requests status filter starts on the status of the newest request', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  // The page first asks for the single newest request, then filters by its status.
  const newest = sharedPage.waitForResponse(r => r.url().includes(L.supportRequestsApi) && /[?&]pageSize=1(&|$)/.test(r.url()));
  await page.openCard(SUPPORT);
  const items = (await (await newest).json()).data.items as { status: string }[];
  test.skip(items.length === 0, 'Org has no support requests');

  await expect.poll(() => page.getFilterSelected('Status')).toBe(statusLabel(items[0].status));
});

test('PSAC056 - Verify that Status "All" lists every request (no status filter) and rows match the API', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  await page.interceptSupportWrites();
  await page.openSupportRequests();
  const { url, items } = await page.filterSupportStatus('All');
  expect(new URL(url).searchParams.has('status')).toBe(false);
  test.skip(items.length === 0, 'Org has no support requests');

  const rows = await page.getSupportRows();
  expect(rows).toHaveLength(items.length);
  for (const [i, r] of items.entries()) {
    expect(rows[i].customer).toBe(`${r.customerDisplayName} ${r.customerPrimaryEmail}`);
    expect(rows[i].account).toBe(r.accountName);
    expect(rows[i].description).toBe(r.description);
    expect(rows[i].status).toBe(statusLabel(r.status));
    expect(rows[i].created).toBe(dateTime(r.createdUtc));
    expect(rows[i].lastActivity).toBe(dateTime(r.lastActivityUtc));
  }
});

test('PSAC057 - Verify that each Status option filters the list by that status', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openSupport(sharedPage);
  for (const label of L.statusOptions.filter(s => s !== 'All')) {
    const { url, items } = await page.filterSupportStatus(label);
    expect(new URL(url).searchParams.get('status'), label).toBe(label.replace(/\s/g, ''));
    if (items.length === 0) {
      await expect(sharedPage.getByText(L.noRequestsText)).toBeVisible();
    } else {
      expect((await page.getSupportRows()).map(r => r.status), label).toEqual(items.map(() => label));
    }
  }
});

test('PSAC058 - Verify that Refresh reloads the newest request and the filtered list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await openSupport(sharedPage);
  const newest = sharedPage.waitForResponse(r => r.url().includes(L.supportRequestsApi) && /[?&]pageSize=1(&|$)/.test(r.url()));
  const list = sharedPage.waitForResponse(r => r.url().includes(L.supportRequestsApi) && /[?&]pageSize=10/.test(r.url()));
  await sharedPage.getByRole('button', { name: L.refreshButton }).click();
  await Promise.all([newest, list]);
});

test('PSAC059 - Verify that customer search waits for 2 characters, then suggests matching customers by name or email', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { all } = await openSupport(sharedPage);
  test.skip(all.length === 0, 'Org has no support requests');
  const target = all[0];
  const search = sharedPage.getByPlaceholder(L.searchPlaceholder);

  let lookups = 0;
  sharedPage.on('request', (r: any) => { if (new URL(r.url()).pathname.endsWith(L.customersApi)) lookups++; });
  await search.fill(target.customerDisplayName.slice(0, 1));
  await sharedPage.waitForTimeout(1500);
  expect(lookups).toBe(0);

  const byName = sharedPage.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.customersApi) && new URL(r.url()).searchParams.get('displayName') === target.customerDisplayName);
  await search.fill(target.customerDisplayName);
  await byName;
  await expect(sharedPage.getByRole('button', { name: new RegExp(`${target.customerPrimaryEmail} · ${target.customerCode}`) })).toBeVisible();

  const byEmail = sharedPage.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.customersApi) && new URL(r.url()).searchParams.get('email') === target.customerPrimaryEmail);
  await search.fill(target.customerPrimaryEmail);
  await byEmail;
  await expect(sharedPage.getByRole('button', { name: new RegExp(`${target.customerPrimaryEmail} · ${target.customerCode}`) })).toBeVisible();
  await expect(sharedPage.getByRole('button', { name: L.searchClearButton })).toBeVisible();
});

test('PSAC060 - Verify that a support request row menu offers Manage, Chat, History and Assign to System Admin', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, all } = await openSupport(sharedPage);
  test.skip(all.length === 0, 'Org has no support requests');
  // An unviewed (new) ticket shows "Manage New" - the New badge sits on the Manage item.
  const items = (await page.openSupportRowMenu(all[0].description)).map(t => t.replace(new RegExp(`\\s*${L.newBadge}$`), ''));
  expect(items).toEqual(L.rowMenuItems);
  await sharedPage.keyboard.press('Escape');
});

test('PSAC061 - Verify that Manage shows the read-only description and current status, and marks the request viewed (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes, all } = await openSupport(sharedPage);
  test.skip(all.length === 0, 'Org has no support requests');
  const r = all[0];
  await page.clickSupportAction(r.description, 'Manage');
  await page.verifySupportModalTitle(L.manageModalTitle);

  const modal = page.supportModal();
  await expect(modal.locator('textarea, input').first()).toBeDisabled();
  await expect(modal.locator('textarea, input').first()).toHaveValue(r.description);
  expect((await modal.locator('select option').allInnerTexts()).map(t => t.trim())).toEqual(L.manageStatusOptions);
  await expect(modal.locator('select option:checked')).toHaveText(statusLabel(r.status));
  for (const b of ['Chat', 'Cancel', 'Save']) await expect(modal.getByRole('button', { name: b, exact: true })).toBeVisible();
  await expect.poll(() => writes.some(w => w.method() === 'POST' && new URL(w.url()).pathname.endsWith(`/support-requests/${r.supportRequestId}/viewed`))).toBe(true);
});

test('PSAC062 - Verify that Manage › Save sends the new status and shows "Support request updated." (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, writes, all } = await openSupport(sharedPage);
  test.skip(all.length === 0, 'Org has no support requests');
  const r = all[0];
  await page.clickSupportAction(r.description, 'Manage');
  await page.verifySupportModalTitle(L.manageModalTitle);

  const newStatus = L.manageStatusOptions.find(s => s !== statusLabel(r.status))!;
  await page.supportModal().locator('select').selectOption({ label: newStatus });
  await page.supportModal().getByRole('button', { name: 'Save', exact: true }).click();

  await page.verifyToastContains(L.updatedToast);
  const put = writes.find(w => w.method() === 'PUT');
  expect(put).toBeTruthy();
  expect(new URL(put!.url()).pathname).toMatch(new RegExp(`/support-requests/${r.supportRequestId}$`));
  expect(put!.postDataJSON()).toEqual({ status: newStatus.replace(/\s/g, '') });
});

test('PSAC063 - Verify that Manage › Cancel closes without changing the status', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes, all } = await openSupport(sharedPage);
  test.skip(all.length === 0, 'Org has no support requests');
  await page.clickSupportAction(all[0].description, 'Manage');
  await page.verifySupportModalTitle(L.manageModalTitle);

  await page.supportModal().locator('select').selectOption({ index: 0 });
  await page.supportModal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);
  expect(writes.filter(w => w.method() === 'PUT')).toHaveLength(0);
});

test('PSAC064 - Verify that Chat on an active request keeps Send disabled until a message is typed, then posts it (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes, all } = await openSupport(sharedPage);
  // Skip the cross-portal XPSR request: that suite closes it mid-run when both projects run together.
  const active = all.find(r => ['Open', 'InProgress'].includes(r.status) && !r.description?.startsWith('Cross-portal'));
  test.skip(!active, 'No open or in-progress request to chat on');
  await page.clickSupportAction(active!.description, 'Chat');
  await page.verifySupportModalTitle(L.chatModalTitle);

  const modal = page.supportModal();
  await expect(modal).toContainText(active!.description);
  const input = modal.getByPlaceholder(L.chatPlaceholder);
  const send = modal.getByRole('button', { name: L.chatSendButton });
  await expect(send).toBeDisabled();
  await input.fill('Automation chat message (mocked)');
  await expect(send).toBeEnabled();
  await send.click();

  await expect.poll(() => writes.filter(w => w.method() === 'POST' && /\/chats$/.test(new URL(w.url()).pathname)).length).toBe(1);
  const post = writes.find(w => w.method() === 'POST' && /\/chats$/.test(new URL(w.url()).pathname))!;
  expect(new URL(post.url()).pathname).toContain(`/support-requests/${active!.supportRequestId}/chats`);
  expect(post.postData()).toContain('Automation chat message (mocked)');
  expect(writes.some(w => new URL(w.url()).pathname.endsWith(`/support-requests/${active!.supportRequestId}/chats/read`))).toBe(true);
});

test('PSAC065 - Verify that Chat on a resolved request is read-only (no message box)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, all } = await openSupport(sharedPage);
  const done = all.find(r => ['Resolved', 'Closed', 'Declined'].includes(r.status));
  test.skip(!done, 'No resolved/closed/declined request');
  await page.clickSupportAction(done!.description, 'Chat');
  await page.verifySupportModalTitle(L.chatModalTitle);
  await expect(page.supportModal().getByPlaceholder(L.chatPlaceholder)).toHaveCount(0);
});

test('PSAC066 - Verify that History shows Event / By / When with a "Showing x–y of N" summary from the API', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, all } = await openSupport(sharedPage);
  test.skip(all.length === 0, 'Org has no support requests');
  const r = all[0];
  const history = sharedPage.waitForResponse(res => new URL(res.url()).pathname.endsWith(`/support-requests/${r.supportRequestId}/history`));
  await page.clickSupportAction(r.description, 'History');
  await page.verifySupportModalTitle(L.historyModalTitle);
  const body = (await (await history).json()).data;
  const total = body.totalCount ?? body.items?.length ?? body.length;

  const modal = page.supportModal();
  await expect(modal).toContainText(r.description);
  expect((await modal.locator('thead th').allTextContents()).map(t => t.trim())).toEqual(L.historyColumns);
  await expect(modal.getByText(new RegExp(`Showing 1.${Math.min(5, total)} of ${total}`))).toBeVisible();
});

test('PSAC067 - Verify that Assign to System Admin posts immediately with no confirmation and shows a toast (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes, all } = await openSupport(sharedPage);
  test.skip(all.length === 0, 'Org has no support requests');
  const r = all[0];
  await page.clickSupportAction(r.description, 'Assign to System Admin');

  await page.verifyToastContains(L.assignedToSystemAdminToast);
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);
  const post = writes.find(w => new URL(w.url()).pathname.endsWith(`/support-requests/${r.supportRequestId}/assign-to-system-admin`));
  expect(post?.method()).toBe('POST');
});
