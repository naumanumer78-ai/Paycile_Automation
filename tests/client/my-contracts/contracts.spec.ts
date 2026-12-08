import { chromium } from '@playwright/test';
import { test, expect } from '../../../fixtures/client/auth';
import { DashboardPage } from '../../../Pages/client/dashboard/DashboardPage';
import { ContractsPage, ContractRow } from '../../../Pages/client/my-contracts/ContractsPage';
import { ContractsLocators } from '../../../locators/client/my-contracts/ContractsLocators';
import { DashboardLocators } from '../../../locators/client/dashboard/DashboardLocators';
import config from '../../../config';

// Linked account with one Active, one Suspended and one Terminated contract (2026-10-27).
const CONTRACT_ACCOUNT = 'Smoke Testing';
// The customer's own account, with no contracts.
const EMPTY_ACCOUNT = 'child residential · TestCustomer@yopmail.com';

// My Contracts is account-scoped in the sidebar and the selected account is sticky,
// so every test resets to All Accounts and re-selects the account it needs.
async function openMyContractsFor(sharedPage: import('@playwright/test').Page, account: string) {
  const dashboardPage = new DashboardPage(sharedPage);
  const contractsPage = new ContractsPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await dashboardPage.selectAccount(account);
  await contractsPage.navigateToMyContracts();
  await contractsPage.resetContractFilters();
  return contractsPage;
}

// In "All Accounts" mode there is no sidebar link, but the URL lists every account's contracts.
async function openMyContractsForAllAccounts(sharedPage: import('@playwright/test').Page) {
  const dashboardPage = new DashboardPage(sharedPage);
  const contractsPage = new ContractsPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await contractsPage.openMyContractsByUrl();
  await contractsPage.resetContractFilters();
  return contractsPage;
}

