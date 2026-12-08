import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { TransactionRegisterPage, GatewayTransaction } from '../../../Pages/superadmin/transaction-register/TransactionRegisterPage';
import { TransactionRegisterLocators as L } from '../../../locators/superadmin/transaction-register/TransactionRegisterLocators';
import config from '../../../config';

// Rewritten 2026-11-04 for the redesigned page. The data source is
// GET /payments/gateway-transactions, which has no data on dev: Nauman Umer Property gets a 501
// ("No payment gateway adapter is registered for provider code 'Deluxe QA'"), and the orgs that
// return 200 have no transactions. So every data test answers that GET with TXNS below.
// Cancel and Refund move real money through the gateway: every test that can reach them mocks
// all writes (interceptWrites).
const ORG = config.superadminOrgs.readOnlyOrg;

const tx = (i: number, o: Partial<GatewayTransaction>): GatewayTransaction => ({
  providerTransactionId: `TXN-${String(i).padStart(4, '0')}`, tenantGatewayId: 7, transactionDateUtc: new Date(Date.UTC(2026, 9, 1 + i, 15, i)).toISOString(),
  amount: 10 * (i + 1), processingFee: 0.5 * (i + 1), paymentType: 'Sale', isAch: false, outcome: 'Approved', status: 'APPROVED', settled: true, ...o,
});
// 14 transactions covering each type, outcome, settlement state and action rule.
const TXNS: GatewayTransaction[] = [
  tx(0, { amount: 100, processingFee: 3, settledDateUtc: '2026-10-02T06:00:00Z', referenceNumber: 'REF-1000', batchNumber: 'B-77', orderId: 'ORD-55',
    isPartial: true, originalAmount: 120, gratuityAmount: 5, tipAmount: 2, cardType: 'Visa', cardLast4: '4242', cardholderName: 'Pat Doe', avs: 'Y', cvv: 'M',
    billingAddress: '1 Main St', billingCity: 'Austin', billingState: 'TX', billingPostalCode: '73301', billingCountry: 'US', billingPhone: '5125550100',
    billingEmail: 'pat@yopmail.com', metadata: { invoice: 'INV-9' } }),                                   // settled card payment: Refund only
  tx(1, { amount: 250.5, processingFee: 7.5, settled: false }),                                          // unsettled card payment: Cancel only
  tx(2, { amount: 1200, processingFee: 1, isAch: true, paymentType: 'Debit' }),                          // settled ACH payment: Refund only
  tx(3, { amount: 40, processingFee: 0, paymentType: 'Credit' }),                                        // card refund
  tx(4, { amount: 75, processingFee: null, outcome: 'Declined', status: 'Insufficient funds', settled: false }), // declined
  tx(5, { amount: 20, isAch: true, paymentType: 'Refund', settled: false }),                             // ACH refund, not today: no actions
  tx(6, { amount: 60, processingFee: 2, outcome: 'Pending', status: null, settled: false }),             // pending, no gateway status
  tx(7, { amount: 500, processingFee: 5, outcome: 'Voided', status: 'Voided by merchant', settled: false }), // voided
  tx(8, { paymentType: 'Authorization' }),                                                               // "Card Authorization"
  tx(9, {}), tx(10, {}), tx(11, {}), tx(12, {}), tx(13, { providerTransactionId: null }),
];
const byId = (id: string) => TXNS.find(t => t.providerTransactionId === id)!;

test.afterEach(async ({ sharedPage }) => {
  await new TransactionRegisterPage(sharedPage).removeMocks();
});

async function openRegister(sharedPage: any, opts: { rows?: GatewayTransaction[] | { status: number; error: string }; mockWrites?: boolean } = {}) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new TransactionRegisterPage(sharedPage);
  const writes = opts.mockWrites ? await page.interceptWrites() : [];
  if (opts.rows) await page.mockTransactions(opts.rows);
  const response = await page.open();
  if (Array.isArray(opts.rows) && opts.rows.length) await page.tableRows().first().waitFor();
  return { page, writes, response };
}

