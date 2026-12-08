import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { AuditLogsPage, AuditLog } from '../../../Pages/superadmin/audit-logs/AuditLogsPage';
import { AuditLogsLocators as L } from '../../../locators/superadmin/audit-logs/AuditLogsLocators';
import config from '../../../config';

// Audit Logs (/audit-logs). Written 2026-11-12. Read-only page (no writes exist), run on
// Nauman Umer Property, which has ~1,200 logs in the default month on dev. Live tests read
// real data; formatting / empty / error / details-diff cases use mocked responses.
// Logs contain real e-mails and IPs: assert on them, never print them.

const ORG = config.superadminOrgs.readOnlyOrg;
const F = L.filters;
const P = AuditLogsPage;

const log = (id: number, over: Partial<AuditLog> = {}): AuditLog => ({
  auditLogId: 990000 + id, organizationId: 9, accountId: null, userId: 13, userDisplayName: 'Mock User', userEmail: 'mock.user@yopmail.com',
  action: 'Request', module: null, entityType: 'Mock', entityId: null, entityPublicId: null, summary: `GET /api/v1/mock/${id} -> 200`,
  oldValues: null, newValues: null, changedProperties: null, valueDiff: null, isSuccess: true, statusCode: 200,
  responseMessage: 'Request completed successfully.', ipAddress: '10.0.0.1', userAgent: 'Chrome', userAgentRaw: 'Mozilla/5.0 Chrome',
  correlationId: null, source: 'Portal.Api', httpMethod: 'GET', requestPath: `/api/v1/mock/${id}`, severity: 'Information', metadata: null,
  createdUtc: new Date(Date.UTC(2026, 10, 10, 12, 0, 0) - id * 60000).toISOString(), ...over,
});

let orgReady = false;
async function setup(sharedPage: any): Promise<AuditLogsPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
    orgReady = true;
  }
  const page = new AuditLogsPage(sharedPage);
  await page.closeModals();
  return page;
}
const total = async (page: AuditLogsPage) => Number((await page.resultSummary().innerText()).match(/of (\d+) results/)?.[1] ?? NaN);
const defaultRange = () => {
  const today = new Date();
  const monthAgo = new Date(today);
  monthAgo.setMonth(monthAgo.getMonth() - 1);
  return { start: P.ymd(monthAgo), end: P.ymd(today) };
};

test.afterEach(async ({ sharedPage }) => {
  const page = new AuditLogsPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

// ── Layout and live list ─────────────────────────────────────────────────────

test('PSAUL001 - Verify that the page shows its title, breadcrumb, "Audit History", Filters (On), Per page and the 14 table columns', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(page.pageTitle()).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
  await expect(sharedPage.locator(L.root).getByRole('heading', { name: L.cardTitle })).toBeVisible();
  await expect(page.filtersButton()).toHaveText(/Filters\s*On/);
  expect(await page.optionTexts(page.pageSizeSelect())).toEqual(L.pageSizes);
  expect(await page.selectedText(page.pageSizeSelect())).toBe(L.defaultPageSize);
  expect(await page.getTableHeaders()).toEqual(L.columns);
});

test('PSAUL002 - Verify the default request: the last month (local midnight to end of today), request logs included, page 1 of 20, for the selected org', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const req = sharedPage.waitForRequest(r => new URL(r.url()).pathname === L.api.list);
  const { url } = await page.open();
  const range = defaultRange();
  const utc = P.rangeUtc(range.start, range.end);
  expect(url.searchParams.get('StartDateUtc')).toBe(utc.start);
  expect(url.searchParams.get('EndDateUtc')).toBe(utc.end);
  expect(url.searchParams.get('IncludeRequestLogs')).toBe('true');
  expect(url.searchParams.get('Page')).toBe('1');
  expect(url.searchParams.get('PageSize')).toBe('20');
  expect([...url.searchParams.keys()].sort()).toEqual(['EndDateUtc', 'IncludeRequestLogs', 'Page', 'PageSize', 'StartDateUtc']);
  expect((await req).headers()['x-organization-id']).toBeTruthy();
});

test('PSAUL003 - Verify that the rows (live) match the API: dashes for blanks, user as "name (email)", Info severity, local date-time, newest first', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const { items } = await page.open();
  test.skip(items.length === 0, 'No audit logs on this org this month');
  expect(await page.getRows()).toEqual(items.map(P.expectedRow));
  const times = items.map(i => Date.parse(i.createdUtc));
  expect(times).toEqual([...times].sort((a, b) => b - a));
});

