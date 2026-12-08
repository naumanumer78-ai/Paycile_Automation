import { chromium } from '@playwright/test';
import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage, DashboardMetrics, TreeAccount } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { SuperAdminDashboardLocators as L } from '../../../locators/superadmin/dashboard/DashboardLocators';
import config from '../../../config';

// Rewritten 2026-11-18 for the redesigned dashboard (org metrics, seen first on 2026-11-12).
// Read-only page. Nauman Umer Property has real data (account tree, payments, top accounts).
// Live numbers change all the time, so every test compares the page with the metrics response
// it was rendered from; empty states use a mocked response.
const ORG = config.superadminOrgs.readOnlyOrg;

// /accounts/tree nests sub-accounts under `children`.
function flatten(nodes: any[] = []): TreeAccount[] {
  return nodes.flatMap(n => [n as TreeAccount, ...flatten(n.children ?? n.childAccounts ?? [])]);
}

async function openDashboard(sharedPage: any) {
  const page = new SuperAdminDashboardPage(sharedPage);
  await page.switchToOrganization(ORG);
  const tree = sharedPage.waitForResponse((r: any) => new URL(r.url()).pathname.endsWith(L.accountTreeApi), { timeout: 75000 })
    .then((r: any) => r.json()).then((b: any) => flatten(b.data)).catch(() => [] as TreeAccount[]);
  const metrics = await page.open();
  return { page, metrics, tree };
}

test.afterEach(async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).removeMocks();
});

// ── Expected display values ──────────────────────────────────────────────────
const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = (n: number | null) => n === null || n === undefined ? L.notAvailable : `${Number(n.toFixed(1))}%`;
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const paymentCount = (m: DashboardMetrics) => m.paymentTrend.reduce((sum, p) => sum + p.count, 0);

function expectMetricCards(cards: string[][], m: DashboardMetrics, period: string) {
  expect(cards.map(c => c[0])).toEqual(L.metricLabels);
  expect(cards[0][1], 'Total Customers').toBe(String(m.totalCustomers));
  if (m.newCustomers > 0 && period.startsWith('last')) expect(cards[0][2]).toBe(`+${m.newCustomers} new (${period})`);
  expect(cards[1][1], 'Active Contracts').toBe(String(m.activeContracts));
  expect(cards[2].slice(1), 'Revenue').toEqual([money(m.revenue), period]);
  expect(cards[3].slice(1), 'Settlement Rate').toEqual([percent(m.settlementRatePercent), period]);
}

test('PSAD001 - Verify that the dashboard loads for the selected organization with its header and four metric cards', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page, metrics } = await openDashboard(sharedPage);
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(page.headerCard()).toContainText(ORG);
  expect(metrics.accountName).toBe(ORG);
  expect(metrics.isOrganizationRoot).toBe(true);
  await expect(page.headerCard()).toContainText(L.viewingMetricsLabel);
  await expect(page.headerCard()).toContainText(L.trendLookbackLabel);
  expect((await page.getMetricCards()).map(c => c[0])).toEqual(L.metricLabels);
});

test('PSAD002 - Verify that "Viewing metrics for" starts on the organization and lists its sub-accounts indented by tree level', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, metrics, tree } = await openDashboard(sharedPage);
  const options = await page.getOptionTexts(page.accountSelect());
  expect(options[0]).toBe(ORG);
  expect(await page.getSelectedOptionText(page.accountSelect())).toBe(ORG);
  expect(options.length).toBeGreaterThan(1);
  const accounts = await tree;
  for (const option of options.slice(1)) {
    const depth = option.split(L.treeIndent).length - 1;
    const name = option.slice(depth * L.treeIndent.length);
    expect(depth, option).toBeGreaterThan(0);
    if (accounts.length) {
      expect(accounts.some(a => a.name === name && a.depth === depth), `${option} matches /accounts/tree`).toBe(true);
    }
  }
  expect(metrics.accountId).toBe(accounts.find(a => a.depth === 0)?.accountId ?? metrics.accountId);
});

test('PSAD003 - Verify that Trend lookback offers 7/30/90 days and a custom range, and defaults to the last 30 days', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const response = new SuperAdminDashboardPage(sharedPage).waitForMetrics();
  const { page } = await openDashboard(sharedPage);
  const url = new URL((await response).url());
  expect(await page.getOptionTexts(page.lookbackSelect())).toEqual(L.lookbackOptions);
  expect(await page.getSelectedOptionText(page.lookbackSelect())).toBe(L.defaultLookback);
  expect(url.searchParams.get('days')).toBe('30');
  expect(url.searchParams.get('months')).toBe('12');
});