// ── The page's own rules, restated ───────────────────────────────────────────

const isRefund = (t: GatewayTransaction) => /credit|refund/i.test(t.paymentType ?? '');
const isVoidedOrFailed = (t: GatewayTransaction) => t.outcome != null && t.outcome !== 'Approved' && t.outcome !== 'Pending';
const settlement = (t: GatewayTransaction) => isVoidedOrFailed(t) ? 'Not Applicable' : t.settled ? 'Settled' : 'Pending';
const titleCase = (s: string) => s.toLowerCase().split(/[\s_]+/).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
function typeLabel(t: GatewayTransaction) {
  const kind = t.isAch ? 'ACH' : 'Card';
  const p = t.paymentType?.trim();
  if (!p) return kind;
  return `${kind} ${/credit|refund/i.test(p) ? 'Refund' : /debit|sale/i.test(p) ? 'Payment' : titleCase(p)}`;
}
const money = (n: number) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Angular "medium" date, local time: "Oct 2, 2026, 8:01:00 PM". Spaces normalised on both sides.
const medium = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' }).replace(/\s+/g, ' ');
const canRefund = (t: GatewayTransaction) => t.outcome === 'Approved' && t.settled;
// ACH cancel also needs "today before 3 PM Chicago"; none of TXNS' ACH rows are today.
// Since 2026-12-01 a Pending card transaction can be cancelled too (TXN-0006 offers "Cancel transaction").
const canCancel = (t: GatewayTransaction) => (t.outcome === 'Approved' || t.outcome === 'Pending') && !t.isAch && !t.settled;

function expectedCards(rows: GatewayTransaction[]): Record<string, string> {
  const counted = rows.filter(t => !isVoidedOrFailed(t));
  const payments = counted.filter(t => !isRefund(t)).reduce((s, t) => s + (t.amount ?? 0), 0);
  const refunds = counted.filter(isRefund).reduce((s, t) => s + (t.amount ?? 0), 0);
  return {
    'Transactions': String(rows.length), 'Payments': money(payments), 'Refunds': money(refunds),
    'Net Volume': money(payments - refunds), 'Processing Fees': money(counted.reduce((s, t) => s + (t.processingFee ?? 0), 0)),
  };
}

const toRow = (t: GatewayTransaction) => ({
  date: medium(t.transactionDateUtc), transactionId: t.providerTransactionId ?? '-', type: typeLabel(t), amount: money(t.amount ?? 0),
  fee: t.processingFee != null ? money(t.processingFee) : '-', status: t.outcome ?? '-', settlement: settlement(t),
});
const newestFirst = (rows: GatewayTransaction[]) => [...rows].sort((a, b) => b.transactionDateUtc.localeCompare(a.transactionDateUtc));
const normalise = (rows: { date: string }[]) => rows.map(r => ({ ...r, date: r.date.replace(/\s+/g, ' ') }));

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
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
const rangeOf = (url: string) => { const p = new URL(url).searchParams; return [p.get('fromUtc'), p.get('toUtc')]; };

// ── Layout and date range ────────────────────────────────────────────────────

test('TSPR001 - Verify that the Transaction Register sidebar link opens the report with its title and breadcrumb', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: [] });
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
});

test('TSPR002 - Verify that the report opens on today, highlighted, and asks for today\'s full UTC day', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, response } = await openRegister(sharedPage, { rows: [] });
  const today = isoDay(new Date());
  expect(await page.getDates()).toEqual({ start: today, end: today });
  await expect(page.quickRange('Today')).toHaveClass(/btn-primary/);
  expect(rangeOf(response.url())).toEqual([`${today}T00:00:00.000Z`, `${today}T23:59:59.999Z`]);
  await expect(sharedPage.locator('label[for="startDate"]')).toHaveText('Start Date');
  await expect(sharedPage.locator('label[for="endDate"]')).toHaveText('End Date');
});

