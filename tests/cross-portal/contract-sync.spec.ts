import { Page } from '@playwright/test';
import { test, expect } from '../../fixtures/cross-portal/auth';
import { SuperAdminDashboardPage } from '../../Pages/superadmin/dashboard/DashboardPage';
import { CustomersPage, money } from '../../Pages/superadmin/customers/CustomersPage';
import { CustomersLocators as L } from '../../locators/superadmin/customers/CustomersLocators';
import { DashboardPage } from '../../Pages/client/dashboard/DashboardPage';
import { ContractsPage } from '../../Pages/client/my-contracts/ContractsPage';
import { ContractsLocators as CL } from '../../locators/client/my-contracts/ContractsLocators';
import { CrossPortalTarget, resolveCrossPortalTarget } from '../../Pages/cross-portal/CrossPortalTarget';

// Cross-portal: the contracts linked to a customer in the admin portal (Customers › account ›
// customer › Contracts tab) must be the contracts the customer sees on the customer portal's
// My Contracts page. Automated 2026-11-24.
//
// READ-ONLY: nothing is created or changed; both portals are compared on the contracts that
// already exist. For TestCustomer@yopmail.com that is Nauman Umer Property › Commercial ›
// customer 6, which has 5 contracts (3 Active, 1 Suspended, 1 Terminated; two are both named
// "API Testing", so rows are matched on all their visible fields, not on the name alone).

let target: CrossPortalTarget;
let adminContracts: any[];     // GET /contracts/by-customer/{id}/with-lines (admin)
let adminRows: string[][];     // admin Contracts tab: Contract..Status (8 cells)

test.describe.configure({ mode: 'serial', timeout: 300_000 });

const lineTotal = (lines: any[]) => lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
const clean = (t: string) => t.replace(/\s+/g, ' ').trim();
// The visible fields both portals share: Contract, Account, Code, Relationship, Billing, Lines, Total, Status.
const rowKey = (cells: string[]) => cells.join(' | ');
const sorted = (rows: string[][]) => rows.map(rowKey).sort();

// Admin portal: org › Customers › account › the target customer (opens on the Contracts tab).
async function openTargetCustomer(adminPage: Page): Promise<CustomersPage> {
  await new SuperAdminDashboardPage(adminPage).switchToOrganization(target.orgName);
  const page = new CustomersPage(adminPage);
  const customers = await page.openAccount(target.accountName);
  expect(page.account(target.accountName).accountId, 'admin account matches the customer portal account').toBe(target.accountId);
  const customer = customers.find(c => c.customerId === target.customerId);
  expect(customer, `customer ${target.customerId} is listed under ${target.accountName}`).toBeTruthy();
  const { contracts } = await page.openCustomer(customer!.displayName);
  adminContracts = contracts;
  await expect(page.rows()).toHaveCount(contracts.length, { timeout: 30_000 });
  return page;
}

// Customer portal: select the target account, then My Contracts (All tab, up to 20 per page).
// Resolves with the unfiltered contracts GET the list was built from.
async function openClientContracts(clientPage: Page): Promise<{ contracts: ContractsPage; api: any }> {
  const dashboard = new DashboardPage(clientPage);
  const contracts = new ContractsPage(clientPage);
  await dashboard.openDashboard();
  await dashboard.selectAllAccounts();
  await dashboard.selectAccount(target.clientTitle);
  const response = clientPage.waitForResponse(r => r.request().method() === 'GET'
    && /\/api\/v1\/contracts\/by-customer\?/.test(r.url()) && !new URL(r.url()).searchParams.has('status'), { timeout: 60_000 });
  await contracts.navigateToMyContracts();
  const api = (await (await response).json()).data;
  await contracts.resetContractFilters();
  await contracts.setPageSize('20');
  await expect(contracts.contractRows()).toHaveCount(Math.min(api.totalCount, 20), { timeout: 30_000 });
  return { contracts, api };
}

async function clientRowCells(contracts: ContractsPage): Promise<string[][]> {
  const rows: string[][] = [];
  for (const row of await contracts.contractRows().all()) {
    rows.push((await row.locator('> td').allInnerTexts()).map(clean));
  }
  return rows;
}

test.beforeAll(async ({ clientPage }) => {
  target = await resolveCrossPortalTarget(clientPage);
});

