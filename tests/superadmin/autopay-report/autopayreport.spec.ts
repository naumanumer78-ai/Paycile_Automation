import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { AutopayReportPage, AutopayAttempt, AutopayAttemptDetail, AutopayOutcome, AutopaySummary, MockReply } from '../../../Pages/superadmin/autopay-report/AutopayReportPage';
import { AutopayReportLocators as L } from '../../../locators/superadmin/autopay-report/AutopayReportLocators';
import config from '../../../config';

// Automated 2026-11-06. The page is read-only: GET /payments/autopay-attempts (paged, filtered and
// searched on the server) and GET /payments/autopay-attempts/{id} for the detail modal.
// Dev has no auto-pay attempts for any range (Nauman Umer Property: 0 everywhere, even "Autopay
// Enabled"), so every data test answers both GETs from ATTEMPTS below; PSAR010 is the live check.
const ORG = config.superadminOrgs.readOnlyOrg;

const OUTCOMES: AutopayOutcome[] = ['Succeeded', 'Failed', 'Skipped', 'Disabled'];
const MESSAGES: Record<AutopayOutcome, [string | null, string | null, boolean | null]> = {
  Succeeded: [null, null, null],
  Failed: ['card_declined', 'Card was declined by the issuer.', true],
  Skipped: [null, 'Invoice already paid.', null],
  Disabled: ['max_retries', 'Autopay disabled after 3 failed attempts.', false],
};
const at = (i: number, o: Partial<AutopayAttempt> = {}): AutopayAttempt => {
  const outcome = OUTCOMES[i % 4];
  const [failureCode, failureMessage, isRetryable] = MESSAGES[outcome];
  return {
    autopayAttemptId: 900 + i, customerPaymentScheduleId: 300 + (i % 9), createdUtc: new Date(Date.UTC(2026, 9, 24 - i, 14, i, 5)).toISOString(),
    customerDisplayName: `Customer ${String.fromCharCode(65 + i)}`, accountName: `Unit ${100 + i}`, invoiceNumber: `INV-${5000 + i}`,
    amount: 100 + i * 10.25, outcome, attemptNumber: 1 + (i % 3), failureCode, failureMessage, isRetryable,
    paymentId: outcome === 'Succeeded' ? 7000 + i : null, ...o,
  };
};
// 23 attempts, newest first (3 pages); the last one has no customer, account or invoice.
const ATTEMPTS: AutopayAttempt[] = [...Array.from({ length: 22 }, (_, i) => at(i)), at(22, { customerDisplayName: null, accountName: null, invoiceNumber: null })];
const SUMMARY: AutopaySummary = { enabledSchedulesCount: 9, succeededCount: 6, failedCount: 6, skippedCount: 6, disabledCount: 5, totalAmountSucceeded: 1234.5 };

// Full detail of a failed card attempt, and of an ACH one.
const FAILED = ATTEMPTS[1];
const FAILED_DETAIL: AutopayAttemptDetail = {
  ...FAILED,
  invoice: { invoiceNumber: FAILED.invoiceNumber, status: 'Overdue', invoiceDateUtc: '2026-10-01T12:00:00Z', dueDateUtc: '2026-10-15T12:00:00Z',
    subtotal: 1100, adjustedAmount: 1050, amountPaid: 200, balanceDue: 850, memo: 'October rent' },
  paymentInstrument: { isAch: false, cardType: 'Visa', cardLast4: '4242', cardholderName: 'Pat Doe', billingAddress: '1 Main St', billingAddress2: 'Suite 4',
    billingCity: 'Austin', billingState: 'TX', billingPostalCode: '73301', billingCountry: 'US', billingEmail: 'pat@yopmail.com' },
  charges: [{ description: 'Rent', totalAmount: 1000, amountPaid: 200 }, { description: 'Parking', totalAmount: 50, amountPaid: 0 }],
};
const ACH = ATTEMPTS[0];
const ACH_DETAIL: AutopayAttemptDetail = { ...ACH, paymentInstrument: { isAch: true, cardLast4: '6789', cardholderName: 'Lee Smith' } };

// ── Mock server ──────────────────────────────────────────────────────────────