test('TSPR003 - Verify that each quick range fills the dates, highlights its button and loads that range', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: [] });
  for (const name of L.quickRanges) {
    const [start, end] = quickRangeDates(name);
    const response = await page.clickQuickRange(name);
    expect(await page.getDates(), name).toEqual({ start, end });
    expect(rangeOf(response.url()), name).toEqual([`${start}T00:00:00.000Z`, `${end}T23:59:59.999Z`]);
    await expect(page.quickRange(name), name).toHaveClass(/btn-primary/);
  }
});

test('TSPR004 - Verify that changing a date reloads straight away, un-highlights the quick range, and each date limits the other', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: [] });
  await page.clickQuickRange('Last Month');
  const [, end] = quickRangeDates('Last Month');
  const response = await page.fillDate('start', '2026-10-05');
  expect(rangeOf(response.url())).toEqual(['2026-10-05T00:00:00.000Z', `${end}T23:59:59.999Z`]);
  for (const name of L.quickRanges) await expect(page.quickRange(name), name).toHaveClass(/btn-outline-secondary/);
  await expect(sharedPage.locator(L.endDate)).toHaveAttribute('min', '2026-10-05');
  await expect(sharedPage.locator(L.startDate)).toHaveAttribute('max', end);
});

test('TSPR005 - Verify that clearing a date sends no request', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: [] });
  let calls = 0;
  sharedPage.on('request', (r: any) => { if (r.url().includes(L.transactionsApi)) calls++; });
  await sharedPage.locator(L.startDate).fill('');
  await sharedPage.waitForTimeout(2000);
  expect(calls).toBe(0);
  void page;
});

// Known bug (found 2026-11-04): typing a Start Date after the End Date is accepted and requested
// (fromUtc later than toUtc), then reported as "No transactions found". The date pickers' min/max
// only limit the calendar. Platform Fee Report disables GO for the same input.
test('TSPR006 - Verify that a Start Date after the End Date is rejected instead of requested', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: an inverted range is sent to the API with no validation');
  const { page } = await openRegister(sharedPage, { rows: [] });
  await page.fillDate('end', '2026-10-20');
  let calls = 0;
  sharedPage.on('request', (r: any) => { if (r.url().includes(L.transactionsApi)) calls++; });
  await sharedPage.locator(L.startDate).fill('2026-10-25');
  await sharedPage.waitForTimeout(2500);
  expect(calls).toBe(0);
});

test('TSPR007 - Verify that ?date= opens the day before to the day after, and ?search= prefills the search', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new TransactionRegisterPage(sharedPage);
  await page.mockTransactions(TXNS);
  const response = await page.openByUrl(`?date=2026-10-12&search=${TXNS[0].providerTransactionId}`);
  expect(rangeOf(response.url())).toEqual(['2026-10-11T00:00:00.000Z', '2026-10-13T23:59:59.999Z']);
  await expect(page.searchInput()).toHaveValue(TXNS[0].providerTransactionId!);
  await expect.poll(async () => normalise(await page.getRows())).toEqual(normalise([toRow(TXNS[0])]));
});

// ── Empty, error and live states ─────────────────────────────────────────────

test('TSPR008 - Verify that a range with no transactions shows zeroed cards and "No transactions found for the selected date range."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: [] });
  expect(await page.getCards()).toEqual(expectedCards([]));
  await expect(sharedPage.getByText(L.noTransactionsText)).toBeVisible();
  await expect(sharedPage.locator('table')).toHaveCount(0);
  await expect(page.searchInput()).toHaveCount(0);
});

test('TSPR009 - Verify that a gateway error is shown as a toast with the API\'s message, and the no-transactions text is not shown', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const error = 'No active payment gateway is configured for this organization.';
  const { page } = await openRegister(sharedPage, { rows: { status: 422, error } });
  await page.verifyToastContains(error);
  await expect(sharedPage.getByText(L.noTransactionsText)).toHaveCount(0);
  expect(await page.getCards()).toEqual(expectedCards([]));
});