test('XPCON001 - Verify that the admin Customers > Contracts tab lists the customer\'s contracts from the API', { tag: ['@sanity', '@regression'] }, async ({ adminPage }) => {
  const page = await openTargetCustomer(adminPage);
  test.skip(!adminContracts.length, `Customer ${target.customerId} has no contracts`);
  expect(adminContracts.every(c => c.customerId === target.customerId && c.accountId === target.accountId), 'every contract belongs to the target customer and account').toBe(true);

  adminRows = (await page.rowCells()).map(c => c.slice(1, 9));
  expect(adminRows).toEqual(adminContracts.map(c => [
    c.name, c.accountName, c.code || L.emptyValue, L.relationships[c.relationshipType], L.billingFrequencies[c.billingFrequency],
    String(c.lines.length), money(lineTotal(c.lines)), L.contractStatuses[c.status],
  ]));
  console.log(`Admin contracts for customer ${target.customerId}:\n${adminRows.map(r => `  ${rowKey(r)}`).join('\n')}`);
});

test('XPCON002 - Verify that the customer portal My Contracts page lists the same contracts as the admin portal', { tag: ['@sanity', '@regression'] }, async ({ clientPage }) => {
  test.skip(!adminContracts?.length, 'No admin contracts to compare');
  const { contracts, api } = await openClientContracts(clientPage);

  expect(api.totalCount, 'customer portal API total').toBe(adminContracts.length);
  expect(api.items.map((c: any) => c.contractId).sort(), 'same contract ids').toEqual(adminContracts.map(c => c.contractId).sort());
  expect(await contracts.getShowingTotal()).toBe(adminContracts.length);

  // Client cells: expand | Contract | Account | Code | Relationship | Billing | Lines | Total | Status | Effective
  const clientRows = await clientRowCells(contracts);
  expect(clientRows).toHaveLength(adminContracts.length);
  expect(sorted(clientRows.map(c => c.slice(1, 9)))).toEqual(sorted(adminRows));
});

test('XPCON003 - Verify that the customer portal status tab counts match the admin contract statuses', { tag: ['@regression'] }, async ({ clientPage }) => {
  test.skip(!adminContracts?.length, 'No admin contracts to compare');
  const { contracts } = await openClientContracts(clientPage);
  const count = (s: string) => adminContracts.filter(c => L.contractStatuses[c.status] === s).length;
  expect(await contracts.getAllTabCounts()).toEqual([adminContracts.length, count('Active'), count('Suspended'), count('Terminated')]);
});

test('XPCON004 - Verify that the customer portal shows each contract\'s effective dates as set in the admin portal', { tag: ['@regression'] }, async ({ clientPage }) => {
  test.skip(!adminContracts?.length, 'No admin contracts to compare');
  const { contracts } = await openClientContracts(clientPage);
  // The portal shows the stored UTC calendar day (end dates are saved as 23:59:59.999Z, so a
  // local-time conversion would push them a day later east of UTC). readRow parses "M/D/YYYY" as local.
  const day = (iso: string | null) => (iso ? new Date(iso.slice(0, 10) + 'T00:00:00').toDateString() : null);
  const expected = adminContracts.map(c => `${rowKey(adminRows[adminContracts.indexOf(c)])} | ${day(c.effectiveFromUtc)} – ${day(c.effectiveToUtc) ?? CL.noEndDateText}`).sort();
  const shown: string[] = [];
  for (const row of await contracts.contractRows().all()) {
    const cells = (await row.locator('> td').allInnerTexts()).map(clean);
    const r = await contracts.readRow(row);
    shown.push(`${rowKey(cells.slice(1, 9))} | ${r.from.toDateString()} – ${r.to ? r.to.toDateString() : CL.noEndDateText}`);
  }
  expect(shown.sort()).toEqual(expected);
});

