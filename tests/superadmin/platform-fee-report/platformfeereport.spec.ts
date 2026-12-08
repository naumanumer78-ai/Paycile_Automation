import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { PlatformFeeReportPage, PartnerFee } from '../../../Pages/superadmin/platform-fee-report/PlatformFeeReportPage';
import { PlatformFeeReportLocators as L } from '../../../locators/superadmin/platform-fee-report/PlatformFeeReportLocators';
import config from '../../../config';
import fs from 'fs';

// Automated 2026-11-04. Uses Nauman Umer Property (the read-only org), which only has 3 real
// platform fees (October 2026). Card maths, paging, sorting, search, filters, columns and the
// CSV export run against a fixed mocked data set (FEES) so they don't depend on live data;
// PSFR012 checks the live October data against the API. The page makes no writes.
const ORG = config.superadminOrgs.readOnlyOrg;

const METHODS = ['CreditCard', 'DebitCard', 'ACH', 'Other'];
const STATUSES = ['Approved', 'Pending', 'Declined'];
// 25 fees, one per day from 2026-10-01, cycling through methods, statuses, labels and types.
const FEES: PartnerFee[] = Array.from({ length: 25 }, (_, i) => ({
  gatewayTransactionPartnerFeeId: 100 + i, organizationId: 9, paymentId: 500 + i, gatewayTransactionId: 600 + i, partnerFeeId: 10,
  customerEmail: `cust${String.fromCharCode(97 + i)}${i}@yopmail.com`, transactionId: `txn-${String(i).padStart(3, '0')}`,
  appliedFeeLabel: `Fee ${i % 3}`, appliedFeeType: i % 2 ? 'Percentage' : 'Fixed', appliedFeeAmount: i + 1,
  appliedPaymentMethodType: METHODS[i % 4], calculatedFeeAmount: i + 1, reportedFeeAmount: (i + 1) * 1.5,
  transactionStatus: STATUSES[i % 3], createdUtc: new Date(Date.UTC(2026, 9, 1 + i, 10, i, 0)).toISOString(),
}));

test.afterEach(async ({ sharedPage }) => {
  await new PlatformFeeReportPage(sharedPage).removeMocks();
});

async function openReport(sharedPage: any, rows?: PartnerFee[]) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new PlatformFeeReportPage(sharedPage);
  if (rows) await page.mockReport(rows);
  const data = await page.open();
  if (rows?.length) await page.tableRows().first().waitFor();
  return { page, data };
}

// ── Expected values ──────────────────────────────────────────────────────────

const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// "10/25/2026 03:24:00 PM" in local time.
const tableDate = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()} ${pad(d.getHours() % 12 || 12)}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
const sum = (fees: PartnerFee[]) => fees.reduce((s, f) => s + f.reportedFeeAmount, 0);
const byMethod = (fees: PartnerFee[], label: string) => fees.filter(f => f.appliedPaymentMethodType === L.methodLabels[label]);

function expectedTotalCard(fees: PartnerFee[]): Record<string, string> {
  const card: Record<string, string> = {};
  for (const label of Object.keys(L.methodLabels)) card[label] = money(sum(byMethod(fees, label)));
  card['Total'] = money(sum(fees));
  for (const s of L.statusLabels) card[s] = String(fees.filter(f => f.transactionStatus === s).length);
  return card;
}

function expectedAverageCard(fees: PartnerFee[]): Record<string, string> {
  const avg = (list: PartnerFee[]) => money(list.length ? sum(list) / list.length : 0);
  const card: Record<string, string> = {};
  for (const label of Object.keys(L.methodLabels)) card[label] = avg(byMethod(fees, label));
  card['Total'] = avg(fees);
  return card;
}

const toRow = (f: PartnerFee) => ({
  email: f.customerEmail, transactionId: f.transactionId, feeLabel: f.appliedFeeLabel, paymentMethod: f.appliedPaymentMethodType,
  feeType: f.appliedFeeType, feeAmount: money(f.reportedFeeAmount), status: f.transactionStatus, date: tableDate(f.createdUtc),
});
const newestFirst = (fees: PartnerFee[]) => [...fees].sort((a, b) => b.createdUtc.localeCompare(a.createdUtc));