test('PSAD004 - Verify that the four metric cards show the values from the metrics API for the last 30 days', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, metrics } = await openDashboard(sharedPage);
  expectMetricCards(await page.getMetricCards(), metrics, 'last 30 days');
});

test('PSAD005 - Verify that the alert cards show overdue invoices, the payment count and the failed rate from the API', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, metrics } = await openDashboard(sharedPage);
  const [overdue, trends, failed] = await page.getAlertCards();
  expect(overdue).toEqual([L.overdueInvoices(metrics.overdueInvoiceCount), L.totalOutstanding(money(metrics.overdueInvoiceAmount))]);
  expect(trends).toEqual([L.paymentTrendsTitle, `${paymentCount(metrics)} payments (last 30 days)`]);
  expect(failed).toEqual([`${percent(metrics.failedPaymentRatePercent)} ${L.failedRateTitle}`, `${L.failedRateCaption} (last 30 days)`]);
});

test('PSAD006 - Verify that switching Trend lookback to 7 and 90 days reloads the metrics for that period', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openDashboard(sharedPage);
  for (const days of [7, 90]) {
    const { url, metrics } = await page.selectAndWait(page.lookbackSelect(), { label: `Last ${days} days` });
    expect(url.searchParams.get('days'), `Last ${days} days`).toBe(String(days));
    expectMetricCards(await page.getMetricCards(), metrics, `last ${days} days`);
  }
});

test('PSAD007 - Verify that a custom range needs both dates, then Apply loads that range and labels the cards with it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openDashboard(sharedPage);
  await page.lookbackSelect().selectOption({ label: L.customRangeOption });
  await expect(page.headerCard()).toContainText(L.startDateLabel);
  await expect(page.headerCard()).toContainText(L.endDateLabel);
  await expect(page.dateInputs()).toHaveCount(2);
  await expect(page.applyButton()).toBeDisabled();
  await page.dateInputs().nth(0).fill('2026-11-01');
  await expect(page.applyButton()).toBeDisabled();
  await page.dateInputs().nth(1).fill('2026-11-10');
  await expect(page.applyButton()).toBeEnabled();

  const response = page.waitForMetrics();
  await page.applyButton().click();
  const r = await response;
  const url = new URL(r.url());
  expect(url.searchParams.get('fromUtc')).toMatch(/^2026-11-01T/);
  expect(url.searchParams.get('toUtc')).toMatch(/^2026-11-10T/);
  expect(url.searchParams.has('days')).toBe(false);
  await page.waitForTime(1500);
  expectMetricCards(await page.getMetricCards(), await page.metricsOf(r), 'Nov 1, 2026 – Nov 10, 2026');
});

// Found 2026-11-18: with Start date after End date, Apply stays enabled and no error is shown.
// Expected: the range is rejected (Apply disabled or an error) and no metrics call is made.
test('PSAD008 - Verify that a custom range with Start date after End date cannot be applied', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: Start date after End date keeps Apply enabled with no error');
  const { page } = await openDashboard(sharedPage);
  await page.lookbackSelect().selectOption({ label: L.customRangeOption });
  await page.dateInputs().nth(0).fill('2026-11-12');
  await page.dateInputs().nth(1).fill('2026-11-10');
  await expect(page.applyButton()).toBeDisabled({ timeout: 5000 });
});

test('PSAD009 - Verify that choosing a sub-account in "Viewing metrics for" loads that account\'s metrics', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openDashboard(sharedPage);
  const option = (await page.getOptionTexts(page.accountSelect()))[1];
  test.skip(!option, 'The organization has no sub-accounts');
  const name = option.replace(new RegExp(`^(${L.treeIndent})+`), '');
  const { url, metrics } = await page.selectAndWait(page.accountSelect(), { index: 1 });
  expect(metrics.accountName).toBe(name);
  expect(metrics.isOrganizationRoot).toBe(false);
  expect(url.searchParams.get('accountId')).toBe(String(metrics.accountId));
  expectMetricCards(await page.getMetricCards(), metrics, 'last 30 days');
});