test('PSAUL004 - Verify the "Showing x to y of N results" summary and the matching top and bottom pagers', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const { items, totalCount } = await page.open();
  test.skip(items.length === 0, 'No audit logs on this org this month');
  await expect(page.resultSummary()).toHaveText(`Showing 1 to ${items.length} of ${totalCount} results`);
  const pages = Math.ceil(totalCount / 20);
  expect(await page.pagerNumbers('top')).toEqual(Array.from({ length: Math.min(5, pages) }, (_, i) => String(i + 1)));
  expect(await page.pagerNumbers('bottom')).toEqual(await page.pagerNumbers('top'));
  await expect(page.pager('top').getByLabel('Previous', { exact: true })).toHaveAttribute('aria-disabled', 'true');
});

test('PSAUL005 - Verify that each Per page option reloads page 1 with that PageSize and shows that many rows', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const { totalCount } = await page.open();
  for (const size of ['10', '50', '100', '20']) {
    const { url, items } = await page.reloadingWith(() => page.pageSizeSelect().selectOption({ label: size }));
    expect(url.searchParams.get('PageSize'), size).toBe(size);
    expect(url.searchParams.get('Page'), size).toBe('1');
    expect(items.length, size).toBe(Math.min(Number(size), totalCount));
    await expect(page.rows(), size).toHaveCount(items.length);
    await expect(page.resultSummary()).toHaveText(`Showing ${items.length ? 1 : 0} to ${items.length} of ${totalCount} results`);
  }
});

test('PSAUL006 - Verify paging: page 2, Next, Last and First request the right Page and keep both pagers in sync', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const { totalCount } = await page.open();
  test.skip(totalCount <= 40, 'Needs more than 2 pages of logs');
  const last = Math.ceil(totalCount / 20);

  let r = await page.goToPage('2');
  expect(r.url.searchParams.get('Page')).toBe('2');
  await expect(page.resultSummary()).toHaveText(`Showing 21 to 40 of ${totalCount} results`);
  await expect(page.pager('bottom').locator('.page-item.active')).toHaveText(/2/);

  r = await page.goToPage('Next', 'bottom');
  expect(r.url.searchParams.get('Page')).toBe('3');
  await expect(page.pager('top').locator('.page-item.active')).toHaveText(/3/);

  r = await page.goToPage('Last');
  expect(r.url.searchParams.get('Page')).toBe(String(last));
  await expect(page.resultSummary()).toHaveText(`Showing ${(last - 1) * 20 + 1} to ${totalCount} of ${totalCount} results`);
  await expect(page.rows()).toHaveCount(totalCount - (last - 1) * 20);
  await expect(page.pager('top').getByLabel('Next', { exact: true })).toHaveAttribute('aria-disabled', 'true');

  r = await page.goToPage('First');
  expect(r.url.searchParams.get('Page')).toBe('1');
});

// ── Filters modal ────────────────────────────────────────────────────────────

test('PSAUL007 - Verify the Filters modal: labels, default values, option lists, search hint, Entity ID limit and buttons', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  await page.openFilters();
  const modal = page.modal();
  for (const label of F.labels) await expect(modal.locator('label', { hasText: new RegExp(`^\\s*${label.replace('/', '\\/')}\\s*$`) })).toBeVisible();
  await expect(modal.locator('label[for="auditIncludeRequestLogs"]')).toHaveText(/Include Request Logs/);

  const range = defaultRange();
  await expect(page.filter('startDate')).toHaveValue(range.start);
  await expect(page.filter('endDate')).toHaveValue(range.end);
  await expect(page.filter('startDate')).toHaveAttribute('max', range.end);
  await expect(page.filter('endDate')).toHaveAttribute('min', range.start);
  expect(await page.selectedText(page.filter('user'))).toBe(F.allUsers);
  expect((await page.optionTexts(page.filter('user'))).length).toBeGreaterThan(1);
  expect(await page.selectedText(page.filter('entityType'))).toBe(F.allEntityTypes);
  expect(await page.optionTexts(page.filter('action'))).toEqual(F.actionOptions);
  expect(await page.optionTexts(page.filter('module'))).toEqual(F.moduleOptions);
  expect(await page.optionTexts(page.filter('outcome'))).toEqual(F.outcomeOptions);
  expect(await page.optionTexts(page.filter('severity'))).toEqual(F.severityOptions);
  await expect(page.filter('entityId')).toHaveValue('');
  await expect(page.filter('entityId')).toHaveAttribute('maxlength', F.entityIdMaxLength);
  await expect(page.filter('search')).toHaveAttribute('placeholder', F.searchPlaceholder);
  await expect(modal.getByText(F.searchHint)).toBeVisible();
  await expect(page.filter('includeRequestLogs')).toBeChecked();
  expect((await modal.locator('.modal-footer button').allInnerTexts()).map(t => t.trim())).toEqual(F.buttons);
});