// Quick range -> [start, end] as local dates. Weeks run Sunday to Saturday.
function quickRangeDates(name: string): [string, string] {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const shift = (d: Date, days: number) => { const x = new Date(d); x.setDate(x.getDate() + days); return x; };
  const sunday = shift(today, -today.getDay());
  switch (name) {
    case 'Today': return [isoDay(today), isoDay(today)];
    case 'Yesterday': return [isoDay(shift(today, -1)), isoDay(shift(today, -1))];
    case 'This Week': return [isoDay(sunday), isoDay(shift(sunday, 6))];
    case 'Last Week': return [isoDay(shift(sunday, -7)), isoDay(shift(sunday, -1))];
    case 'This Month': return [isoDay(new Date(today.getFullYear(), today.getMonth(), 1)), isoDay(new Date(today.getFullYear(), today.getMonth() + 1, 0))];
    default: return [isoDay(new Date(today.getFullYear(), today.getMonth() - 1, 1)), isoDay(new Date(today.getFullYear(), today.getMonth(), 0))];
  }
}

// ── Layout and date range ────────────────────────────────────────────────────

test('PSFR001 - Verify that the Platform Fee Report sidebar link opens the report with its title and breadcrumb', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage);
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
});

test('PSFR002 - Verify that the report opens on today\'s date with the six quick ranges, required date fields and no GO or Auto Refresh', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage);
  const today = isoDay(new Date());
  expect(await page.getDates()).toEqual({ start: today, end: today });
  for (const name of L.quickRanges) await expect(page.quickRange(name), name).toBeVisible();
  await expect(sharedPage.locator('label[for="startDate"]')).toHaveText('Start Date*');
  await expect(sharedPage.locator('label[for="endDate"]')).toHaveText('End Date*');
  await expect(page.goButton()).toHaveCount(0);
  await expect(page.autoRefreshSelect()).toHaveCount(0);
});

test('PSFR003 - Verify that each quick range fills the dates, highlights its button and reloads the report for that range', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, []);
  for (const name of L.quickRanges) {
    const [start, end] = quickRangeDates(name);
    const response = await page.clickQuickRange(name);
    expect(await page.getDates(), name).toEqual({ start, end });
    expect(new URL(response.url()).searchParams.get('FromUtc'), name).toBe(`${start}T00:00:00.000Z`);
    expect(new URL(response.url()).searchParams.get('ToUtc'), name).toMatch(new RegExp(`^${start === end ? start : '\\d{4}-\\d{2}-\\d{2}'}T`));
    await expect(page.quickRange(name), name).toHaveClass(/btn-primary/);
  }
});

test('PSFR004 - Verify that a manual date range reloads the report by itself, and each date limits the other', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, []);
  const response = await page.loadRange('2026-10-01', '2026-10-12');
  expect(new URL(response.url()).searchParams.get('FromUtc')).toBe('2026-10-01T00:00:00.000Z');
  await expect(sharedPage.locator(L.endDate)).toHaveAttribute('min', '2026-10-01');
  await expect(sharedPage.locator(L.startDate)).toHaveAttribute('max', '2026-10-12');
});

test('PSFR005 - Verify that an empty Start Date shows "Start date required" and does not reload the report', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, []);
  const requests = await page.reportRequestsDuring(async () => {
    await sharedPage.locator(L.startDate).fill('');
    await sharedPage.locator(L.startDate).blur();
  });
  expect(await page.getDateErrors()).toEqual([L.startRequiredError]);
  expect(requests).toHaveLength(0);
});

test('PSFR006 - Verify that an End Date before the Start Date does not reload the report', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, []);
  await page.loadRange('2026-10-20', '2026-10-25');
  const requests = await page.reportRequestsDuring(() => sharedPage.locator(L.endDate).fill('2026-10-05'));
  expect(requests).toHaveLength(0);
});

// Known bug (found 2026-11-04): FromUtc is the start date at UTC midnight, but ToUtc is the end
// date's LOCAL end of day converted to UTC (e.g. 18:59:59.999Z at UTC+5). The window is 5 hours
// short (or long, west of UTC), so fees near the end of the range are missed. The page's own
// gateway-transactions call uses 23:59:59.999Z. Only shows when the machine isn't on UTC.
test('PSFR007 - Verify that a one-day range asks for a full 24-hour window', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(new Date().getTimezoneOffset() !== 0, 'Known bug: ToUtc is the local end of day while FromUtc is UTC midnight');
  const { page } = await openReport(sharedPage, []);
  const response = await page.clickQuickRange('Yesterday');
  const params = new URL(response.url()).searchParams;
  const from = Date.parse(params.get('FromUtc')!);
  const to = Date.parse(params.get('ToUtc')!);
  expect(to - from).toBe(24 * 60 * 60 * 1000 - 1);
});