// A chart card with nothing to plot (e.g. Revenue by Service with no revenue in the period)
// shows an empty message instead of a canvas.
test('PSAD010 - Verify that the five chart cards are shown, each with a chart or an empty message', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openDashboard(sharedPage);
  const titles = await page.getCardTitles();
  for (const title of L.chartTitles) {
    expect(titles.some(t => t.startsWith(title)), title).toBe(true);
    const canvases = await page.card(title).locator('canvas').count();
    if (canvases === 0) expect((await page.getCardLines(title)).length, `${title} empty message`).toBeGreaterThan(0);
    else expect(canvases, title).toBe(1);
  }
});

test('PSAD011 - Verify that Overdue Invoice Aging shows each bucket\'s count and amount from the API', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, metrics } = await openDashboard(sharedPage);
  const expected = metrics.overdueInvoiceAging.flatMap(b => [`${b.label} days`, `${b.count} · ${money(b.amount)}`]);
  expect(await page.getCardLines(L.agingTitle)).toEqual(expected);
  expect(metrics.overdueInvoiceAging.reduce((s, b) => s + b.count, 0)).toBe(metrics.overdueInvoiceCount);
});

test('PSAD012 - Verify that Recent Payments lists the API\'s latest payments with date, customer, amount and status', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, metrics } = await openDashboard(sharedPage);
  test.skip(metrics.recentPayments.length === 0, 'No recent payments');
  await expect(page.card(L.recentPaymentsTitle).locator('thead th')).toHaveText(L.recentPaymentsColumns);
  expect(await page.getRecentPaymentRows()).toEqual(metrics.recentPayments.map(p => [shortDate(p.paymentDateUtc), p.customerName, money(p.amount), p.status]));
  const dates = metrics.recentPayments.map(p => Date.parse(p.paymentDateUtc));
  expect(dates).toEqual([...dates].sort((a, b) => b - a));
});

test('PSAD013 - Verify that Top Accounts by Revenue lists the accounts and amounts from the API, highest first', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, metrics } = await openDashboard(sharedPage);
  test.skip(metrics.topAccountsByRevenue.length === 0, 'No account has revenue');
  expect(await page.getCardLines(L.topAccountsTitle)).toEqual(metrics.topAccountsByRevenue.flatMap(a => [a.accountName, money(a.amount)]));
  const amounts = metrics.topAccountsByRevenue.map(a => a.amount);
  expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
});

test('PSAD014 - Verify that an account with no activity shows zeros, N/A rates and "No revenue recorded yet." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new SuperAdminDashboardPage(sharedPage);
  await page.switchToOrganization(ORG);
  await page.mockMetrics(m => ({
    ...m, revenue: 0, settlementRatePercent: null, failedPaymentRatePercent: null, overdueInvoiceCount: 0, overdueInvoiceAmount: 0,
    overdueInvoiceAging: m.overdueInvoiceAging.map(b => ({ ...b, count: 0, amount: 0 })),
    paymentTrend: m.paymentTrend.map(p => ({ ...p, amount: 0, count: 0 })), topAccountsByRevenue: [],
  }));
  await page.open();
  const cards = await page.getMetricCards();
  expect(cards[2].slice(1)).toEqual(['$0.00', 'last 30 days']);
  expect(cards[3].slice(1)).toEqual([L.notAvailable, 'last 30 days']);
  const [overdue, trends, failed] = await page.getAlertCards();
  expect(overdue).toEqual([L.overdueInvoices(0), L.totalOutstanding('$0.00')]);
  expect(trends).toEqual([L.paymentTrendsTitle, '0 payments (last 30 days)']);
  expect(failed[0]).toBe(`${L.notAvailable} ${L.failedRateTitle}`);
  expect(await page.getCardLines(L.topAccountsTitle)).toEqual([L.topAccountsEmpty]);
});

test('PSAD015 - Verify that an unauthenticated user should be redirected away from the dashboard', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    // new URL() never yields a "//dashboard" double slash, whatever the portal URL ends with.
    await freshPage.goto(new URL(L.pageUrl, config.superadminPortalUrl).href, { timeout: 30000 });
    // The sign-in redirect is client-side (MSAL) and can take well over 3s on a slow env.
    await expect.poll(() => new URL(freshPage.url()).pathname, { timeout: 45000 }).not.toContain(L.pageUrl);
  } finally {
    await freshBrowser.close();
  }
});