// Filters by Outcome and Search, pages by Page/PageSize, and always returns `summary`.
function listOf(rows: AutopayAttempt[], summary: AutopaySummary = SUMMARY) {
  return (p: URLSearchParams): MockReply => {
    const term = p.get('Search')?.toLowerCase();
    const matching = rows.filter(a => (!p.get('Outcome') || a.outcome === p.get('Outcome'))
      && (!term || [a.customerDisplayName, a.invoiceNumber, a.failureMessage].some(v => v?.toLowerCase().includes(term))));
    const page = Number(p.get('Page') ?? 1), size = Number(p.get('PageSize') ?? 10);
    return { data: { items: matching.slice((page - 1) * size, page * size), totalCount: matching.length, page, pageSize: size, summary } };
  };
}
const EMPTY_SUMMARY: AutopaySummary = { enabledSchedulesCount: 0, succeededCount: 0, failedCount: 0, skippedCount: 0, disabledCount: 0, totalAmountSucceeded: 0 };
const details: Record<number, AutopayAttemptDetail> = { [FAILED.autopayAttemptId!]: FAILED_DETAIL, [ACH.autopayAttemptId!]: ACH_DETAIL };
const detailOf = (id: number): MockReply => ({ data: details[id] ?? ATTEMPTS.find(a => a.autopayAttemptId === id) });

test.afterEach(async ({ sharedPage }) => {
  await new AutopayReportPage(sharedPage).removeMocks();
});

async function openReport(sharedPage: any, list?: (p: URLSearchParams) => MockReply, detail: (id: number) => MockReply = detailOf) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new AutopayReportPage(sharedPage);
  if (list) await page.mockApi(list, detail);
  const response = await page.open();
  return { page, response };
}

// ── Expected values ──────────────────────────────────────────────────────────

const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Angular "medium" date, local time: "Oct 24, 2026, 7:00:05 PM".
const medium = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' }).replace(/\s+/g, ' ');
const mediumDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const toRow = (a: AutopayAttempt) => ({
  date: medium(a.createdUtc), customer: a.customerDisplayName ?? '-', account: a.accountName ?? '-', invoice: a.invoiceNumber ?? '-',
  amount: money(a.amount), outcome: a.outcome, attempt: String(a.attemptNumber), failureCode: a.failureCode ?? '-', message: a.failureMessage ?? '-',
});
const expectedCards = (s: AutopaySummary) => ({
  'Autopay Enabled': String(s.enabledSchedulesCount), 'Succeeded': String(s.succeededCount), 'Failed': String(s.failedCount),
  'Skipped': String(s.skippedCount), 'Disabled': String(s.disabledCount), 'Success Amount': money(s.totalAmountSucceeded),
});
const params = (r: { url(): string }) => Object.fromEntries(new URL(r.url()).searchParams);

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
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
const fullDays = (start: string, end: string) => ({ FromUtc: `${start}T00:00:00.000Z`, ToUtc: `${end}T23:59:59.999Z` });

// ── Layout, dates and outcome ────────────────────────────────────────────────

test('PSAR001 - Verify that the Autopay Report sidebar link opens the report with its title and breadcrumb', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage);
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
});

test('PSAR002 - Verify that the report opens on today, highlighted, with "All outcomes", and asks for today\'s full UTC day, page 1 of 10', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, response } = await openReport(sharedPage, listOf([], EMPTY_SUMMARY));
  const today = isoDay(new Date());
  expect(await page.getDates()).toEqual({ start: today, end: today });
  await expect(page.quickRange('Today')).toHaveClass(/btn-primary/);
  await expect(sharedPage.locator(`label[for="${L.startDate.slice(1)}"]`)).toHaveText('Start Date*');
  await expect(sharedPage.locator(`label[for="${L.endDate.slice(1)}"]`)).toHaveText('End Date*');
  // Outcome is a dropdown (toggle button + menu) since 2026-12-15.
  expect(await page.getOutcomeOptions()).toEqual(L.outcomeOptions);
  await expect(page.outcomeSelect()).toHaveText('All outcomes');
  await expect(page.outcomeMenuItems().and(sharedPage.locator('.active'))).toHaveText('All outcomes');
  await expect(page.searchInput()).toBeVisible();
  // No Outcome or Search parameter for "All outcomes" and an empty search.
  expect(params(response)).toEqual({ ...fullDays(today, today), Page: '1', PageSize: '10' });
});