// Known bug (found 2026-12-04): a date changed while the report is still loading is ignored, so the page
// shows the new dates above the previous range's figures. The load is slowed to 2 s to make it repeatable.
test('PSFR024 - Verify that changing End Date while the report is loading still loads the range on screen', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: a date change made while the report is loading is ignored');
  const { page } = await openReport(sharedPage, []);
  await sharedPage.route(L.reportApiGlob, async route => {
    await new Promise(resolve => setTimeout(resolve, 2000));
    await route.fallback();
  });
  const requests = await page.reportRequestsDuring(async () => {
    await page.setDates('2026-10-01', '2026-10-31');
    await sharedPage.waitForTimeout(3000);
  });
  expect(await page.getDates()).toEqual({ start: '2026-10-01', end: '2026-10-31' });
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.some(url => page.isRange(url, '2026-10-01', '2026-10-31')), 'range on screen was requested').toBe(true);
});

// ── Summary cards ────────────────────────────────────────────────────────────

test('PSFR008 - Verify that Total Platform Fees sums the fee per payment method, the overall total and the status counts', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, FEES);
  expect(await page.getTotalCard()).toEqual(expectedTotalCard(FEES));
  await expect(sharedPage.getByText(L.totalCardNote)).toBeVisible();
});

test('PSFR009 - Verify that Average Platform Fees divides each method\'s total by its fee count, and $0.00 when a method has none', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const fees = FEES.filter(f => f.appliedPaymentMethodType !== 'Other');
  const { page } = await openReport(sharedPage, fees);
  const card = await page.getAverageCard();
  expect(card).toEqual(expectedAverageCard(fees));
  expect(card['Other']).toBe('$0.00');
  await expect(sharedPage.getByText(L.averageCardNote)).toBeVisible();
});

test('PSFR010 - Verify that a range with no fees shows zeroed cards and "No data found for the selected filters"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, []);
  // The cards show "-" placeholders until the (empty) report is applied; with no rows there is
  // nothing else to wait for, so poll the cards themselves.
  await expect.poll(() => page.getTotalCard(), { timeout: 30000 }).toEqual(expectedTotalCard([]));
  await expect.poll(() => page.getAverageCard(), { timeout: 30000 }).toEqual(expectedAverageCard([]));
  await expect(sharedPage.getByText(L.noDataText)).toBeVisible();
  await expect(sharedPage.locator('table')).toHaveCount(0);
});

test('PSFR011 - Verify that live October 2026 fees match the API in both cards and the table', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage);
  const fees = await page.reportData(await page.loadRange('2026-10-01', '2026-10-31'));
  test.skip(fees.length === 0, 'No platform fees in October 2026');

  expect(await page.getTotalCard()).toEqual(expectedTotalCard(fees));
  expect(await page.getAverageCard()).toEqual(expectedAverageCard(fees));
  expect(await page.getRows()).toEqual(newestFirst(fees).slice(0, L.pageSize).map(toRow));
});

// ── Table ────────────────────────────────────────────────────────────────────

test('PSFR012 - Verify that the table shows the eight columns and the first 10 fees, newest first, with "Showing 1 to 10 of N results"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, FEES);
  expect(await page.getHeaders()).toEqual(L.columns);
  expect(await page.getRows()).toEqual(newestFirst(FEES).slice(0, 10).map(toRow));
  await expect(page.resultsSummary()).toHaveText(`Showing 1 to 10 of ${FEES.length} results`);
});

