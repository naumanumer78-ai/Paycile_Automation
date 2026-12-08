import { chromium } from '@playwright/test';
import { test, expect } from '../../../fixtures/client/auth';
import { DashboardPage } from '../../../Pages/client/dashboard/DashboardPage';
import { InvoicePage } from '../../../Pages/client/my-invoices/InvoicePage';
import { LedgerPage, LedgerRow } from '../../../Pages/client/account-ledger/LedgerPage';
import { LedgerLocators } from '../../../locators/client/account-ledger/LedgerLocators';
import { InvoiceLocators } from '../../../locators/client/my-invoices/InvoiceLocators';
import config from '../../../config';

// No hard-coded accounts (2026-11-17): the specs work for whichever customer config.ts logs in
// as. The accounts come from the header switcher, once per worker:
// - ledgerAccount: the account with the most transactions (or the first account if none has
//   any - data checks then skip themselves);
// - emptyAccount: an account with no transactions, if the customer has one (else PCLED021 skips).
// - allAccounts: every switcher title scanned (used to tell the selected account's own
//   sub-accounts apart from other switcher accounts).
type LedgerAccounts = { ledgerAccount?: string; emptyAccount?: string; allAccounts: string[] };
const MAX_ACCOUNTS_TO_SCAN = 10;
let ledgerAccounts: Promise<LedgerAccounts> | undefined;

function findLedgerAccounts(sharedPage: import('@playwright/test').Page): Promise<LedgerAccounts> {
  return ledgerAccounts ??= (async () => {
    const totals = await new DashboardPage(sharedPage).scanAccounts(async title => {
      const ledgerPage = await openLedgerFor(sharedPage, title);
      const total = (await ledgerPage.ledgerRows().count()) > 0 ? await ledgerPage.getShowingTotal() : 0;
      return { title, total };
    }, MAX_ACCOUNTS_TO_SCAN);
    const busiest = [...totals].sort((a, b) => b.total - a.total)[0];
    return {
      ledgerAccount: busiest?.title,
      emptyAccount: totals.find(t => t.total === 0)?.title,
      allAccounts: totals.map(t => t.title),
    };
  })().catch(error => {
    // Don't cache a failed scan (e.g. a network timeout): the next test or retry scans again
    // instead of every later test in this worker failing at once on the same rejected promise.
    ledgerAccounts = undefined;
    throw error;
  });
}

// Switcher titles of some accounts carry the owner ("child residential · TestCustomer@...");
// ledger descriptions and search use the account name only.
const accountName = (title: string) => title.split(' · ')[0].trim();

let ledgerAccount = '';
let allAccounts: string[] = [];

// The ledger is account-scoped in the sidebar and the selected account is sticky,
// so every test resets to All Accounts and re-selects the account it needs.
async function openLedgerFor(sharedPage: import('@playwright/test').Page, account: string) {
  const dashboardPage = new DashboardPage(sharedPage);
  const ledgerPage = new LedgerPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await dashboardPage.selectAccount(account);
  await ledgerPage.navigateToLedger();
  await ledgerPage.resetLedgerFilters();
  return ledgerPage;
}

// In "All Accounts" mode there is no sidebar link, but the URL lists every account's transactions.
async function openLedgerForAllAccounts(sharedPage: import('@playwright/test').Page) {
  const dashboardPage = new DashboardPage(sharedPage);
  const ledgerPage = new LedgerPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await ledgerPage.openLedgerByUrl();
  await ledgerPage.resetLedgerFilters();
  return ledgerPage;
}

const DAY = 24 * 60 * 60 * 1000;
const round = (n: number) => Math.round(n * 100) / 100;

// Balance = previous balance + Charge - Payment, starting from the Starting Balance.
function expectRunningBalance(rows: LedgerRow[], starting: number) {
  let balance = starting;
  rows.forEach((row, i) => {
    balance = round(balance + row.charge - row.payment);
    expect(row.balance, `row ${i + 1} (${row.description})`).toBeCloseTo(balance, 2);
  });
}