test('PSAUL008 - Verify that the date inputs bound each other: Start max follows End, End min follows Start', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  await page.openFilters();
  const today = new Date();
  const start = P.ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 10));
  const end = P.ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3));
  await page.filter('startDate').fill(start);
  await page.filter('endDate').fill(end);
  await expect(page.filter('startDate')).toHaveAttribute('max', end);
  await expect(page.filter('endDate')).toHaveAttribute('min', start);
});

test('PSAUL009 - Verify that unticking Include Request Logs sends IncludeRequestLogs=false and hides Request entries', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const { url, items } = await page.applyFresh(() => page.filter('includeRequestLogs').uncheck());
  expect(url.searchParams.get('IncludeRequestLogs')).toBe('false');
  expect(items.every(i => i.action !== 'Request')).toBe(true);
  expect(await page.columnValues('action')).not.toContain('Request');
});

test('PSAUL010 - Verify that the Action filter sends Action=Update and lists only Update entries', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const { url, items } = await page.applyFresh(() => page.filter('action').selectOption({ label: 'Update' }));
  expect(url.searchParams.get('Action')).toBe('Update');
  test.skip(items.length === 0, 'No Update logs this month');
  expect(new Set(await page.columnValues('action'))).toEqual(new Set(['Update']));
});

test('PSAUL011 - Verify that the Module filter sends the module key and lists only that module', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const { url, items } = await page.applyFresh(() => page.filter('module').selectOption({ label: 'Users' }));
  expect(url.searchParams.get('Module')).toBe('Users');
  test.skip(items.length === 0, 'No Users-module logs this month');
  expect(new Set(await page.columnValues('module'))).toEqual(new Set(['Users']));
});

test('PSAUL012 - Verify that the Entity Type filter sends EntityType and lists only that type', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const { items: first } = await page.open();
  const type = first.find(i => i.entityType)?.entityType;
  test.skip(!type, 'No typed logs this month');
  const { url } = await page.applyFresh(() => page.filter('entityType').selectOption({ label: type! }));
  expect(url.searchParams.get('EntityType')).toBe(type);
  expect(new Set(await page.columnValues('entityType'))).toEqual(new Set([type]));
});

test('PSAUL013 - Verify that the Entity ID filter sends EntityId and lists only entries for that ID', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const { items: first } = await page.applyFresh(() => page.filter('includeRequestLogs').uncheck());
  const id = first.find(i => i.entityId)?.entityId;
  test.skip(!id, 'No logs with an entity ID this month');
  const { url, items } = await page.applyFresh(() => page.filter('entityId').fill(id!));
  expect(url.searchParams.get('EntityId')).toBe(id);
  expect(items.length).toBeGreaterThan(0);
  expect(new Set(await page.columnValues('entityId'))).toEqual(new Set([id]));
});

test('PSAUL014 - Verify that Success / Failure sends IsSuccess=true / false and lists only that outcome', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  for (const [label, param, shown] of [['Failure', 'false', 'Failed'], ['Success', 'true', 'Success']] as const) {
    const { url, items } = await page.applyFresh(() => page.filter('outcome').selectOption({ label }));
    expect(url.searchParams.get('IsSuccess'), label).toBe(param);
    if (items.length) expect(new Set(await page.columnValues('status')), label).toEqual(new Set([shown]));
  }
});