test('TSPR010 - Verify that the live register for this org either lists the API\'s transactions or shows the gateway\'s error', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, response } = await openRegister(sharedPage);
  const r = await page.clickQuickRange('Last Month');
  const body = await r.json();
  if (r.ok()) {
    expect(await page.getCards()).toEqual(expectedCards(body.data ?? []));
  } else {
    // On dev this is the 501 "No payment gateway adapter is registered for provider code 'Deluxe QA'."
    await page.verifyToastContains(body.error ?? L.loadErrorFallback);
  }
  void response;
});

// ── Cards and table ──────────────────────────────────────────────────────────

test('TSPR011 - Verify that the cards count every transaction, exclude voided / failed ones from amounts, and split payments from refunds', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS });
  expect(await page.getCards()).toEqual(expectedCards(TXNS));
  await expect(page.card('Net Volume')).toHaveClass(/text-success/);
});

test('TSPR012 - Verify that a negative Net Volume is shown in red', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const rows = [tx(0, { amount: 10 }), tx(1, { amount: 50, paymentType: 'Refund' })];
  const { page } = await openRegister(sharedPage, { rows });
  expect(await page.getCards()).toEqual(expectedCards(rows));
  await expect(page.card('Net Volume')).toHaveText('-$40.00');
  await expect(page.card('Net Volume')).toHaveClass(/text-danger/);
});

test('TSPR013 - Verify that the table shows the eight columns and the newest 10 transactions, formatted, with "Showing 1 to 10 of N transactions"', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS });
  expect(await page.getHeaders()).toEqual(L.columns);
  expect(normalise(await page.getRows())).toEqual(normalise(newestFirst(TXNS).slice(0, 10).map(toRow)));
  await expect(page.resultsSummary()).toHaveText(`Showing 1 to 10 of ${TXNS.length} transactions`);
});

test('TSPR014 - Verify that settlement badges are coloured by state and a declined status shows its gateway reason on hover', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS });
  for (const t of newestFirst(TXNS).slice(0, 10).filter(x => x.providerTransactionId)) {
    await expect(page.row(t.providerTransactionId!).locator('td').nth(6).locator('.badge'), t.providerTransactionId!).toHaveClass(L.settlementBadge[settlement(t)]);
  }
  // TXNS[0..3] are the oldest, so they sit on page 2; everything else is on page 1.
  const declined = TXNS[4];
  await expect(page.row(declined.providerTransactionId!).locator('td').nth(5)).toHaveAttribute('title', declined.status!);
});

test('TSPR015 - Verify that pagination moves between pages and First / Previous are disabled on page 1', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS });
  const ids = newestFirst(TXNS).map(t => t.providerTransactionId ?? '-');
  await expect(page.activePage()).toContainText('1');
  await expect(page.pageItem(L.paginationFirst)).toHaveClass(/disabled/);
  await expect(page.pageItem(L.paginationPrevious)).toHaveClass(/disabled/);

  await page.pageLink(L.paginationNext).click();
  await expect(page.resultsSummary()).toHaveText(`Showing 11 to ${TXNS.length} of ${TXNS.length} transactions`);
  expect(await page.getColumn(1)).toEqual(ids.slice(10));
  await expect(page.pageItem(L.paginationNext)).toHaveClass(/disabled/);
  await page.pageLink(L.paginationFirst).click();
  await expect.poll(() => page.getColumn(1)).toEqual(ids.slice(0, 10));
});