test('PSAR003 - Verify that each quick range fills the dates, highlights its button and requests that full UTC range', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf([], EMPTY_SUMMARY));
  for (const name of L.quickRanges) {
    const [start, end] = quickRangeDates(name);
    const response = await page.clickQuickRange(name);
    expect(await page.getDates(), name).toEqual({ start, end });
    expect(params(response), name).toMatchObject(fullDays(start, end));
    await expect(page.quickRange(name), name).toHaveClass(/btn-primary/);
    for (const other of L.quickRanges.filter(n => n !== name)) await expect(page.quickRange(other)).toHaveClass(/btn-outline-secondary/);
  }
});

test('PSAR004 - Verify that changing a date reloads straight away, un-highlights the quick range, and each date limits the other', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf([], EMPTY_SUMMARY));
  await page.clickQuickRange('This Month');
  const [, end] = quickRangeDates('This Month');
  const response = await page.setDateAndWait('start', '2026-10-01');
  expect(params(response)).toMatchObject(fullDays('2026-10-01', end));
  for (const name of L.quickRanges) await expect(page.quickRange(name), name).toHaveClass(/btn-outline-secondary/);
  await expect(sharedPage.locator(L.endDate)).toHaveAttribute('min', '2026-10-01');
  await expect(sharedPage.locator(L.startDate)).toHaveAttribute('max', end);
});

test('PSAR005 - Verify that clearing a date shows "<Date> is required", sends no request and disables Outcome', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf([], EMPTY_SUMMARY));
  for (const [which, error] of [['start', L.startRequiredError], ['end', L.endRequiredError]] as const) {
    const before = page.requests.length;
    await page.setDate(which, '');
    await expect.poll(() => page.getDateErrors(), which).toEqual([error]);
    await expect(page.outcomeSelect(), which).toBeDisabled();
    await page.waitForTime(1000);
    expect(page.requests.length, which).toBe(before);
    await page.clickQuickRange('Today');
    await expect(page.outcomeSelect()).toBeEnabled();
  }
});

// Known bug (found 2026-11-06): only empty dates are checked (areDatesValid), so a typed Start Date
// after the End Date is requested as-is and shown as "No auto-pay matches the selected filters."
test('PSAR006 - Verify that a Start Date after the End Date is rejected instead of requested', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: an inverted date range is sent to the API');
  const { page } = await openReport(sharedPage, listOf([], EMPTY_SUMMARY));
  await page.setDateAndWait('start', '2026-10-01');
  await page.setDateAndWait('end', '2026-10-05');
  const before = page.requests.length;
  await page.setDate('start', '2026-10-20');
  await page.waitForTime(1500);
  expect(page.requests.slice(before).map(u => u.searchParams.get('FromUtc'))).not.toContain('2026-10-20T00:00:00.000Z');
});

// ── Cards and states ─────────────────────────────────────────────────────────

test('PSAR007 - Verify that the six cards show the API\'s summary, coloured by meaning', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  expect(await page.getCards()).toEqual(expectedCards(SUMMARY));
  for (const [label, cls] of Object.entries(L.cardValueClass)) await expect(page.cardValue(label), label).toHaveClass(new RegExp(cls));
});

test('PSAR008 - Verify that a range with no attempts shows zeroed cards and "No auto-pay matches the selected filters." with no table', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf([], EMPTY_SUMMARY));
  expect(await page.getCards()).toEqual(expectedCards(EMPTY_SUMMARY));
  await expect(sharedPage.getByText(L.noDataText)).toBeVisible();
  await expect(sharedPage.locator(`${L.root} table`)).toHaveCount(0);
  await expect(page.resultsSummary()).toHaveCount(0);
});

test('PSAR009 - Verify that a failed load shows the API\'s error in a toast, or "Failed to load the auto-pay report." without one', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, () => ({ status: 422, error: 'No active payment gateway is configured for this organization.' }));
  await page.verifyToastContains('No active payment gateway is configured for this organization.');
  await expect(sharedPage.getByText(L.noDataText)).toHaveCount(0);
  await page.removeMocks();

  await page.mockApi(() => ({ status: 500 }));
  await page.clickQuickRange('Yesterday');
  await page.verifyToastContains(L.reportErrorFallback);
});