test('PSAUL015 - Verify that the Organization User filter sends that user\'s UserId and lists only their entries', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  await page.openFilters();
  const users = (await page.optionTexts(page.filter('user'))).slice(1);
  await page.closeModals();
  test.skip(users.length === 0, 'Org has no users');
  // Prefer the superadmin account itself: it has activity on every org it opens.
  const pick = users.find(u => /^Nauman Umer$/i.test(u)) ?? users[0];
  const { url, items } = await page.applyFresh(() => page.filter('user').selectOption({ label: pick }));
  const userId = url.searchParams.get('UserId');
  expect(userId).toMatch(/^\d+$/);
  expect(items.every(i => String(i.userId) === userId)).toBe(true);
});

test('PSAUL016 - Verify that Search Text is trimmed, sent as Search, and every result mentions it in summary, entity type or path', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const { url, items } = await page.applyFresh(() => page.filter('search').fill('   terms   '));
  expect(url.searchParams.get('Search')).toBe('terms');
  test.skip(items.length === 0, 'No logs mention "terms" this month');
  for (const i of items) expect(`${i.summary} ${i.entityType} ${i.requestPath}`.toLowerCase(), String(i.auditLogId)).toContain('terms');
});

test('PSAUL017 - Verify that a search with no match shows "No audit logs found for this period." with no rows or pager', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const { totalCount } = await page.applyFresh(() => page.filter('search').fill('zzqq-no-such-audit-log'));
  expect(totalCount).toBe(0);
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
  await expect(page.rows()).toHaveCount(0);
  await expect(sharedPage.locator(L.pager)).toHaveCount(0);
});

test('PSAUL018 - Verify that a custom date range is sent as local-midnight UTC bounds and every row falls inside it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const today = new Date();
  const start = P.ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7));
  const end = P.ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1));
  const { url, items } = await page.applyFresh(async () => {
    await page.filter('startDate').fill(start);
    await page.filter('endDate').fill(end);
  });
  const utc = P.rangeUtc(start, end);
  expect(url.searchParams.get('StartDateUtc')).toBe(utc.start);
  expect(url.searchParams.get('EndDateUtc')).toBe(utc.end);
  for (const i of items) {
    const t = Date.parse(i.createdUtc);
    expect(t >= Date.parse(utc.start) && t <= Date.parse(utc.end), i.createdUtc).toBe(true);
  }
});

test('PSAUL019 - Verify that clearing both dates drops the date bounds and the Filters "On" badge', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const first = await page.open();
  const { url, totalCount } = await page.applyFresh(async () => {
    await page.filter('startDate').fill('');
    await page.filter('endDate').fill('');
  });
  expect(url.searchParams.has('StartDateUtc')).toBe(false);
  expect(url.searchParams.has('EndDateUtc')).toBe(false);
  expect(totalCount).toBeGreaterThanOrEqual(first.totalCount);
  await expect(page.filtersButton()).toHaveText(/^\s*Filters\s*$/);
});

test('PSAUL020 - Verify that Clear All resets every filter to its default, reloads at once and closes the modal', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const first = await page.open();
  await page.applyFresh(async () => {
    await page.filter('action').selectOption({ label: 'Create' });
    await page.filter('search').fill('terms');
    await page.filter('includeRequestLogs').uncheck();
  });
  await page.openFilters();
  const { url } = await page.reloadingWith(() => page.modal().getByRole('button', { name: 'Clear All' }).click());
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect([...url.searchParams.entries()].sort()).toEqual([...first.url.searchParams.entries()].sort());

  await page.openFilters();
  expect(await page.selectedText(page.filter('action'))).toBe('All actions');
  await expect(page.filter('search')).toHaveValue('');
  await expect(page.filter('includeRequestLogs')).toBeChecked();
});

// Opens Filters on a freshly reset page, edits two fields, closes the modal the given way,
// and returns how many list loads that caused.
async function editAndClose(sharedPage: any, page: AuditLogsPage, close: 'Cancel' | 'X'): Promise<number> {
  await page.open();
  await page.openFilters();
  await page.reloadingWith(() => page.modal().getByRole('button', { name: 'Clear All' }).click());
  let loads = 0;
  const listener = (r: any) => { if (new URL(r.url()).pathname === L.api.list) loads++; };
  sharedPage.on('request', listener);
  await page.openFilters();
  await page.filter('action').selectOption({ label: 'Delete' });
  await page.filter('search').fill('discard me');
  if (close === 'Cancel') await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  else await page.modal().locator('.btn-close').click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  await sharedPage.waitForTimeout(800);
  sharedPage.off('request', listener);
  return loads;
}