// Balance just before `date` in the unfiltered ledger (0 when nothing precedes it).
function balanceBefore(all: LedgerRow[], date: Date): number {
  const earlier = all.filter(r => r.date.getTime() < date.getTime());
  return earlier.length ? earlier[earlier.length - 1].balance : 0;
}

test.describe('Account Ledger - selected account', () => {
  let ledgerPage: LedgerPage;

  test.beforeEach(async ({ sharedPage }) => {
    const accounts = await findLedgerAccounts(sharedPage);
    test.skip(!accounts.ledgerAccount, 'The logged-in customer has no accounts');
    ledgerAccount = accounts.ledgerAccount!;
    allAccounts = accounts.allAccounts;
    ledgerPage = await openLedgerFor(sharedPage, ledgerAccount);
  });

  test('PCLED001 - Verify that the Account Ledger page should load from the sidebar after selecting an account', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
    expect(sharedPage.url()).toContain(LedgerLocators.ledgerUrl);
    await expect(sharedPage.getByRole('heading', { name: LedgerLocators.ledgerHeading, level: 1 })).toBeVisible();
    await ledgerPage.waitForText(LedgerLocators.ledgerSubtitle);
  });

  test('PCLED002 - Verify that the ledger table should display its columns', { tag: ['@regression'] }, async () => {
    test.skip((await ledgerPage.ledgerRows().count()) === 0, 'No transactions on the test account');
    await ledgerPage.verifyColumns(LedgerLocators.columns);
  });

  test('PCLED003 - Verify that the transaction count should match the rows listed and the Starting Balance should be zero', { tag: ['@regression'] }, async () => {
    const rows = await ledgerPage.ledgerRows().count();
    test.skip(rows === 0, 'No transactions on the test account');
    const total = await ledgerPage.getShowingTotal();
    expect(rows).toBe(Math.min(total, 10));
    expect(await ledgerPage.getStartingBalance()).toBe(0);
  });

  test('PCLED004 - Verify that each Balance should equal the previous Balance plus Charge minus Payment, ending at the Closing Balance', { tag: ['@sanity', '@regression'] }, async () => {
    const rows = await ledgerPage.readAllRows();
    test.skip(rows.length === 0, 'No transactions on the test account');
    expectRunningBalance(rows, await ledgerPage.getStartingBalance());
    expect(await ledgerPage.getClosingBalance()).toBeCloseTo(rows[rows.length - 1].balance, 2);
  });

  // Closing Balance = unpaid invoice balances - unallocated payment credits (2026-11-17: a
  // customer with $100 "Unallocated payment credit" rows closes $1,000 below its unpaid invoices).
  test('PCLED005 - Verify that the Closing Balance should equal the total Balance of the unpaid invoices on My Invoices', { tag: ['@regression'] }, async ({ sharedPage }) => {
    test.skip((await ledgerPage.ledgerRows().count()) === 0, 'No transactions on the test account');
    const closing = await ledgerPage.getClosingBalance();
    const credits = (await ledgerPage.readAllRows())
      .filter(r => r.description.startsWith(LedgerLocators.unallocatedCreditDescription))
      .reduce((sum, r) => sum + r.payment, 0);
    const invoicePage = new InvoicePage(sharedPage);
    await invoicePage.navigateToMyInvoices();
    await invoicePage.resetInvoiceFilters();
    await invoicePage.setPageSize('20');
    // Sum the Balance column over every page of unpaid invoices (any account, any count).
    // Each page is read only once its "Showing X to Y of N invoices" range is on screen: a fixed
    // wait after Next / the page-size change re-read the previous page on a slow portal and
    // double-counted it (2026-12-07: unpaid summed to 822.40, then 612.40, for the same data).
    const showing = sharedPage.getByText(InvoiceLocators.showingText).first();
    const range = async () => {
      const m = (await showing.innerText()).match(/Showing\s+(\d+)\s+to\s+(\d+)\s+of\s+(\d+)/);
      return m ? { from: Number(m[1]), to: Number(m[2]), total: Number(m[3]) } : undefined;
    };
    const readPage = async (from: number) => {
      await invoicePage.waitForInvoicesLoaded();
      // The page is in place once its range starts at `from` and spans exactly the rows listed.
      await expect.poll(async () => {
        const r = await range();
        const rows = await invoicePage.invoiceRows().count();
        return r !== undefined && r.from === from && r.to - r.from + 1 === rows;
      }, { timeout: 30_000 }).toBe(true);
      const r = (await range())!;
      const sum = (await invoicePage.getColumnTexts(6)).reduce((s, b) => s + invoicePage.parseAmount(b), 0);
      return { ...r, sum };
    };
    let unpaid = 0;
    let counted = 0;
    let total = 0;
    if (await invoicePage.invoiceRows().count() > 0) {
      const next = sharedPage.getByRole('button', { name: InvoiceLocators.nextPageButton, exact: true });
      let from = 1;
      for (;;) {
        const page = await readPage(from);
        unpaid += page.sum;
        counted += page.to - page.from + 1;
        total = page.total;
        if (page.to >= page.total || !(await next.isVisible()) || !(await next.isEnabled())) break;
        await next.click();
        from = page.to + 1;
      }
    }
    expect(counted, 'every unpaid invoice summed exactly once').toBe(total);
    expect(closing).toBeCloseTo(round(unpaid - credits), 2);
  });

  test('PCLED006 - Verify that transactions should be listed oldest date first', { tag: ['@regression'] }, async () => {
    const times = (await ledgerPage.readAllRows()).map(r => r.date.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  test('PCLED007 - Verify that unpaid transactions should show no payer, Paid Date or Payment', { tag: ['@regression'] }, async () => {
    const rows = await ledgerPage.readAllRows();
    test.skip(rows.length === 0, 'No transactions on the test account');
    for (const row of rows) {
      if (row.paidBy === LedgerLocators.noValue) {
        expect(row.paidDate, row.description).toBe(LedgerLocators.noValue);
        expect(row.payment, row.description).toBe(0);
      } else {
        expect(new Date(row.paidDate).getTime(), `${row.description} Paid Date`).toBeGreaterThanOrEqual(row.date.getTime());
      }
    }
  });

  // Since 2026-11-18 the ledger of an account also lists its sub-accounts' transactions
  // (Commercial shows "Invoice 000001 — Income" from its Income sub-account), so a row may name
  // the selected account or one of its sub-accounts - but never another switcher account.
  test('PCLED008 - Verify that only transactions of the selected account and its sub-accounts should be listed', { tag: ['@regression'] }, async () => {
    const rows = await ledgerPage.readAllRows();
    test.skip(rows.length === 0, 'No transactions on the test account');
    const own = accountName(ledgerAccount);
    const others = new Set(allAccounts.map(accountName).filter(name => name !== own));
    const names = rows.map(row => row.description.split('—').pop()!.trim());
    expect(names, 'rows of the selected account itself').toContain(own);
    for (const [i, name] of names.entries()) {
      expect(others.has(name), `${rows[i].description} belongs to another switcher account`).toBe(false);
    }
  });

  test('PCLED009 - Verify that searching by invoice number should show only that transaction', { tag: ['@sanity', '@regression'] }, async () => {
    const rows = await ledgerPage.readRows();
    const invoice = rows.map(r => r.description.match(/Invoice (\d+)/)?.[1]).find(Boolean);
    test.skip(!invoice, 'No invoice transactions on the test account');
    await ledgerPage.searchLedger(invoice!);
    const found = await ledgerPage.readRows();
    expect(found.length).toBe(1);
    expect(found[0].description).toContain(`Invoice ${invoice}`);
    expect(await ledgerPage.getShowingTotal()).toBe(1);
  });

  test('PCLED010 - Verify that the search should be case-insensitive', { tag: ['@regression'] }, async () => {
    const rows = await ledgerPage.readAllRows();
    test.skip(rows.length === 0, 'No transactions on the test account');
    const name = accountName(ledgerAccount);
    // Sub-account rows (see PCLED008) don't contain the account name, so count only matching rows.
    const expected = rows.filter(r => r.description.toLowerCase().includes(name.toLowerCase())).length;
    for (const text of [name.toUpperCase(), name.toLowerCase()]) {
      await ledgerPage.searchLedger(text);
      expect(await ledgerPage.getShowingTotal(), `search "${text}"`).toBe(expected);
    }
  });

  test('PCLED011 - Verify that a search with no match should show the empty state', { tag: ['@regression'] }, async () => {
    await ledgerPage.searchLedger('nomatch999');
    await expect(ledgerPage.ledgerRows()).toHaveCount(0);
    await ledgerPage.waitForText(LedgerLocators.emptyStateText);
    await ledgerPage.waitForText(LedgerLocators.emptyStateHint);
  });

  test('PCLED012 - Verify that a Start Date should hide earlier transactions and carry their balance into the Starting Balance', { tag: ['@sanity', '@regression'] }, async () => {
    const all = await ledgerPage.readAllRows();
    const closing = await ledgerPage.getClosingBalance().catch(() => 0);
    const later = all.find(r => r.date.getTime() > all[0]?.date.getTime());
    test.skip(!later, 'Need transactions on at least two dates');
    await ledgerPage.pickDate(0, later!.date);
    expect(new Date(await ledgerPage.startDate().inputValue()).getTime()).toBe(later!.date.getTime());
    const filtered = await ledgerPage.readAllRows();
    expect(filtered.length).toBe(all.filter(r => r.date >= later!.date).length);
    expect(await ledgerPage.getStartingBalance()).toBeCloseTo(balanceBefore(all, later!.date), 2);
    expect(await ledgerPage.getClosingBalance()).toBeCloseTo(closing, 2);
  });

  test('PCLED013 - Verify that an End Date should hide later transactions and close on their running balance', { tag: ['@regression'] }, async () => {
    const all = await ledgerPage.readAllRows();
    test.skip(all.length < 2, 'Need at least two transactions');
    const end = all[0].date;
    await ledgerPage.pickDate(1, end);
    const filtered = await ledgerPage.readAllRows();
    const expected = all.filter(r => r.date <= end);
    expect(filtered.length).toBe(expected.length);
    expect(await ledgerPage.getClosingBalance()).toBeCloseTo(expected[expected.length - 1].balance, 2);
  });

  test('PCLED014 - Verify that the same Start and End Date should include that day only', { tag: ['@regression'] }, async () => {
    const all = await ledgerPage.readAllRows();
    test.skip(all.length === 0, 'No transactions on the test account');
    const day = all[all.length - 1].date;
    await ledgerPage.pickDate(0, day);
    await ledgerPage.pickDate(1, day);
    const filtered = await ledgerPage.readAllRows();
    expect(filtered.length).toBe(all.filter(r => r.date.getTime() === day.getTime()).length);
    for (const row of filtered) {
      expect(row.date.getTime()).toBe(day.getTime());
    }
  });

  test('PCLED015 - Verify that the calendars should not allow an End Date before the Start Date', { tag: ['@regression'] }, async () => {
    const start = new Date(2026, 9, 6);
    await ledgerPage.pickDate(0, start);
    await ledgerPage.openCalendar(1, start);
    await expect(ledgerPage.dayButton(new Date(start.getTime() - DAY))).toHaveAttribute('aria-disabled', 'true');
    await ledgerPage.dayButton(start).click();   // closes the picker
    await ledgerPage.waitForTime(2000);

    await ledgerPage.openCalendar(0, start);
    await expect(ledgerPage.dayButton(new Date(start.getTime() + DAY))).toHaveAttribute('aria-disabled', 'true');
    await ledgerPage.dayButton(start).click();
  });

  test('PCLED016 - Verify that the date fields should be read-only and filled only from the calendar', { tag: ['@regression'] }, async () => {
    await expect(ledgerPage.startDate()).toHaveAttribute('readonly', /.*/);
    await expect(ledgerPage.endDate()).toHaveAttribute('readonly', /.*/);
  });

  test('PCLED017 - Verify that clearing the dates should restore the full ledger', { tag: ['@regression'] }, async () => {
    const total = await ledgerPage.getShowingTotal().catch(() => 0);
    const all = await ledgerPage.readAllRows();
    test.skip(all.length === 0, 'No transactions on the test account');
    const last = all[all.length - 1].date;
    await ledgerPage.pickDate(0, last);
    await ledgerPage.pickDate(1, last);
    await ledgerPage.clearDate(LedgerLocators.clearEndDateButton);
    await ledgerPage.clearDate(LedgerLocators.clearStartDateButton);
    await expect(ledgerPage.startDate()).toHaveValue('');
    await expect(ledgerPage.endDate()).toHaveValue('');
    expect(await ledgerPage.getShowingTotal()).toBe(total);
    expect(await ledgerPage.getStartingBalance()).toBe(0);
  });

  test('PCLED018 - Verify that Paid By should list the payers and filter the paid transactions to the chosen one', { tag: ['@regression'] }, async () => {
    const all = await ledgerPage.readAllRows();
    const payers = [...new Set(all.map(r => r.paidBy).filter(p => p !== LedgerLocators.noValue))];
    test.skip(payers.length === 0, 'No paid transactions on the test account');
    const options = await ledgerPage.getPaidByOptions();
    expect(options[0]).toBe(LedgerLocators.paidByAll);
    for (const payer of payers) {
      expect(options).toContain(payer);
    }
    await ledgerPage.selectPaidBy(payers[0]);
    // Observation: unpaid rows ("—") stay listed under a payer filter.
    for (const row of await ledgerPage.readAllRows()) {
      expect([payers[0], LedgerLocators.noValue]).toContain(row.paidBy);
    }
  });

  test('PCLED019 - Verify that the running balance should continue across pages', { tag: ['@regression'] }, async () => {
    const total = await ledgerPage.getShowingTotal().catch(() => 0);
    test.skip(total <= 5, 'Need more than five transactions to paginate');
    const closing = await ledgerPage.getClosingBalance();
    await ledgerPage.setPageSize('5');
    await expect(ledgerPage.ledgerRows()).toHaveCount(5);
    const firstPage = await ledgerPage.readRows();
    await ledgerPage.paginationButton(LedgerLocators.nextPageButton).click();
    await ledgerPage.waitForTime(2000);
    await expect(ledgerPage.paginationButton('Page 2')).toHaveAttribute('aria-current', 'page');
    const secondPage = await ledgerPage.readRows();
    expectRunningBalance(secondPage, firstPage[firstPage.length - 1].balance);
    expect(await ledgerPage.getClosingBalance()).toBeCloseTo(closing, 2);
  });

  test('PCLED020 - Verify that reloading the page should reset the filters', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const all = await ledgerPage.readRows();
    test.skip(all.length === 0, 'No transactions on the test account');
    await ledgerPage.searchLedger('nomatch999');
    await ledgerPage.pickDate(0, all[0].date);
    await sharedPage.reload();
    await ledgerPage.waitForHeading(LedgerLocators.ledgerHeading);
    await ledgerPage.waitForTime(3000);
    // The filter row starts collapsed after a reload (since 2026-12-01); open it to read the fields.
    await ledgerPage.openFilters();
    await expect(ledgerPage.searchBox()).toHaveValue('');
    await expect(ledgerPage.startDate()).toHaveValue('');
    await expect(ledgerPage.ledgerRows()).toHaveCount(Math.min(await ledgerPage.getShowingTotal(), 10));
  });
});

// Changed 2026-12-01: the ledger can no longer be opened in All Accounts mode - the URL now
// redirects to Home (it used to list every account's transactions). PCLED022 checks the redirect;
// PCLED023-025 tested that cross-account ledger and are skipped until it comes back.
test('PCLED022 - Verify that opening the ledger by URL in All Accounts mode should redirect to Home', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const landed = await new DashboardPage(sharedPage).openUrlInAllAccountsMode(LedgerLocators.ledgerUrl);
  expect(landed).not.toContain(LedgerLocators.ledgerUrl);
  await expect(sharedPage.getByRole('complementary').getByRole('link', { name: LedgerLocators.ledgerHeading })).toHaveCount(0);
});