test('PSAR010 - Verify that the live report for this org shows the API\'s summary and rows for Last Month', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage);
  const response = await page.clickQuickRange('Last Month');
  const data = (await response.json()).data;
  expect(await page.getCards()).toEqual(expectedCards(data.summary));
  if (data.totalCount === 0) {
    await expect(sharedPage.getByText(L.noDataText)).toBeVisible();
  } else {
    expect(await page.getRows()).toEqual(data.items.map(toRow));
    await expect(page.resultsSummary()).toHaveText(L.resultsSummary(1, Math.min(10, data.totalCount), data.totalCount));
  }
});

// Known bug (found 2026-11-06): on a failed load the page only shows a toast and keeps the previous
// range's rows, "Showing" line and cards, now under the new dates.
test('PSAR011 - Verify that a failed reload doesn\'t keep showing the previous range\'s attempts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: the previous range\'s data stays on screen after a failed load');
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await expect(page.tableRows()).toHaveCount(10);
  await page.removeMocks();
  await page.mockApi(() => ({ status: 500, error: 'Gateway timeout.' }));
  await page.clickQuickRange('Last Month');
  await page.verifyToastContains('Gateway timeout.');
  await expect(page.tableRows()).toHaveCount(0);
  expect(await page.getCards()).not.toEqual(expectedCards(SUMMARY));
});

// ── Table ────────────────────────────────────────────────────────────────────

test('PSAR012 - Verify that the table shows the nine columns and the first page as returned, formatted, with "Showing 1 to 10 of N Records"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  expect(await page.getHeaders()).toEqual(L.columns);
  expect(await page.getRows()).toEqual(ATTEMPTS.slice(0, 10).map(toRow));
  await expect(page.resultsSummary()).toHaveText(L.resultsSummary(1, 10, ATTEMPTS.length));
});

test('PSAR013 - Verify that outcome badges are coloured by outcome and the Message cell shows the full message on hover', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  for (const a of ATTEMPTS.slice(0, 4)) {
    const row = page.row(a.invoiceNumber!);
    await expect(row.locator('span.badge'), a.outcome).toHaveText(a.outcome);
    for (const cls of L.outcomeBadgeClass[a.outcome].split(' ')) await expect(row.locator('span.badge'), a.outcome).toHaveClass(new RegExp(`\\b${cls}\\b`));
    await expect(row.locator('td.message-cell'), a.outcome).toHaveAttribute('title', a.failureMessage ?? '');
  }
});

test('PSAR014 - Verify that pagination asks the API for each page, First / Previous are disabled on page 1, and Next on the last', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await expect(page.activePage()).toHaveText('1');
  await expect(page.pageItem(L.paginationFirst)).toHaveClass(/disabled/);
  await expect(page.pageItem(L.paginationPrevious)).toHaveClass(/disabled/);

  expect(params(await page.goToPage('2'))).toMatchObject({ Page: '2', PageSize: '10' });
  await expect(page.resultsSummary()).toHaveText(L.resultsSummary(11, 20, ATTEMPTS.length));
  expect(await page.getRows()).toEqual(ATTEMPTS.slice(10, 20).map(toRow));

  expect(params(await page.goToPage(L.paginationLast))).toMatchObject({ Page: '3' });
  await expect(page.resultsSummary()).toHaveText(L.resultsSummary(21, ATTEMPTS.length, ATTEMPTS.length));
  expect(await page.getRows()).toEqual(ATTEMPTS.slice(20).map(toRow));
  await expect(page.pageItem(L.paginationNext)).toHaveClass(/disabled/);

  await page.goToPage(L.paginationFirst);
  await expect(page.activePage()).toHaveText('1');
});

test('PSAR015 - Verify that pagination is hidden when there are 10 attempts or fewer', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS.slice(0, 10)));
  await expect(page.tableRows()).toHaveCount(10);
  await expect(page.resultsSummary()).toHaveText(L.resultsSummary(1, 10, 10));
  await expect(page.pagination()).toHaveCount(0);
});

// ── Outcome and search ───────────────────────────────────────────────────────