test('PSAUL021 - Verify that Cancel closes the modal without reloading and discards the unapplied edits', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known bug: Cancel doesn't reload (correct) but keeps the edits, so reopening Filters
  // shows "Delete" / "discard me" while the list is still unfiltered.
  test.fail();
  const page = await setup(sharedPage);
  expect(await editAndClose(sharedPage, page, 'Cancel')).toBe(0);
  await page.openFilters();
  expect(await page.selectedText(page.filter('action'))).toBe('All actions');
  await expect(page.filter('search')).toHaveValue('', { timeout: 5000 });
});

test('PSAUL036 - Verify that the X closes the Filters modal without reloading the list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  expect(await editAndClose(sharedPage, page, 'X')).toBe(0);
  await expect(page.filtersButton()).toBeVisible();
});

test('PSAUL022 - Verify that applying a filter from page 2 goes back to page 1', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const { totalCount } = await page.open();
  test.skip(totalCount <= 20, 'Needs a second page');
  await page.goToPage('2');
  await page.openFilters();
  await page.filter('outcome').selectOption({ label: 'Success' });
  const { url } = await page.applyFilters();
  expect(url.searchParams.get('Page')).toBe('1');
  await expect(page.pager().locator('.page-item.active')).toHaveText(/1/);
});

// ── Details ──────────────────────────────────────────────────────────────────

test('PSAUL023 - Verify that View on a Create entry (live) shows "Create - {type}", the summary and one Property / Old / New row per new value', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const { items } = await page.applyFresh(() => page.filter('action').selectOption({ label: 'Create' }));
  const entry = items.find(i => i.entityType);
  test.skip(!entry, 'No Create logs this month');

  const detail = sharedPage.waitForResponse(r => new URL(r.url()).pathname === L.api.detail(entry!.auditLogId));
  await page.openDetails(page.rowFor(entry!));
  const full = (await (await detail).json()).data as AuditLog;
  const modal = page.modal();
  await expect(modal.locator('.modal-title')).toHaveText(`Create - ${entry!.entityType}`);
  await expect(modal.locator('.modal-body > .mb-3').first()).toHaveText(`Summary: ${entry!.summary}`);
  expect((await modal.locator('thead th').allTextContents()).map(t => t.trim())).toEqual(L.details.columns);

  const keys = Object.keys(full.newValues ?? {});
  const rows = await page.detailRows();
  expect(rows.map(r => r.property).sort()).toEqual(keys.map(P.propertyLabel).sort());
  expect(rows.every(r => r.old === '-')).toBe(true);
  for (const key of full.changedProperties ?? []) {
    expect(rows.find(r => r.property === P.propertyLabel(key))?.changed, key).toBe(true);
  }
  await modal.locator('.modal-footer').getByRole('button', { name: 'Close' }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
});

test('PSAUL024 - Verify that a Request entry (live) shows "Request - {type}", the summary and the response message, with no value table; clicking the row also opens it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const { items } = await page.applyFresh(() => page.filter('action').selectOption({ label: 'Request' }));
  const entry = items.find(i => i.responseMessage && i.entityType);
  test.skip(!entry, 'No request logs this month');

  await page.rowFor(entry!).locator('td').nth(2).click();
  const modal = page.modal();
  await expect(modal.locator('.modal-title')).toHaveText(`Request - ${entry!.entityType}`);
  await expect(modal.getByText(`Summary: ${entry!.summary}`)).toBeVisible();
  await expect(modal.locator('.alert')).toHaveText(`Response Message: ${entry!.responseMessage}`);
  await expect(modal.locator('table')).toHaveCount(0);
  await modal.locator('.btn-close').click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
});