test('TSPR016 - Verify that Date, Amount and Settlement Status sort both ways, and the other columns don\'t sort', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS });
  const ids = (rows: GatewayTransaction[]) => rows.slice(0, 10).map(t => t.providerTransactionId ?? '-');
  const sortKey: Record<string, (t: GatewayTransaction) => any> = {
    'Date': t => t.transactionDateUtc, 'Amount': t => t.amount ?? 0, 'Settlement Status': settlement,
  };
  const sorted = (name: string, dir: 1 | -1) => [...TXNS].sort((a, b) => { const x = sortKey[name](a), y = sortKey[name](b); return x < y ? -dir : x > y ? dir : 0; });

  // Opens sorted by Date, newest first; clicking Date toggles to oldest first.
  // (The header icons are checked separately in TSPR031 - known bug since 2026-11-18.)
  await expect.poll(() => page.getColumn(1)).toEqual(ids(sorted('Date', -1)));
  await page.sortBy('Date');
  expect(await page.getColumn(1)).toEqual(ids(sorted('Date', 1)));

  for (const name of ['Amount', 'Settlement Status']) {
    await page.sortBy(name);
    expect((await page.getColumn(name === 'Amount' ? 3 : 6)), `${name} asc`).toEqual(sorted(name, 1).slice(0, 10).map(t => toRow(t)[name === 'Amount' ? 'amount' : 'settlement']));
    await page.sortBy(name);
    expect((await page.getColumn(name === 'Amount' ? 3 : 6)), `${name} desc`).toEqual(sorted(name, -1).slice(0, 10).map(t => toRow(t)[name === 'Amount' ? 'amount' : 'settlement']));
  }

  const before = await page.getColumn(1);
  for (const name of ['Transaction ID', 'Type', 'Fee', 'Status']) {
    await page.sortBy(name);
    expect(await page.getColumn(1), name).toEqual(before);
  }
});

// Known bug (found 2026-11-18): the rows sort correctly (TSPR016) but every sortable header keeps
// the neutral "sort" icon - it never shows sort-down on open nor flips to sort-up/sort-down on click.
test('TSPR031 - Verify that the sort icon shows the current direction of the sorted column', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: sort icons stay on the neutral "sort" icon whatever the sort direction');
  const { page } = await openRegister(sharedPage, { rows: TXNS });
  await expect.poll(() => page.getSortIcon('Date'), { timeout: 5000 }).toContain(L.sortDesc);
  await page.sortBy('Date');
  expect(await page.getSortIcon('Date')).toContain(L.sortAsc);
  await page.sortBy('Amount');
  expect(await page.getSortIcon('Amount')).toContain(L.sortAsc);
  await page.sortBy('Amount');
  expect(await page.getSortIcon('Amount')).toContain(L.sortDesc);
});

test('TSPR017 - Verify that search matches transaction ID, reference number, type and amount, updates the cards, and Clear restores everything', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS });
  await page.search(TXNS[1].providerTransactionId!);
  expect(normalise(await page.getRows())).toEqual(normalise([toRow(TXNS[1])]));
  expect(await page.getCards()).toEqual(expectedCards([TXNS[1]]));

  await page.search('REF-1000');
  expect(await page.getColumn(1)).toEqual([TXNS[0].providerTransactionId]);

  await page.search('ach refund');
  expect(await page.getColumn(1)).toEqual([TXNS[5].providerTransactionId]);

  await page.search('1200');
  expect(await page.getColumn(1)).toEqual([TXNS[2].providerTransactionId]);

  await page.search('zzz-no-such-transaction');
  await expect(sharedPage.getByText(L.noSearchMatchText)).toBeVisible();
  await expect(page.tableRows()).toHaveCount(0);

  await sharedPage.getByTitle(L.clearSearchTitle).click();
  await expect(page.searchInput()).toHaveValue('');
  await expect(page.resultsSummary()).toHaveText(`Showing 1 to 10 of ${TXNS.length} transactions`);
  expect(await page.getCards()).toEqual(expectedCards(TXNS));
});