test('PSAR016 - Verify that choosing an outcome asks the API for it from page 1, and "All outcomes" drops the filter', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await page.goToPage('2');
  for (const outcome of OUTCOMES) {
    const response = await page.selectOutcome(outcome);
    expect(params(response), outcome).toMatchObject({ Outcome: outcome, Page: '1' });
    // The menu closes and the toggle shows the choice.
    await expect(page.outcomeSelect(), outcome).toHaveText(outcome);
    await expect(page.outcomeSelect(), outcome).toHaveAttribute('aria-expanded', 'false');
    const expected = ATTEMPTS.filter(a => a.outcome === outcome);
    expect(await page.getRows(), outcome).toEqual(expected.map(toRow));
    // The cards show the API's summary; they don't recount the filtered rows.
    expect(await page.getCards(), outcome).toEqual(expectedCards(SUMMARY));
  }
  const all = await page.selectOutcome('All outcomes');
  expect(params(all)).not.toHaveProperty('Outcome');
  await expect(page.outcomeSelect()).toHaveText('All outcomes');
  await expect(page.resultsSummary()).toHaveText(L.resultsSummary(1, 10, ATTEMPTS.length));
});

test('PSAR017 - Verify that search is sent to the API once typing stops, from page 1, and Clear search reloads without it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await page.goToPage('2');
  await expect(page.clearSearchButton()).toHaveCount(0);

  const before = page.requests.length;
  const response = await page.search('inv-5003');
  expect(params(response)).toMatchObject({ Search: 'inv-5003', Page: '1' });
  expect(page.requests.length - before, 'one request for the whole term (debounced)').toBe(1);
  expect(await page.getRows()).toEqual([toRow(ATTEMPTS[3])]);

  // Leading / trailing spaces are trimmed before sending.
  expect(params(await page.search('  declined  '))).toMatchObject({ Search: 'declined' });
  expect(await page.getRows()).toEqual(ATTEMPTS.filter(a => a.outcome === 'Failed').slice(0, 10).map(toRow));

  const cleared = page.waitForReport();
  await page.clearSearchButton().click();
  expect(params(await cleared)).not.toHaveProperty('Search');
  await expect(page.searchInput()).toHaveValue('');
  await expect(page.resultsSummary()).toHaveText(L.resultsSummary(1, 10, ATTEMPTS.length));
});

test('PSAR018 - Verify that a search with no match shows "No auto-pay matches the selected filters."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await page.search('zzz-no-such-attempt');
  await expect(sharedPage.getByText(L.noDataText)).toBeVisible();
  await expect(page.tableRows()).toHaveCount(0);
});

test('PSAR019 - Verify that outcome and search are kept when the date range changes', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await page.selectOutcome('Failed');
  await page.search('customer');
  const [start, end] = quickRangeDates('Last Week');
  expect(params(await page.clickQuickRange('Last Week'))).toMatchObject({ ...fullDays(start, end), Outcome: 'Failed', Search: 'customer', Page: '1' });
  expect(params(await page.setDateAndWait('start', '2026-09-01'))).toMatchObject({ FromUtc: '2026-09-01T00:00:00.000Z', Outcome: 'Failed', Search: 'customer' });
  await expect(page.outcomeSelect()).toHaveText('Failed');
  await expect(page.searchInput()).toHaveValue('customer');
});

// ── Detail modal ─────────────────────────────────────────────────────────────

test('PSAR020 - Verify that clicking a row loads "AutoPay Detail" with every General field of a failed attempt', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await page.openDetail(FAILED.invoiceNumber!, FAILED.autopayAttemptId!);
  await expect(page.modal().locator('.modal-title')).toHaveText(L.detailTitle);
  expect(await page.getDetailSectionTitles()).toEqual(['General', 'Invoice', 'Payment Instrument', 'Billing Address', 'Charges']);
  expect(await page.getDetailSection('General')).toEqual({
    'Outcome': 'Failed', 'Date': medium(FAILED.createdUtc), 'Customer': FAILED.customerDisplayName, 'Account': FAILED.accountName,
    'Attempt #': String(FAILED.attemptNumber), 'Amount': money(FAILED.amount), 'Failure Code': FAILED.failureCode, 'Retryable': 'Yes',
    'Failure Message': FAILED.failureMessage, 'Schedule ID': String(FAILED.customerPaymentScheduleId),
  });
  await expect(page.modal().locator('span.badge', { hasText: 'Failed' })).toHaveClass(/bg-danger/);
  await page.closeDetail();
});