test('XPCON005 - Verify that each contract\'s lines in the customer portal match the lines in the admin portal', { tag: ['@regression'] }, async ({ adminPage, clientPage }) => {
  test.skip(!adminContracts?.length, 'No admin contracts to compare');

  // Admin: expand each contract in turn; lines are Service, Description, UOM, Qty, Unit Price, Total, Status (+ Next Accrual, Actions).
  const page = await openTargetCustomer(adminPage);
  const adminLines = new Map<string, string[][][]>();
  for (let i = 0; i < adminContracts.length; i++) {
    const c = adminContracts[i];
    const row = page.rows().nth(i);
    const key = rowKey((await row.locator(':scope > td').allInnerTexts()).map(clean).slice(1, 9));
    await page.expand(row);
    const table = page.pane().locator('table table').first();
    await expect(table.locator('tbody tr')).toHaveCount(c.lines.length);
    const lines: string[][] = [];
    for (const line of await table.locator('tbody tr').all()) lines.push((await line.locator('td').allInnerTexts()).map(clean).slice(0, 7));
    expect(lines, `admin lines of "${c.name}" match the API`).toEqual(c.lines.map((l: any) => [
      l.serviceDisplayName, l.description ?? L.emptyValue, l.unitOfMeasure ?? L.emptyValue, String(l.quantity),
      money(l.unitPrice), money(l.unitPrice * l.quantity), l.isActive ? 'Active' : 'Inactive',
    ]));
    adminLines.set(key, [...(adminLines.get(key) ?? []), lines]);
    await page.expand(row); // collapse again so the next expanded table is the first one
    await expect(table).toBeHidden();
  }

  // Customer portal: expand each contract and find an admin contract with the same row and lines.
  const { contracts } = await openClientContracts(clientPage);
  for (const row of await contracts.contractRows().all()) {
    const key = rowKey((await row.locator('> td').allInnerTexts()).map(clean).slice(1, 9));
    const lines = (await contracts.readLines(await contracts.expandRow(row))).map(l => l.map(clean));
    const candidates = adminLines.get(key) ?? [];
    expect(candidates.map(c => JSON.stringify(c)), `customer portal lines of "${key}"`).toContainEqual(JSON.stringify(lines));
    await contracts.expandButton(row).click();
  }
});

// ── Known bugs (found 2026-11-24) ────────────────────────────────────────────

// Bug: contracts whose effective end date has passed stay "Active" in both portals; the
// "Expired" status (status 4, an "Expired" bucket in the portal's statusCounts) is never applied.
// Customer 6: Water_billing (ended 10/2/2026), numan umer (9/22/2026) and abc (9/8/2026) are all Active.
test('XPCON006 - Verify that a contract whose end date has passed is no longer shown as Active in either portal', { tag: ['@regression'] }, async ({ clientPage }) => {
  test.fail(true, 'Known bug (2026-11-24): contracts past their end date stay Active; none ever becomes Expired');
  test.skip(!adminContracts?.length, 'No admin contracts to compare');
  const today = new Date().toISOString().slice(0, 10);
  const ended = adminContracts.filter(c => c.effectiveToUtc && c.effectiveToUtc.slice(0, 10) < today);
  test.skip(!ended.length, 'No contract has ended yet');

  const adminActive = ended.filter(c => L.contractStatuses[c.status] === 'Active').map(c => `${c.name} (ended ${c.effectiveToUtc.slice(0, 10)})`);
  const { contracts } = await openClientContracts(clientPage);
  const clientActive = (await contracts.readRows())
    .filter(r => r.status === 'Active' && r.to && r.to.getTime() < new Date(`${today}T00:00:00`).getTime())
    .map(r => `${r.name} (ended ${r.to!.toLocaleDateString('en-US')})`);

  expect.soft(adminActive, 'admin: ended contracts still Active').toEqual([]);
  expect(clientActive, 'customer portal: ended contracts still Active').toEqual([]);
});

// Bug: a contract keeps a future accrual scheduled after its own end date, so the customer can
// still be charged for it. Customer 6: "numan umer" ended 9/22/2026 but its Delivery line's next
// accrual is 12/11/2026 (the line itself has no end date, so it outlives the contract).
test('XPCON007 - Verify that no line of an ended contract has an accrual scheduled after the contract end date', { tag: ['@regression'] }, async () => {
  test.fail(true, 'Known bug (2026-11-24): lines keep accruing after their contract ended (numan umer: ended 9/22/2026, next accrual 12/11/2026)');
  test.skip(!adminContracts?.length, 'No admin contracts to compare');
  const late = adminContracts.flatMap(c => c.lines
    .filter((l: any) => c.effectiveToUtc && l.nextAccrualDueUtc && l.nextAccrualDueUtc > c.effectiveToUtc)
    .map((l: any) => `${c.name} › ${l.serviceDisplayName}: contract ended ${c.effectiveToUtc.slice(0, 10)}, next accrual ${l.nextAccrualDueUtc.slice(0, 10)}`));
  expect(late).toEqual([]);
});