// Known bug (found 2026-11-04): search strips commas from the values it compares but not from
// the search text, so an amount typed the way the table shows it ("$1,200.00") finds nothing.
test('TSPR030 - Verify that searching an amount as displayed ("$1,200.00") finds that transaction', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: commas are removed from values but not from the search text');
  const { page } = await openRegister(sharedPage, { rows: TXNS });
  await page.search(money(TXNS[2].amount!));
  expect(await page.getColumn(1)).toEqual([TXNS[2].providerTransactionId]);
});

// ── Filter (shared report-shell panel; retries as on the other report pages) ──

test.describe('Filter panel', () => {
  test.describe.configure({ retries: 2 });

  test('TSPR018 - Verify that the Filter panel offers Status, Type and Settlement Status, and Add stays disabled until a field and value are chosen', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const { page } = await openRegister(sharedPage, { rows: TXNS });
    await page.openFilter();
    expect(await page.getOptions(page.filterFieldSelect())).toEqual([L.filterFieldPlaceholder, ...L.filterFields]);
    await expect(page.filterValueSelect()).toBeDisabled();
    await expect(sharedPage.getByRole('button', { name: L.filterAddButton, exact: true })).toBeDisabled();

    await page.filterFieldSelect().selectOption({ label: 'Type' });
    expect(await page.getOptions(page.filterValueSelect())).toEqual([L.filterValuePlaceholder, ...[...new Set(TXNS.map(typeLabel))].sort()]);
    await page.filterFieldSelect().selectOption({ label: 'Settlement Status' });
    expect(await page.getOptions(page.filterValueSelect())).toEqual([L.filterValuePlaceholder, ...[...new Set(TXNS.map(settlement))].sort()]);
    await sharedPage.getByRole('button', { name: L.filterCancelButton, exact: true }).click();
    await expect(page.filterFieldSelect()).toHaveCount(0);
  });

  // Known bug (found 2026-11-04 in the page source): the Status filter reads the outcome only when
  // the gateway's own status message is set, so a transaction with an outcome but no gateway
  // message (here the Pending one) can't be filtered by Status.
  test('TSPR019 - Verify that the Status filter offers every status shown in the table', { tag: ['@regression'] }, async ({ sharedPage }) => {
    test.fail(true, 'Known bug: Status values come only from transactions that have a gateway status message');
    const { page } = await openRegister(sharedPage, { rows: TXNS });
    await page.openFilter();
    await page.filterFieldSelect().selectOption({ label: 'Status' });
    expect(await page.getOptions(page.filterValueSelect())).toEqual([L.filterValuePlaceholder, ...[...new Set(TXNS.map(t => t.outcome!))].sort()]);
  });

  test('TSPR020 - Verify that filters across fields combine, show chips and a count, update the cards, and Clear all restores everything', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const { page } = await openRegister(sharedPage, { rows: TXNS });
    const matching = TXNS.filter(t => typeLabel(t) === 'Card Payment' && settlement(t) === 'Settled');
    await page.addFilter('Type', 'Card Payment');
    await page.addFilter('Settlement Status', 'Settled');

    await expect(page.filterChips()).toHaveCount(2);
    await expect(page.filterChips().nth(0)).toHaveText(/Type:\s*Card Payment/);
    await expect(page.filterChips().nth(1)).toHaveText(/Settlement Status:\s*Settled/);
    await expect(page.filterButton()).toContainText('2');
    expect(normalise(await page.getRows())).toEqual(normalise(newestFirst(matching).slice(0, 10).map(toRow)));
    expect(await page.getCards()).toEqual(expectedCards(matching));

    await page.filterChips().nth(1).locator('.fa-times, svg').last().click();
    await expect(page.filterChips()).toHaveCount(1);
    expect(await page.getCards()).toEqual(expectedCards(TXNS.filter(t => typeLabel(t) === 'Card Payment')));

    await sharedPage.getByRole('button', { name: L.clearAllFilters }).click();
    await expect(page.filterChips()).toHaveCount(0);
    expect(await page.getCards()).toEqual(expectedCards(TXNS));
  });

  test('TSPR021 - Verify that two values of the same field are combined with OR', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const { page } = await openRegister(sharedPage, { rows: TXNS });
    await page.addFilter('Settlement Status', 'Pending');
    await page.addFilter('Settlement Status', 'Not Applicable');
    const matching = TXNS.filter(t => ['Pending', 'Not Applicable'].includes(settlement(t)));
    await expect(page.resultsSummary()).toHaveText(`Showing 1 to ${matching.length} of ${matching.length} transactions`);
  });
});