function toInputDate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${mm}/${dd}/${date.getFullYear()}`;
}

// The date filter keeps contracts whose effective period overlaps the chosen range.
function overlaps(row: ContractRow, start: Date | null, end: Date | null): boolean {
  return (!end || row.from.getTime() <= end.getTime()) && (!start || !row.to || row.to.getTime() >= start.getTime());
}

const key = (r: ContractRow) => `${r.name}|${r.account}|${r.status}|${r.from.getTime()}`;

test.describe('My Contracts - selected account', () => {
  let contractsPage: ContractsPage;

  test.beforeEach(async ({ sharedPage }) => {
    contractsPage = await openMyContractsFor(sharedPage, CONTRACT_ACCOUNT);
  });

  test('PCCON001 - Verify that the My Contracts page should load from the sidebar after selecting an account', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
    expect(sharedPage.url()).toContain(ContractsLocators.contractsUrl);
    await expect(sharedPage.getByRole('heading', { name: ContractsLocators.contractsHeading, level: 1 })).toBeVisible();
    await contractsPage.waitForText(ContractsLocators.contractsSubtitle);
  });

  test('PCCON002 - Verify that the All tab should be selected by default and its count should equal the sum of the status tabs', { tag: ['@regression'] }, async () => {
    await expect(contractsPage.tab(ContractsLocators.allTab)).toHaveClass(/active/);
    const [all, active, suspended, terminated] = await contractsPage.getAllTabCounts();
    expect(all).toBe(active + suspended + terminated);
    await expect(contractsPage.searchBox()).toHaveAttribute('placeholder', ContractsLocators.searchPlaceholder);
  });

  test('PCCON003 - Verify that the contracts table should display its columns', { tag: ['@regression'] }, async () => {
    test.skip((await contractsPage.contractRows().count()) === 0, 'No contracts on the test account');
    await contractsPage.verifyColumns(ContractsLocators.columns);
  });

  test('PCCON004 - Verify that the All tab count should match the number of contracts listed', { tag: ['@regression'] }, async () => {
    const count = await contractsPage.getTabCount(contractsPage.tab(ContractsLocators.allTab));
    test.skip(count === 0, 'No contracts on the test account');
    expect(await contractsPage.getShowingTotal()).toBe(count);
    await expect(contractsPage.contractRows()).toHaveCount(Math.min(count, 10));
  });

  test('PCCON005 - Verify that each status tab should list only contracts with that status and match its count', { tag: ['@sanity', '@regression'] }, async () => {
    const tabs = [ContractsLocators.activeTab, ContractsLocators.suspendedTab, ContractsLocators.terminatedTab];
    for (const [i, status] of ContractsLocators.statuses.entries()) {
      await contractsPage.openTab(tabs[i]);
      const rows = await contractsPage.readRows();
      expect(rows.length, `${status} rows`).toBe(Math.min(await contractsPage.getTabCount(contractsPage.tab(tabs[i])), 10));
      for (const row of rows) {
        expect(row.status, `${row.name} on the ${status} tab`).toBe(status);
      }
    }
  });

  test('PCCON006 - Verify that only contracts of the selected account should be listed', { tag: ['@regression'] }, async () => {
    const rows = await contractsPage.readRows();
    test.skip(rows.length === 0, 'No contracts on the test account');
    for (const row of rows) {
      expect(row.account).toBe(CONTRACT_ACCOUNT);
    }
  });

  test('PCCON007 - Verify that expanding a contract should show its Contract Lines and Documents', { tag: ['@sanity', '@regression'] }, async () => {
    const rows = contractsPage.contractRows();
    test.skip((await rows.count()) === 0, 'No contracts on the test account');
    const contract = await contractsPage.readRow(rows.first());
    const detail = await contractsPage.expandRow(rows.first());
    for (const column of ContractsLocators.linesColumns) {
      await expect(detail.getByRole('columnheader', { name: column, exact: true })).toBeVisible();
    }
    expect((await contractsPage.readLines(detail)).length).toBe(contract.lines);
    await expect(detail.getByText(ContractsLocators.documentsTitle, { exact: true })).toBeVisible();
    await expect(contractsPage.expandButton(rows.first())).toHaveAttribute('aria-expanded', 'true');
  });

  test('PCCON008 - Verify that a contract Total should equal the sum of its line totals and each line should be Qty x Unit Price', { tag: ['@regression'] }, async () => {
    const rows = await contractsPage.contractRows().all();
    test.skip(rows.length === 0, 'No contracts on the test account');
    for (const row of rows) {
      const contract = await contractsPage.readRow(row);
      const lines = await contractsPage.readLines(await contractsPage.expandRow(row));
      let sum = 0;
      for (const [service, , , qty, unitPrice, lineTotal] of lines) {
        const amount = contractsPage.parseAmount(lineTotal);
        expect(amount, `${contract.name} / ${service}`).toBeCloseTo(Number(qty) * contractsPage.parseAmount(unitPrice), 2);
        sum += amount;
      }
      expect(sum, `${contract.name} total`).toBeCloseTo(contract.total, 2);
    }
  });

  test('PCCON009 - Verify that expanding a second contract should collapse the first one', { tag: ['@regression'] }, async () => {
    const rows = contractsPage.contractRows();
    test.skip((await rows.count()) < 2, 'Need at least two contracts');
    await contractsPage.expandRow(rows.nth(0));
    await contractsPage.expandRow(rows.nth(1));
    await expect(contractsPage.linesRows()).toHaveCount(1);
    await expect(contractsPage.expandButton(rows.nth(0))).toHaveAttribute('aria-expanded', 'false');
  });

  test('PCCON010 - Verify that clicking the expand arrow again should collapse the contract lines', { tag: ['@regression'] }, async () => {
    const rows = contractsPage.contractRows();
    test.skip((await rows.count()) === 0, 'No contracts on the test account');
    await contractsPage.expandRow(rows.first());
    await contractsPage.expandButton(rows.first()).click();
    await expect(contractsPage.linesRows()).toHaveCount(0);
  });

  test('PCCON011 - Verify that searching by contract name should be case-insensitive', { tag: ['@sanity', '@regression'] }, async () => {
    const rows = await contractsPage.readRows();
    test.skip(rows.length === 0, 'No contracts on the test account');
    const name = rows[0].name;
    const expected = rows.filter(r => r.name.toLowerCase().includes(name.toLowerCase())).length;
    for (const text of [name.toUpperCase(), name.toLowerCase()]) {
      await contractsPage.searchContracts(text);
      const found = await contractsPage.readRows();
      expect(found.length, `search "${text}"`).toBe(expected);
      for (const row of found) {
        expect(row.name.toLowerCase()).toContain(name.toLowerCase());
      }
    }
  });

  test('PCCON012 - Verify that searching with no match should show the empty state', { tag: ['@regression'] }, async () => {
    const counts = await contractsPage.getAllTabCounts();
    await contractsPage.searchContracts('nomatch999');
    await expect(contractsPage.contractRows()).toHaveCount(0);
    await contractsPage.waitForText(ContractsLocators.emptyStateText);
    // Until 2026-11-17 the tab counts ignored the search; since then they follow it like My Invoices.
    expect(counts[0]).toBeGreaterThan(0);
    expect(await contractsPage.getAllTabCounts()).toEqual([0, 0, 0, 0]);
  });

  test('PCCON013 - Verify that clearing the search should restore the full list', { tag: ['@regression'] }, async () => {
    const before = (await contractsPage.readRows()).map(key);
    await contractsPage.searchContracts('nomatch999');
    await contractsPage.searchContracts('');
    expect((await contractsPage.readRows()).map(key)).toEqual(before);
  });

  test('PCCON014 - Verify that the search text should stay applied when switching status tabs', { tag: ['@regression'] }, async () => {
    const rows = await contractsPage.readRows();
    test.skip(rows.length === 0, 'No contracts on the test account');
    const name = rows[0].name;
    await contractsPage.searchContracts(name);
    await contractsPage.openTab(ContractsLocators.activeTab);
    await expect(contractsPage.searchBox()).toHaveValue(name);
    for (const row of await contractsPage.readRows()) {
      expect(row.status).toBe('Active');
      expect(row.name.toLowerCase()).toContain(name.toLowerCase());
    }
  });

  test('PCCON015 - Verify that a Start and End Date should list only contracts whose effective period overlaps the range', { tag: ['@sanity', '@regression'] }, async () => {
    const all = await contractsPage.readRows();
    test.skip(all.length === 0, 'No contracts on the test account');
    // Use the oldest contract's own period so at least one contract matches.
    const oldest = all.reduce((a, b) => (a.from <= b.from ? a : b));
    const start = oldest.from;
    const end = oldest.to ?? oldest.from;
    const expected = all.filter(r => overlaps(r, start, end)).map(key).sort();
    await contractsPage.setStartDate(toInputDate(start));
    await contractsPage.setEndDate(toInputDate(end));
    expect((await contractsPage.readRows()).map(key).sort()).toEqual(expected);
  });

  // Known bug (2026-11-18): a Start Date after an open-ended contract's Effective From hides it
  // (Smoke Testing's Active "Water_billing", 10/5/2026 - No end Date, vanishes for Start 10/6/2026),
  // although an open-ended contract overlaps every later range. test.fail() flags it once fixed.
  test('PCCON016 - Verify that a Start Date alone should hide contracts that ended before it and keep open-ended ones', { tag: ['@regression'] }, async () => {
    test.fail();
    const all = await contractsPage.readRows();
    test.skip(all.length === 0, 'No contracts on the test account');
    const latestFrom = new Date(Math.max(...all.map(r => r.from.getTime())));
    const start = new Date(latestFrom.getTime() + 24 * 60 * 60 * 1000);
    // Avoid a day that is some contract's last day - that boundary is PCCON031.
    while (all.some(r => r.to?.getTime() === start.getTime())) {
      start.setDate(start.getDate() + 1);
    }
    const expected = all.filter(r => overlaps(r, start, null)).map(key).sort();
    await contractsPage.setStartDate(toInputDate(start));
    expect((await contractsPage.readRows()).map(key).sort()).toEqual(expected);
  });

  // Was a known bug on 2026-10-27 (contract dropped when its Effective To equals the Start Date); fixed by 2026-11-18.
  test('PCCON031 - Verify that a contract whose Effective To equals the Start Date should still be listed', { tag: ['@regression'] }, async () => {
    const all = await contractsPage.readRows();
    const ended = all.find(r => r.to);
    test.skip(!ended, 'No contract with an end date');
    await contractsPage.setStartDate(toInputDate(ended!.to!));
    expect((await contractsPage.readRows()).map(key)).toContain(key(ended!));
  });

  test('PCCON017 -Verify that clearing the date filters should restore the full list', { tag: ['@regression'] }, async () => {
    const before = (await contractsPage.readRows()).map(key);
    test.skip(before.length === 0, 'No contracts on the test account');
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    await contractsPage.setStartDate(toInputDate(nextYear));
    await contractsPage.setStartDate('');
    expect((await contractsPage.readRows()).map(key)).toEqual(before);
  });

  // Until 2026-11-17 a later Start Date cleared the End Date; the datepickers now cap Start at End instead.
  test('PCCON018 - Verify that the Start Date calendar should not allow a day after the End Date', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await contractsPage.setEndDate('10/03/2026');
    await contractsPage.openStartCalendar();
    await expect(sharedPage.getByRole('button', { name: 'October 3, 2026', exact: true })).not.toHaveAttribute('aria-disabled', 'true');
    await expect(sharedPage.getByRole('button', { name: 'October 4, 2026', exact: true })).toHaveAttribute('aria-disabled', 'true');
    await expect(sharedPage.getByRole('button', { name: 'Next month' })).toHaveAttribute('aria-disabled', 'true');
    // Close the picker by picking an allowed day so the next test starts clean.
    await sharedPage.getByRole('button', { name: 'October 3, 2026', exact: true }).click();
    await expect(contractsPage.endDate()).toHaveValue('10/3/2026');
  });

  test('PCCON019 - Verify that contracts should be listed newest Effective From date first', { tag: ['@regression'] }, async () => {
    const rows = await contractsPage.readRows();
    const times = rows.map(r => r.from.getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  test('PCCON020 - Verify that every contract should have a valid effective period', { tag: ['@regression'] }, async () => {
    const rows = await contractsPage.readRows();
    test.skip(rows.length === 0, 'No contracts on the test account');
    for (const row of rows) {
      expect(Number.isNaN(row.from.getTime()), `${row.name} Effective From`).toBe(false);
      if (row.to) {
        expect(row.to.getTime(), `${row.name} Effective To`).toBeGreaterThanOrEqual(row.from.getTime());
      }
    }
  });
});

// Changed 2026-12-01: My Contracts can no longer be opened in All Accounts mode - the URL now
// redirects to Home (it used to list every account's contracts). PCCON021 checks the redirect;
// PCCON022-025 tested that cross-account list and are skipped until it comes back.
test('PCCON021 - Verify that opening My Contracts by URL in All Accounts mode should redirect to Home', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const landed = await new DashboardPage(sharedPage).openUrlInAllAccountsMode(ContractsLocators.contractsUrl);
  expect(landed).not.toContain(ContractsLocators.contractsUrl);
  await expect(sharedPage.getByRole('complementary').getByRole('link', { name: ContractsLocators.contractsHeading })).toHaveCount(0);
});

test.describe('My Contracts - All Accounts', () => {
  test.skip(true, 'All Accounts mode redirects My Contracts to Home since 2026-12-01 (see PCCON021)');
  let contractsPage: ContractsPage;

  test.beforeEach(async ({ sharedPage }) => {
    contractsPage = await openMyContractsForAllAccounts(sharedPage);
  });

  test('PCCON022 - Verify that searching by account name should list only that account\'s contracts', { tag: ['@regression'] }, async () => {
    await contractsPage.setPageSize('20');
    const all = await contractsPage.readRows();
    const expected = all.filter(r => r.account === CONTRACT_ACCOUNT).length;
    test.skip(expected === 0, `No ${CONTRACT_ACCOUNT} contracts`);
    await contractsPage.searchContracts(CONTRACT_ACCOUNT);
    const found = await contractsPage.readRows();
    expect(found.length).toBe(expected);
    for (const row of found) {
      expect(row.account).toBe(CONTRACT_ACCOUNT);
    }
  });

  test('PCCON023 - Verify that searching by contract code should find the contract', { tag: ['@regression'] }, async () => {
    await contractsPage.setPageSize('20');
    const withCode = (await contractsPage.readRows()).find(r => r.code !== '—' && r.code !== 'null');
    test.skip(!withCode, 'No contract with a code');
    await contractsPage.searchContracts(`  ${withCode!.code}  `);
    const found = await contractsPage.readRows();
    expect(found.length).toBeGreaterThan(0);
    for (const row of found) {
      expect(row.code).toBe(withCode!.code);
    }
  });

  test('PCCON024 - Verify that a page size of 5 should paginate the contracts and Next should show the rest', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const total = await contractsPage.getTabCount(contractsPage.tab(ContractsLocators.allTab));
    test.skip(total <= 5, 'Need more than five contracts to paginate');
    await contractsPage.setPageSize('5');
    await expect(contractsPage.contractRows()).toHaveCount(5);
    await expect(contractsPage.paginationButton(ContractsLocators.previousPageButton)).toBeDisabled();
    const firstPage = (await contractsPage.readRows()).map(key);

    await contractsPage.paginationButton(ContractsLocators.nextPageButton).click();
    await contractsPage.waitForTime(1500);
    const secondPage = (await contractsPage.readRows()).map(key);
    expect(secondPage.length).toBe(Math.min(total - 5, 5));
    expect(secondPage.filter(k => firstPage.includes(k))).toEqual([]);
    await expect(contractsPage.paginationButton('Page 2')).toHaveAttribute('aria-current', 'page');
    await expect(sharedPage.getByText(new RegExp(`Showing\\s+6\\s+to\\s+${Math.min(total, 10)}\\s+of\\s+${total}`))).toBeVisible();
    if (total <= 10) {
      await expect(contractsPage.paginationButton(ContractsLocators.nextPageButton)).toBeDisabled();
      await expect(contractsPage.paginationButton(ContractsLocators.lastPageButton)).toBeDisabled();
    }
  });

  test('PCCON025 - Verify that switching tabs should go back to page 1 and keep the page size', { tag: ['@regression'] }, async ({ sharedPage }) => {
    test.skip((await contractsPage.getTabCount(contractsPage.tab(ContractsLocators.allTab))) <= 5, 'Need more than five contracts to paginate');
    await contractsPage.setPageSize('5');
    const firstPage = (await contractsPage.readRows()).map(key);
    await contractsPage.paginationButton('Page 2').click();
    await contractsPage.waitForTime(1500);
    await contractsPage.openTab(ContractsLocators.activeTab);
    await contractsPage.openTab(ContractsLocators.allTab);
    expect((await contractsPage.readRows()).map(key)).toEqual(firstPage);
    await expect(sharedPage.locator(ContractsLocators.pageSizeSelect)).toHaveValue(/5/);
  });
});

// Moved out of the All Accounts group 2026-12-01: runs with an account selected instead.
test('PCCON026 - Verify that an unknown contractId in the URL should not expand any contract', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const contractsPage = await openMyContractsFor(sharedPage, CONTRACT_ACCOUNT);
  await contractsPage.openMyContractsByUrl('?contractId=999999&isPagination=false');
  await expect(contractsPage.linesRows()).toHaveCount(0);
  await expect(sharedPage.locator(`${ContractsLocators.expandRowButton}[aria-expanded="true"]`)).toHaveCount(0);
});

test('PCCON027 - Verify that the dashboard Active Contracts View button should open that contract expanded in My Contracts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const contractsPage = new ContractsPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  const viewRows = dashboardPage.section(DashboardLocators.activeContractsSection).getByRole('row')
    .filter({ has: sharedPage.getByRole('button', { name: ContractsLocators.dashboardViewButton, exact: true }) });
  test.skip((await viewRows.count()) === 0, 'No active contracts on the dashboard');
  const [name, account] = (await viewRows.first().locator('td').allInnerTexts()).map(t => t.trim());

  await viewRows.first().getByRole('button', { name: ContractsLocators.dashboardViewButton, exact: true }).click();
  await contractsPage.waitingForURL(`**${ContractsLocators.contractsUrl}**`);
  await contractsPage.waitForHeading(ContractsLocators.contractsHeading);
  await contractsPage.waitForTime(3000);

  // View silently switches the header account to the contract's account.
  expect(await dashboardPage.getSelectedAccountLabel()).toBe(account);
  await expect(contractsPage.tab(ContractsLocators.activeTab)).toHaveClass(/active/);
  const expanded = contractsPage.contractRows().filter({ has: sharedPage.locator(`${ContractsLocators.expandRowButton}[aria-expanded="true"]`) });
  await expect(expanded).toHaveCount(1);
  const contract = await contractsPage.readRow(expanded);
  expect([contract.name, contract.account, contract.status]).toEqual([name, account, 'Active']);
  await expect(contractsPage.linesRows()).toHaveCount(1);
});

test('PCCON028 - Verify that every dashboard Active Contract should appear as Active in My Contracts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  const dashboardRows = dashboardPage.section(DashboardLocators.activeContractsSection).getByRole('row')
    .filter({ has: sharedPage.getByRole('button', { name: ContractsLocators.dashboardViewButton, exact: true }) });
  const expected: string[][] = [];
  for (const row of await dashboardRows.all()) {
    expected.push((await row.locator('td').allInnerTexts()).slice(0, 2).map(t => t.trim()));
  }
  test.skip(expected.length === 0, 'No active contracts on the dashboard');

  const contractsPage = new ContractsPage(sharedPage);
  await contractsPage.openMyContractsByUrl();
  await contractsPage.resetContractFilters();
  await contractsPage.openTab(ContractsLocators.activeTab);
  await contractsPage.setPageSize('20');
  const active = (await contractsPage.readRows()).map(r => `${r.name}|${r.account}`);
  for (const [name, account] of expected) {
    expect(active, `${name} / ${account}`).toContain(`${name}|${account}`);
  }
});

test('PCCON029 - Verify that an account with no contracts should show zero counts and the empty state', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const contractsPage = await openMyContractsFor(sharedPage, EMPTY_ACCOUNT);
  expect(await contractsPage.getAllTabCounts()).toEqual([0, 0, 0, 0]);
  await contractsPage.waitForText(ContractsLocators.emptyStateText);
  await expect(contractsPage.contractRows()).toHaveCount(0);
});

test('PCCON030 - Verify that an unauthenticated user should be redirected away from My Contracts', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    await freshPage.goto(`${config.customerPortalUrl}${ContractsLocators.contractsUrl}`, { timeout: 30000 });
    await freshPage.waitForTimeout(3000);
    expect(freshPage.url()).not.toContain(ContractsLocators.contractsUrl);
  } finally {
    await freshBrowser.close();
  }
});