test('PSAUL025 - Verify the Update diff (mocked): old vs new values, "-" for null, Yes/No for booleans, local dates, and only differing rows highlighted', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const entry = log(1, {
    action: 'Update', module: 'Users', entityType: 'User', entityId: '42', summary: 'Update User #42', httpMethod: 'PUT', requestPath: '/api/v1/users/42',
    oldValues: { DisplayName: 'Old Name', IsActive: true, LastLoginUtc: null, LoginCount: 3 },
    newValues: { DisplayName: 'New Name', IsActive: false, LastLoginUtc: '2026-11-01T10:15:30Z', LoginCount: 3 },
    changedProperties: ['DisplayName', 'IsActive', 'LastLoginUtc'],
  });
  await page.mockList([entry]);
  await page.mockDetail(entry);
  await page.open();
  await page.openDetails(page.rowFor(entry));
  await expect(page.modal().locator('.modal-title')).toHaveText('Update - User');
  expect(await page.detailRows()).toEqual([
    { property: 'Display Name', old: 'Old Name', new: 'New Name', changed: true },
    { property: 'Is Active', old: 'Yes', new: 'No', changed: true },
    { property: 'Last Login Utc', old: '-', new: P.dateTime('2026-11-01T10:15:30Z'), changed: true },
    { property: 'Login Count', old: '3', new: '3', changed: false },
  ]);
});

test('PSAUL026 - Verify that if the details call fails (mocked 404) the modal still shows the entry from the list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const entry = log(1, { action: 'Request', entityType: 'Mock', responseMessage: 'Request failed with status 500.', isSuccess: false, severity: 'Warning' });
  await page.mockList([entry]);
  await sharedPage.route((url: URL) => url.pathname === L.api.detail(entry.auditLogId), (route: any) =>
    route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false, statusCode: 404, data: null, error: 'Audit log not found' }) }));
  await page.open();
  await page.openDetails(page.rowFor(entry));
  await expect(page.modal().locator('.modal-title')).toHaveText('Request - Mock');
  await expect(page.modal().getByText(`Summary: ${entry.summary}`)).toBeVisible();
  await expect(page.modal().locator('.alert')).toHaveText(`Response Message: ${entry.responseMessage}`);
});

// ── Mocked list states ───────────────────────────────────────────────────────

test('PSAUL027 - Verify row formatting edge cases (mocked): blanks as "-", user "User #id" / e-mail only / "-", Critical / Warning severity, Failed badge', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const items = [
    log(1, { module: null, entityType: null, entityId: null, httpMethod: null, requestPath: null, ipAddress: null, userAgent: null, userDisplayName: null, userEmail: null, summary: 'System job ran', action: 'Other' }),
    log(2, { userDisplayName: null, userEmail: 'only.email@yopmail.com', severity: 'Critical', isSuccess: false, statusCode: 500 }),
    log(3, { module: 'Gateways', entityType: 'Gateway', entityId: '7', action: 'Update', severity: 'Warning', userDisplayName: 'same@yopmail.com', userEmail: 'same@yopmail.com' }),
    log(4, { userId: null, userDisplayName: null, userEmail: null }),
  ];
  await page.mockList(items);
  await page.open();
  expect(await page.getRows()).toEqual(items.map(P.expectedRow));
  await expect(page.rows().nth(1).locator('td').nth(6).locator('.badge')).toHaveClass(/bg-danger/);
  await expect(page.rows().nth(2).locator('td').nth(6).locator('.badge')).toHaveClass(/bg-success/);
  await expect(page.rows().nth(0).locator('td').nth(8)).toHaveText('-');
});

test('PSAUL028 - Verify the empty state (mocked): "No audit logs found for this period.", no summary, no pager', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList([]);
  await page.open();
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
  await expect(page.rows()).toHaveCount(0);
  await expect(sharedPage.locator(L.pager)).toHaveCount(0);
  await expect(sharedPage.locator(L.resultSummary)).toHaveCount(0);
});

test('PSAUL029 - Verify that a failed load (mocked 500) toasts "An error occurred while fetching audit logs." and shows no rows', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockListError(500);
  await page.open();
  await page.verifyToastContains(L.loadErrorToast);
  await expect(page.rows()).toHaveCount(0);
});

test('PSAUL030 - Verify that 23 mocked entries page as 20 + 3 with a 2-page pager', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList(Array.from({ length: 23 }, (_, i) => log(i + 1)));
  await page.open();
  await expect(page.rows()).toHaveCount(20);
  expect(await page.pagerNumbers()).toEqual(['1', '2']);
  await expect(page.resultSummary()).toHaveText('Showing 1 to 20 of 23 results');
  const { url } = await page.goToPage('2');
  expect(url.searchParams.get('Page')).toBe('2');
  await expect(page.rows()).toHaveCount(3);
  await expect(page.resultSummary()).toHaveText('Showing 21 to 23 of 23 results');
});