test('PSFR013 - Verify that pagination moves between pages and First / Previous are disabled on page 1', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, FEES);
  const sorted = newestFirst(FEES).map(f => f.customerEmail);
  await expect(page.activePage()).toHaveText('1');
  await expect(page.pageItem(L.paginationFirst)).toHaveClass(/disabled/);
  await expect(page.pageItem(L.paginationPrevious)).toHaveClass(/disabled/);

  await page.pageLink('2').click();
  await expect(page.resultsSummary()).toHaveText(`Showing 11 to 20 of ${FEES.length} results`);
  expect(await page.getColumn(0)).toEqual(sorted.slice(10, 20));

  await page.pageLink(L.paginationLast).click();
  await expect(page.resultsSummary()).toHaveText(`Showing 21 to ${FEES.length} of ${FEES.length} results`);
  expect(await page.getColumn(0)).toEqual(sorted.slice(20));
  await expect(page.pageItem(L.paginationNext)).toHaveClass(/disabled/);

  await page.pageLink(L.paginationPrevious).click();
  await expect(page.activePage()).toHaveText('2');
  await page.pageLink(L.paginationFirst).click();
  await expect(page.activePage()).toHaveText('1');
});

// The header icons are checked separately in PSFR023 (known bug since 2026-11-18).
test('PSFR014 - Verify that every column sorts ascending then descending', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, FEES);
  const rows = FEES.map(toRow);
  const keys = ['email', 'transactionId', 'feeLabel', 'paymentMethod', 'feeType', 'feeAmount', 'status', 'date'] as const;
  const value = (f: PartnerFee, i: number) => i === 5 ? f.reportedFeeAmount : i === 7 ? Date.parse(f.createdUtc) : rows[FEES.indexOf(f)][keys[i]];
  const cmp = (a: any, b: any) => typeof a === 'number' ? a - b : String(a).localeCompare(String(b));

  for (const [i, name] of L.columns.entries()) {
    const asc = [...FEES].sort((a, b) => cmp(value(a, i), value(b, i))).slice(0, 10).map(f => toRow(f)[keys[i]]);
    const desc = [...FEES].sort((a, b) => cmp(value(b, i), value(a, i))).slice(0, 10).map(f => toRow(f)[keys[i]]);
    await page.sortBy(name);
    expect(await page.getColumn(i), `${name} ascending`).toEqual(asc);
    await page.sortBy(name);
    expect(await page.getColumn(i), `${name} descending`).toEqual(desc);
  }
});

// Known bug (found 2026-11-18, same report shell as Transaction Register TSPR031): the rows sort
// correctly (PSFR014) but the header keeps the neutral "sort" icon instead of sort-up / sort-down.
test('PSFR023 - Verify that the sort icon shows ascending then descending for the clicked column', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: sort icons stay on the neutral "sort" icon whatever the sort direction');
  const { page } = await openReport(sharedPage, FEES);
  for (const name of [L.columns[1], L.columns[5]]) {
    await page.sortBy(name);
    expect(await page.getSortIcon(name), `${name} ascending`).toContain(L.sortAsc);
    await page.sortBy(name);
    expect(await page.getSortIcon(name), `${name} descending`).toContain(L.sortDesc);
  }
});

test('PSFR015 - Verify that search narrows the table by customer email or transaction ID, and clearing it restores all rows', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, FEES);
  const target = FEES[7];

  await page.search(target.transactionId);
  expect(await page.getRows()).toEqual([toRow(target)]);
  await expect(page.resultsSummary()).toHaveText('Showing 1 to 1 of 1 results');

  await page.search(target.customerEmail);
  expect(await page.getRows()).toEqual([toRow(target)]);

  await page.search('zzz-no-such-fee');
  await expect(page.tableRows()).toHaveCount(0);

  await page.search('');
  await expect(page.resultsSummary()).toHaveText(`Showing 1 to 10 of ${FEES.length} results`);
});

// Documents current behavior: the summary cards always reflect the whole date range.
test('PSFR016 - Verify that the summary cards keep the full-range totals while the table is searched', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, FEES);
  await page.search(FEES[7].transactionId);
  await expect(page.tableRows()).toHaveCount(1);
  expect(await page.getTotalCard()).toEqual(expectedTotalCard(FEES));
});