test('PSAR021 - Verify that the detail shows the Invoice, card Payment Instrument, Billing Address and Charges', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await page.openDetail(FAILED.invoiceNumber!, FAILED.autopayAttemptId!);
  const inv = FAILED_DETAIL.invoice!;
  expect(await page.getDetailSection('Invoice')).toEqual({
    'Invoice #': inv.invoiceNumber, 'Status': inv.status, 'Invoice Date': mediumDate(inv.invoiceDateUtc!), 'Due Date': mediumDate(inv.dueDateUtc!),
    'Subtotal': money(inv.subtotal), 'Adjusted Amount': money(inv.adjustedAmount), 'Amount Paid': money(inv.amountPaid),
    'Balance Due': money(inv.balanceDue), 'Memo': inv.memo,
  });
  expect(await page.getDetailSection('Payment Instrument')).toEqual({
    'Card Type': 'Visa', 'Card Number': '•••• •••• •••• 4242', 'Cardholder Name': 'Pat Doe',
  });
  expect(await page.getDetailSection('Billing Address')).toEqual({
    'Address': '1 Main St, Suite 4', 'City/State/Zip': 'Austin, TX 73301', 'Country': 'US', 'Email': 'pat@yopmail.com',
  });
  expect(await page.getCharges()).toEqual(FAILED_DETAIL.charges!.map(c => [c.description, money(c.totalAmount), money(c.amountPaid)]));
  await page.closeDetail();
});

test('PSAR022 - Verify that an ACH attempt shows Type ACH, Account Number and Account Holder, and a successful one has a Payment ID but no failure fields', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await page.openDetail(ACH.invoiceNumber!, ACH.autopayAttemptId!);
  expect(await page.getDetailSectionTitles()).toEqual(['General', 'Payment Instrument']);
  expect(await page.getDetailSection('Payment Instrument')).toEqual({
    'Type': 'ACH', 'Account Number': '•••• •••• •••• 6789', 'Account Holder': 'Lee Smith',
  });
  const general = await page.getDetailSection('General');
  expect(general['Payment ID']).toBe(String(ACH.paymentId));
  for (const absent of ['Failure Code', 'Retryable', 'Failure Message']) expect(general, absent).not.toHaveProperty(absent);
  await page.closeDetail();
});

test('PSAR023 - Verify that "Copy schedule ID" and "Copy payment ID" copy the IDs with a toast', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS));
  await sharedPage.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.openDetail(ACH.invoiceNumber!, ACH.autopayAttemptId!);

  await page.modal().getByTitle(L.copyScheduleIdTitle).click();
  await page.verifyToastContains(L.scheduleIdCopiedToast);
  expect(await sharedPage.evaluate(() => navigator.clipboard.readText())).toBe(String(ACH.customerPaymentScheduleId));

  await page.modal().getByTitle(L.copyPaymentIdTitle).click();
  await page.verifyToastContains(L.paymentIdCopiedToast);
  expect(await sharedPage.evaluate(() => navigator.clipboard.readText())).toBe(String(ACH.paymentId));
  await page.closeDetail();
});

test('PSAR024 - Verify that a failed detail load shows the error in a toast and closes the modal', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openReport(sharedPage, listOf(ATTEMPTS), () => ({ status: 404, error: 'Auto-pay attempt not found.' }));
  await page.row(FAILED.invoiceNumber!).click();
  await page.verifyToastContains('Auto-pay attempt not found.');
  await expect(page.modal()).toHaveCount(0, { timeout: 10000 });

  await page.removeMocks();
  await page.mockApi(listOf(ATTEMPTS), () => ({ status: 500 }));
  await page.row(ACH.invoiceNumber!).click();
  await page.verifyToastContains(L.detailErrorFallback);
  await expect(page.modal()).toHaveCount(0, { timeout: 10000 });
});

test('PSAR025 - Verify that the header X closes the detail, and a row without an attempt ID doesn\'t open one', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const noId = at(30, { autopayAttemptId: null, invoiceNumber: 'INV-NOID' });
  const { page } = await openReport(sharedPage, listOf([noId, ...ATTEMPTS.slice(0, 5)]));
  await page.openDetail(ACH.invoiceNumber!, ACH.autopayAttemptId!);
  await page.modal().locator('.modal-header').getByRole('button', { name: 'Close' }).click();
  await expect(page.modal()).toHaveCount(0);

  await page.row('INV-NOID').click();
  await page.waitForTime(1000);
  await expect(page.modal()).toHaveCount(0);
});