test.describe('Account Ledger - All Accounts', () => {
  test.skip(true, 'All Accounts mode redirects the ledger to Home since 2026-12-01 (see PCLED022)');
  let ledgerPage: LedgerPage;

  test.beforeEach(async ({ sharedPage }) => {
    ledgerPage = await openLedgerForAllAccounts(sharedPage);
  });

  test('PCLED023 - Verify that searching by payer name should list that payer\'s transactions', { tag: ['@regression'] }, async () => {
    const all = await ledgerPage.readAllRows();
    // A payer whose name does not appear in any description, so matches must come from Paid By
    const payer = [...new Set(all.map(r => r.paidBy))]
      .find(p => p !== LedgerLocators.noValue && !all.some(r => r.description.toLowerCase().includes(p.toLowerCase())));
    test.skip(!payer, 'No payer name distinct from the descriptions');
    await ledgerPage.searchLedger(payer!);
    const found = await ledgerPage.readAllRows();
    const paidByPayer = (r: { paidBy: string }) => r.paidBy.toLowerCase().includes(payer!.toLowerCase());
    expect(found.filter(paidByPayer).length).toBe(all.filter(paidByPayer).length);
    // Search also matches the invoice's (hidden) customer, so that customer's unpaid
    // invoices ("—") come back too - observed 2026-10-27 (#000054 for "New customer1").
    for (const row of found) {
      if (!paidByPayer(row)) {
        expect(row.paidBy, row.description).toBe(LedgerLocators.noValue);
      }
    }
  });

  test('PCLED024 - Verify that the running balance should be consistent across every page of all accounts', { tag: ['@regression'] }, async () => {
    const rows = await ledgerPage.readAllRows();
    test.skip(rows.length === 0, 'No transactions');
    expectRunningBalance(rows, await ledgerPage.getStartingBalance());
    expect(await ledgerPage.getClosingBalance()).toBeCloseTo(rows[rows.length - 1].balance, 2);
  });

  // Known bug (2026-10-27): with Start Date 10/01/2026 the Starting Balance is 1,612.40
  // instead of 1,512.40 and the Closing Balance becomes 802.40 instead of 702.40.
  // Same check passes on a single account (PCLED012). test.fail() flags it once fixed.
  test('PCLED025 - Verify that a Start Date should carry the correct Starting Balance and keep the Closing Balance in All Accounts mode', { tag: ['@regression'] }, async () => {
    test.fail();
    const all = await ledgerPage.readAllRows();
    // The bug needs transactions from several accounts; with one account All Accounts mode is
    // the single-account ledger (PCLED012) and the test would "unexpectedly pass".
    const accounts = new Set(all.map(r => r.description.split('—').pop()!.trim()));
    test.skip(accounts.size < 2, 'Customer needs transactions on at least two accounts');
    const closing = await ledgerPage.getClosingBalance();
    // A date in the middle of the ledger, so balance has been carried in
    const start = all[Math.floor(all.length / 2)]?.date;
    test.skip(!start, 'No transactions');
    await ledgerPage.pickDate(0, start);
    expect(await ledgerPage.getStartingBalance()).toBeCloseTo(balanceBefore(all, start), 2);
    expect(await ledgerPage.getClosingBalance()).toBeCloseTo(closing, 2);
  });
});

test('PCLED021 - Verify that an account with no transactions should show the empty state', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { emptyAccount } = await findLedgerAccounts(sharedPage);
  test.skip(!emptyAccount, 'The logged-in customer has no account without transactions');
  const ledgerPage = await openLedgerFor(sharedPage, emptyAccount!);
  await ledgerPage.waitForText(LedgerLocators.emptyStateText);
  await expect(ledgerPage.ledgerRows()).toHaveCount(0);
  await expect(sharedPage.getByText(LedgerLocators.closingBalanceLabel, { exact: true })).toHaveCount(0);
});

test('PCLED026 - Verify that an unauthenticated user should be redirected away from the Account Ledger', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    await freshPage.goto(`${config.customerPortalUrl}${LedgerLocators.ledgerUrl}`, { timeout: 30000 });
    await freshPage.waitForTimeout(3000);
    expect(freshPage.url()).not.toContain(LedgerLocators.ledgerUrl);
  } finally {
    await freshBrowser.close();
  }
});