// ── Scope and load ───────────────────────────────────────────────────────────

test('PSAUL031 - Verify that the logs follow the organization picked in the header (live)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const orgOf = async () => {
    const req = sharedPage.waitForRequest(r => new URL(r.url()).pathname === L.api.list);
    const { items } = await page.open();
    return { header: (await req).headers()['x-organization-id'], items };
  };
  const first = await orgOf();
  try {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.writableOrg);
    const second = await orgOf();
    expect(second.header).toBeTruthy();
    expect(second.header).not.toBe(first.header);
    for (const [r, h] of [[first, first.header], [second, second.header]] as const) {
      expect(r.items.filter(i => i.organizationId !== null).every(i => String(i.organizationId) === h)).toBe(true);
    }
  } finally {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  }
});

test('PSAUL032 - Verify that opening /audit-logs by URL loads the default list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // The breadcrumb title is intermittently "" after a URL hard load (seen 2026-11-12, as on
  // Support Requests / PSAC011), so it is not asserted here.
  const page = await setup(sharedPage);
  const { url } = await page.openByUrl();
  expect(url.searchParams.get('Page')).toBe('1');
  expect(url.searchParams.get('PageSize')).toBe('20');
  await expect(page.rows().first().or(sharedPage.getByText(L.emptyText))).toBeVisible();
  await expect(sharedPage.locator(L.root).getByRole('heading', { name: L.cardTitle })).toBeVisible();
});

// ── Known bugs ───────────────────────────────────────────────────────────────

test('PSAUL033 - Verify that the Severity filter counts every matching log, not just the rows already on screen', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known bug: Severity is never sent to the API. The page filters the 20 rows it already
  // has and reports "Showing 1 to n of n" (2026-11-12: 6 of 6, while the first 100 logs
  // alone held 28 warnings).
  test.fail();
  const page = await setup(sharedPage);
  await page.open();
  const { items: hundred } = await page.reloadingWith(() => page.pageSizeSelect().selectOption({ label: '100' }));
  const warnings = hundred.filter(i => i.severity === 'Warning').length;
  await page.reloadingWith(() => page.pageSizeSelect().selectOption({ label: '20' }));
  test.skip(warnings <= 20, 'Needs more than 20 warnings in the latest 100 logs to show the bug');

  await page.applyFresh(() => page.filter('severity').selectOption({ label: 'Warning' }));
  await expect.poll(() => total(page), { timeout: 10000 }).toBeGreaterThanOrEqual(warnings);
});

test('PSAUL034 - Verify that Entity Type offers every entity type in the period, not only the types on pages already viewed', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known bug: the Entity Type list is built from the rows loaded so far. On a fresh load
  // it only has the types on the first 20 rows (7 on 2026-11-12), so e.g. "TermsVersion"
  // can't be picked until a page containing it has been viewed.
  test.fail();
  const page = await setup(sharedPage);
  await page.openByUrl();
  await page.openFilters();
  const offered = (await page.optionTexts(page.filter('entityType'))).slice(1);
  await page.closeModals();
  const { items } = await page.reloadingWith(() => page.pageSizeSelect().selectOption({ label: '100' }));
  const inPeriod = [...new Set(items.map(i => i.entityType).filter((t): t is string => !!t))];
  test.skip(inPeriod.every(t => offered.includes(t)), 'The latest 100 logs only use types from the first page');
  expect(offered.sort()).toEqual(expect.arrayContaining(inPeriod.sort()));
});

test('PSAUL035 - Verify that a request to /api/v1/hangfire-access is logged with Entity Type "Hangfire-access"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known bug (API): the entity type is derived from the path and "access" loses its "ss",
  // so these rows show "Hangfire-acce".
  test.fail();
  const page = await setup(sharedPage);
  await page.open();
  const { items } = await page.applyFresh(async () => {
    await page.filter('startDate').fill('');
    await page.filter('endDate').fill('');
    await page.filter('search').fill('/api/v1/hangfire-access');
  });
  const hits = items.filter(i => i.requestPath === '/api/v1/hangfire-access');
  test.skip(hits.length === 0, 'No hangfire-access request logs on this org');
  for (const h of hits) expect(h.entityType?.toLowerCase()).toBe('hangfire-access');
});