// Filter and Show/Hide Columns use the shared report-shell panels, whose clicks intermittently
// crash the headed browser on this machine (see Transaction Register), hence the retries.
test.describe('Filter and Show/Hide Columns panels', () => {
  test.describe.configure({ retries: 2 });

  test('PSFR017 - Verify that the Filter panel offers Fee Label, Fee Type and Payment Method, with Value disabled until a field is chosen', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const { page } = await openReport(sharedPage, FEES);
    await page.openFilter();
    expect(await page.getOptions(page.filterFieldSelect())).toEqual([L.filterFieldPlaceholder, ...L.filterFields]);
    await expect(page.filterValueSelect()).toBeDisabled();

    const values: Record<string, string[]> = {
      'Fee Label': [...new Set(FEES.map(f => f.appliedFeeLabel))].sort(),
      'Fee Type': [...new Set(FEES.map(f => f.appliedFeeType))].sort(),
      'Payment Method': [...new Set(FEES.map(f => f.appliedPaymentMethodType))].sort(),
    };
    for (const field of L.filterFields) {
      await page.filterFieldSelect().selectOption({ label: field });
      await expect(page.filterValueSelect()).toBeEnabled();
      expect(await page.getOptions(page.filterValueSelect()), field).toEqual([L.filterValuePlaceholder, ...values[field]]);
    }
    await sharedPage.getByRole('button', { name: L.filterCancelButton, exact: true }).click();
  });

  test('PSFR018 - Verify that adding a filter shows a "Field: Value" chip, counts it on the Filter button and lists only matching fees', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const { page } = await openReport(sharedPage, FEES);
    const matching = newestFirst(FEES.filter(f => f.appliedPaymentMethodType === 'ACH'));
    await page.openFilter();
    await page.addFilter('Payment Method', 'ACH');

    await expect(page.filterChips()).toHaveCount(1);
    await expect(page.filterChips().first()).toHaveText(/Payment Method:\s*ACH/);
    await expect(sharedPage.getByRole('button', { name: /^Filter/ })).toContainText('1');
    await expect(page.resultsSummary()).toHaveText(`Showing 1 to ${matching.length} of ${matching.length} results`);
    expect(await page.getRows()).toEqual(matching.map(toRow));
  });

  test('PSFR019 - Verify that two filters combine, and "Clear all" removes them and restores every fee', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const { page } = await openReport(sharedPage, FEES);
    const matching = FEES.filter(f => f.appliedFeeLabel === 'Fee 0' && f.appliedFeeType === 'Fixed');
    await page.openFilter();
    await page.addFilter('Fee Label', 'Fee 0');
    if (!(await page.filterFieldSelect().isVisible())) await page.openFilter();
    await page.addFilter('Fee Type', 'Fixed');

    await expect(page.filterChips()).toHaveCount(2);
    await expect(page.resultsSummary()).toHaveText(`Showing 1 to ${matching.length} of ${matching.length} results`);

    await sharedPage.getByText(L.clearAllFilters, { exact: true }).click();
    await expect(page.filterChips()).toHaveCount(0);
    await expect(page.resultsSummary()).toHaveText(`Showing 1 to 10 of ${FEES.length} results`);
  });

  test('PSFR020 - Verify that Show/Hide Columns lists all eight columns checked, hides an unchecked column, and Reset restores it', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const { page } = await openReport(sharedPage, FEES);
    await page.openColumns();
    for (const name of L.columns) await expect(page.columnCheckbox(name), name).toBeChecked();

    await page.columnCheckbox('Transaction ID').uncheck();
    await expect.poll(() => page.getHeaders()).toEqual(L.columns.filter(c => c !== 'Transaction ID'));
    await sharedPage.getByText(L.columnResetLink, { exact: true }).click();
    await expect.poll(() => page.getHeaders()).toEqual(L.columns);
    await sharedPage.keyboard.press('Escape');
  });
});

// ── Export and auto refresh ──────────────────────────────────────────────────

test('PSFR021 - Verify that Export to CSV downloads every fee in the range with raw amounts and UTC timestamps', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, FEES);
  await page.pageLink('2').click();
  const download = sharedPage.waitForEvent('download');
  await sharedPage.getByRole('button', { name: L.exportButton }).click();
  const file = await download;
  const content = fs.readFileSync((await file.path())!, 'utf8');
  await file.delete();

  expect(file.suggestedFilename()).toBe(L.exportFileName(isoDay(new Date())));
  const lines = content.trim().split(/\r?\n/);
  expect(lines[0]).toBe(L.columns.map(c => `"${c}"`).join(','));
  // All fees, not just the page on screen, newest first.
  expect(lines.slice(1)).toEqual(newestFirst(FEES).map(f => [
    f.customerEmail, f.transactionId, f.appliedFeeLabel, f.appliedPaymentMethodType, f.appliedFeeType,
    String(f.reportedFeeAmount), f.transactionStatus, new Date(f.createdUtc).toISOString(),
  ].map(v => `"${v}"`).join(',')));
});