// ── Row actions and detail ───────────────────────────────────────────────────

test('TSPR022 - Verify that the row menu offers Refund only for settled approved transactions and Cancel only for unsettled approved or pending card transactions', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS, mockWrites: true });
  for (const t of TXNS.slice(0, 8)) {
    const id = t.providerTransactionId!;
    await page.pageLink(newestFirst(TXNS).indexOf(t) < 10 ? '1' : '2').click();
    const expected = [...(canRefund(t) ? [L.refundAction] : []), ...(canCancel(t) ? [L.cancelAction] : [])];
    if (expected.length === 0) {
      await expect(page.rowActionsButton(id), id).toHaveCount(0);
    } else {
      expect(await page.openRowActions(id), id).toEqual(expected);
      await sharedPage.keyboard.press('Escape');
    }
  }
});

test('TSPR023 - Verify that clicking a row opens "Transaction Detail" with its General, Amounts, Payment Instrument, Billing Address and Additional Data', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS, mockWrites: true });
  const t = TXNS[0];
  await page.pageLink('2').click();
  await page.openDetail(t.providerTransactionId!);

  expect(await page.getDetailSections()).toEqual(L.detailSections);
  const fields = await page.getDetailFields();
  expect(fields).toMatchObject({
    'Transaction Type': 'Card Payment', 'Status': 'Approved', 'Transaction ID': t.providerTransactionId!,
    'Batch Number': 'B-77', 'Partial Payment': 'Yes', 'Order ID': 'ORD-55', 'Reference Number': 'REF-1000',
    'Amount': '$100.00', 'Original Amount': '$120.00', 'Processing Fee': '$3.00', 'Gratuity': '$5.00', 'Tip': '$2.00',
    'Card Number': '•••• •••• •••• 4242', 'Cardholder Name': 'Pat Doe', 'AVS Result': 'Y', 'CVV Result': 'M',
    'Address': '1 Main St', 'City/State/Zip': 'Austin, TX 73301', 'Country': 'US', 'Phone': '5125550100', 'Email': 'pat@yopmail.com',
    'invoice': 'INV-9',
  });
  expect(fields['Date'].replace(/\s+/g, ' ')).toBe(medium(t.transactionDateUtc));
  expect(fields['Settlement Status'].replace(/\s+/g, ' ')).toContain('Settled');
  expect(fields['Card Type']).toContain('Visa');
  await expect(page.modal().getByRole('button', { name: L.refundAction })).toBeVisible();
  await expect(page.modal().getByRole('button', { name: L.cancelAction })).toHaveCount(0);

  await page.closeDetail();
});

test('TSPR024 - Verify that a declined transaction\'s detail shows its Gateway Message, and an ACH one hides Payment Instrument', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS, mockWrites: true });
  await page.openDetail(TXNS[4].providerTransactionId!);
  expect(await page.getDetailFields()).toMatchObject({ 'Status': 'Declined', 'Gateway Message': 'Insufficient funds', 'Settlement Status': 'Not Applicable' });
  await expect(page.modal().getByRole('button', { name: /Refund transaction|Cancel transaction/ })).toHaveCount(0);
  await page.modal().getByLabel('Close').click();
  await page.verifyModalsClosed();

  await page.pageLink('2').click();
  await page.openDetail(TXNS[2].providerTransactionId!);
  expect(await page.getDetailSections()).not.toContain('Payment Instrument');
  expect((await page.getDetailFields())['Transaction Type']).toBe('ACH Payment');
  await page.closeDetail();
});

test('TSPR025 - Verify that the Actions cell doesn\'t open the detail, and "Copy transaction ID" copies it with a toast', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS, mockWrites: true });
  const id = TXNS[1].providerTransactionId!;
  await page.pageLink('2').click();
  await page.row(id).locator('td').last().click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);

  await sharedPage.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.openDetail(id);
  await page.modal().getByTitle(L.copyIdTitle).click();
  await page.verifyToastContains(L.copiedToast);
  expect(await sharedPage.evaluate(() => navigator.clipboard.readText())).toBe(id);
  await page.closeDetail();
});

test('TSPR026 - Verify that Refund asks to refund in full, and dismissing the confirmation sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await openRegister(sharedPage, { rows: TXNS, mockWrites: true });
  const t = TXNS[2];
  await page.pageLink('2').click();
  await page.clickRowAction(t.providerTransactionId!, L.refundAction);
  await expect(page.modal().locator('.modal-title')).toHaveText(L.refundConfirmTitle);
  await expect(page.modal()).toContainText(L.refundConfirmMessage(t.providerTransactionId!, money(t.amount!)));
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.verifyModalsClosed();
  expect(writes).toHaveLength(0);
});

test('TSPR027 - Verify that confirming Refund posts the full amount for that transaction, shows "Transaction refunded." and reloads (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await openRegister(sharedPage, { rows: TXNS, mockWrites: true });
  const t = TXNS[2];
  await page.pageLink('2').click();
  await page.clickRowAction(t.providerTransactionId!, L.refundAction);
  const reload = page.waitForTransactions();
  await page.modal().getByRole('button', { name: L.refundConfirmButton, exact: true }).click();

  await page.verifyToastContains(L.refundedToast);
  await reload;
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.refundApi(t.providerTransactionId!)}$`));
  expect(writes[0].postDataJSON()).toEqual({ amount: t.amount, isAch: true, tenantGatewayId: t.tenantGatewayId });
});

test('TSPR028 - Verify that Cancel from the detail asks to confirm, posts the cancel and shows "Transaction cancelled." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await openRegister(sharedPage, { rows: TXNS, mockWrites: true });
  const t = TXNS[1];
  await page.pageLink('2').click();
  await page.openDetail(t.providerTransactionId!);
  await page.modal().getByRole('button', { name: L.cancelAction }).click();
  await expect(page.modal().locator('.modal-title')).toHaveText(L.cancelConfirmTitle);
  await expect(page.modal()).toContainText(L.cancelConfirmMessage(t.providerTransactionId!));
  await page.modal().getByRole('button', { name: L.cancelConfirmButton, exact: true }).click();

  await page.verifyToastContains(L.cancelledToast);
  await page.verifyModalsClosed();
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.cancelApi(t.providerTransactionId!)}$`));
  expect(writes[0].postDataJSON()).toEqual({ isAch: false, tenantGatewayId: t.tenantGatewayId });
});

test('TSPR029 - Verify that a failed refund shows the gateway\'s error in a toast (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openRegister(sharedPage, { rows: TXNS, mockWrites: true });
  const t = TXNS[0];
  await sharedPage.route(`**${L.refundApi(t.providerTransactionId!)}`, (route: any) => route.fulfill({
    status: 400, contentType: 'application/json', body: JSON.stringify({ success: false, statusCode: 400, data: null, error: 'Refund rejected by gateway.' }),
  }));
  await page.pageLink('2').click();
  await page.clickRowAction(t.providerTransactionId!, L.refundAction);
  await page.modal().getByRole('button', { name: L.refundConfirmButton, exact: true }).click();
  await page.verifyToastContains('Refund rejected by gateway.');
  void byId;
});
