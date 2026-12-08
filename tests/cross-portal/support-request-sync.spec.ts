import { Page } from '@playwright/test';
import { test, expect } from '../../fixtures/cross-portal/auth';
import { SuperAdminDashboardPage } from '../../Pages/superadmin/dashboard/DashboardPage';
import { SupportRequestsPage } from '../../Pages/superadmin/account-setup/SupportRequestsPage';
import { SystemSupportRequestsPage } from '../../Pages/superadmin/support-requests/SystemSupportRequestsPage';
import { SupportRequestsLocators as OrgL } from '../../locators/superadmin/account-setup/SupportRequestsLocators';
import { SystemSupportRequestsLocators as SysL } from '../../locators/superadmin/support-requests/SystemSupportRequestsLocators';
import { DashboardPage } from '../../Pages/client/dashboard/DashboardPage';
import { SupportRequestPage } from '../../Pages/client/dashboard/SupportRequestPage';
import { SupportRequestLocators as L } from '../../locators/client/dashboard/SupportRequestLocators';
import { CrossPortalTarget, resolveCrossPortalTarget } from '../../Pages/cross-portal/CrossPortalTarget';

// Cross-portal: a support request raised in the customer portal travels through the admin portal.
// Automated 2026-11-23.
//   customer creates it (only possible with a specific account selected)
//   → Account Setup › Support Requests (org admin queue) receives it, changes its status
//   → "Assign to System Admin" moves it to the sidebar's Support Requests page (System Admin queue)
//   → System Admin changes its status, then returns it to the org admin, who closes it.
// After every status change the customer's "My Support Requests" list is checked.
//
// REAL WRITES: one request with a unique description per run, on the customer's account (for
// TestCustomer: Nauman Umer Property › Commercial). Requests can't be deleted, so the flow ends
// with the request Closed; afterAll closes it if a failure stopped the flow earlier.

const STAMP = Date.now();
const PREFIX = 'Cross-portal support request';
const DESCRIPTION = `${PREFIX} ${STAMP}`;

let target: CrossPortalTarget;

test.describe.configure({ mode: 'serial', timeout: 300_000 });

// ── Admin portal ─────────────────────────────────────────────────────────────

// Org admin queue: Account Setup › Support Requests, Status "All". Returns the list items.
async function openOrgQueue(adminPage: Page) {
  await new SuperAdminDashboardPage(adminPage).switchToOrganization(target.orgName);
  const page = new SupportRequestsPage(adminPage);
  await page.openHub();
  await page.openSupportRequests();
  const { items } = await page.filterSupportStatus('All');
  return { page, items };
}

// System Admin queue: sidebar › Support Requests (/system-support-requests), Status "All".
async function openSystemQueue(adminPage: Page) {
  await new SuperAdminDashboardPage(adminPage).switchToOrganization(target.orgName);
  const page = new SystemSupportRequestsPage(adminPage);
  await page.open();
  const { items } = await page.filterStatus('All');
  return { page, items };
}

// A new (unviewed) ticket's menu reads "Manage New"; drop the badge to compare item names.
const withoutNewBadge = (items: string[]) => items.map(t => t.replace(new RegExp(`\\s+${OrgL.newBadge}$`), ''));

// ── Customer portal ──────────────────────────────────────────────────────────

async function openCustomerDashboard(clientPage: Page, account?: string) {
  const dashboard = new DashboardPage(clientPage);
  await dashboard.openDashboard();
  await dashboard.selectAllAccounts();
  if (account) await dashboard.selectAccount(account);
  return new SupportRequestPage(clientPage);
}

// The customer's own row for this run's request in "My Support Requests".
async function customerRow(clientPage: Page) {
  const support = await openCustomerDashboard(clientPage, target.clientTitle);
  const rows = await support.openMyRequests();
  const row = rows.find(r => r.description === DESCRIPTION);
  await support.closeDialog();
  return row;
}

async function expectCustomerStatus(clientPage: Page, expected: string) {
  const row = await customerRow(clientPage);
  expect(row, 'request is listed in My Support Requests').toBeTruthy();
  expect(row!.status, 'status the customer sees').toBe(expected);
}

test.beforeAll(async ({ clientPage }) => {
  target = await resolveCrossPortalTarget(clientPage);
});

// Clean-up: requests can't be deleted, so every request this suite created must end Closed.
// Closes this run's request if the flow stopped early, plus any leftover from an earlier failed
// run (same description prefix), in both admin queues.
test.afterAll(async ({ adminPage }) => {
  test.setTimeout(300_000);
  // Reopen the queue (Status "All") before each close: after a save the list reloads with the
  // Status filter following the newest activity, which hides the other leftovers.
  for (const open of [openOrgQueue, openSystemQueue]) {
    for (let i = 0; i < 10; i++) {
      const { page, items } = await open(adminPage);
      const leftover = items.find(it => it.description.startsWith(PREFIX) && it.status !== 'Closed');
      if (!leftover) break;
      await page.changeStatus(leftover.description, 'Closed');
      console.log(`Clean-up: closed support request "${leftover.description}"`);
    }
  }
});

// ── Tests ────────────────────────────────────────────────────────────────────

test('XPSR001 - Verify that the customer cannot create a support request while no account is selected (All Accounts)', { tag: ['@sanity', '@regression'] }, async ({ clientPage }) => {
  const support = await openCustomerDashboard(clientPage);
  await expect(support.card()).toBeVisible();
  await expect(support.supportRequestButton()).toBeVisible();
  await expect(support.supportRequestButton()).toBeDisabled();
  await support.supportRequestButton().click({ force: true }).catch(() => {});
  await expect(clientPage.locator(L.dialog)).toHaveCount(0);
});

test('XPSR002 - Verify that after selecting an account the customer can create a support request and sees it as Open', { tag: ['@sanity', '@regression'] }, async ({ clientPage }) => {
  const support = await openCustomerDashboard(clientPage, target.clientTitle);
  await expect(support.supportRequestButton()).toBeEnabled();

  await support.openCreateDialog();
  await expect(support.descriptionInput()).toHaveAttribute('placeholder', L.descriptionPlaceholder);
  await expect(support.descriptionInput()).toHaveAttribute('maxlength', L.descriptionMaxLength);
  await expect(support.submitButton()).toBeDisabled(); // description is required

  const response = await support.submitRequest(DESCRIPTION);
  expect(response.request().postDataJSON()).toMatchObject({ description: DESCRIPTION });

  const rows = await support.openMyRequests();
  expect(rows.find(r => r.description === DESCRIPTION)).toMatchObject({ status: 'Open', account: target.accountName });
  await support.closeDialog();
});

test('XPSR003 - Verify that the request reaches the org admin in Account Setup › Support Requests as Open', { tag: ['@sanity', '@regression'] }, async ({ adminPage }) => {
  const { page, items } = await openOrgQueue(adminPage);
  const ours = items.find(i => i.description === DESCRIPTION);
  expect(ours, 'request is in the org admin queue').toBeTruthy();
  expect(ours).toMatchObject({ status: 'Open', accountName: target.accountName });

  const row = (await page.getSupportRows()).find(r => r.description === DESCRIPTION);
  expect(row).toMatchObject({ account: target.accountName, status: 'Open' });
  expect(row!.customer).toContain(ours!.customerDisplayName);
  // Not yet viewed by an admin: the row's actions button carries the "New ticket" dot.
  await expect(page.supportRowFor(DESCRIPTION).locator(OrgL.newTicketDot)).toBeVisible();
  // ...and its menu's Manage item a "New" badge ("Manage New").
  const menu = await page.openSupportRowMenu(DESCRIPTION);
  expect(menu[0]).toBe(`Manage ${OrgL.newBadge}`);
  expect(withoutNewBadge(menu)).toEqual(OrgL.rowMenuItems);
  await adminPage.keyboard.press('Escape');
});

test('XPSR004 - Verify that the org admin can change the status to In Progress and the customer sees it', { tag: ['@sanity', '@regression'] }, async ({ adminPage, clientPage }) => {
  const { page } = await openOrgQueue(adminPage);
  await page.changeStatus(DESCRIPTION, 'In Progress');
  const { items } = await openOrgQueue(adminPage);
  expect(items.find(i => i.description === DESCRIPTION)?.status).toBe('InProgress');

  await expectCustomerStatus(clientPage, 'In Progress');
});

test('XPSR005 - Verify that "Assign to System Admin" moves the request to the System Admin Support Requests page', { tag: ['@sanity', '@regression'] }, async ({ adminPage, clientPage }) => {
  const { page } = await openOrgQueue(adminPage);
  await page.assignToSystemAdmin(DESCRIPTION);

  // Gone from the org admin queue...
  const org = await openOrgQueue(adminPage);
  expect(org.items.map(i => i.description)).not.toContain(DESCRIPTION);

  // ...and listed on the sidebar's Support Requests page, still In Progress.
  const sys = await openSystemQueue(adminPage);
  await expect(sys.page.pageTitle()).toHaveText(SysL.heading);
  const ours = sys.items.find(i => i.description === DESCRIPTION);
  expect(ours, 'request is in the System Admin queue').toBeTruthy();
  expect(ours).toMatchObject({ status: 'InProgress', isAssignedToSystemAdmin: true, accountName: target.accountName });
  // Newly escalated, so it is a new ticket for the System Admin too.
  await expect(sys.page.supportRowFor(DESCRIPTION).locator(OrgL.newTicketDot)).toBeVisible();
  expect(withoutNewBadge(await sys.page.openSupportRowMenu(DESCRIPTION))).toEqual(SysL.rowMenuItems);
  await adminPage.keyboard.press('Escape');

  // The customer's view doesn't change.
  await expectCustomerStatus(clientPage, 'In Progress');
});

test('XPSR006 - Verify that the System Admin can change the status to Resolved and the customer sees it', { tag: ['@regression'] }, async ({ adminPage, clientPage }) => {
  const { page } = await openSystemQueue(adminPage);
  await page.changeStatus(DESCRIPTION, 'Resolved');
  const { items } = await openSystemQueue(adminPage);
  expect(items.find(i => i.description === DESCRIPTION)?.status).toBe('Resolved');

  await expectCustomerStatus(clientPage, 'Resolved');
});

test('XPSR007 - Verify that "Return to Organization Admin" sends it back to Account Setup, where closing it shows Closed to the customer', { tag: ['@regression'] }, async ({ adminPage, clientPage }) => {
  const sys = await openSystemQueue(adminPage);
  await sys.page.returnToOrganizationAdmin(DESCRIPTION);
  const sysAfter = await openSystemQueue(adminPage);
  expect(sysAfter.items.map(i => i.description)).not.toContain(DESCRIPTION);

  const org = await openOrgQueue(adminPage);
  expect(org.items.find(i => i.description === DESCRIPTION)?.status).toBe('Resolved');
  await org.page.changeStatus(DESCRIPTION, 'Closed');

  await expectCustomerStatus(clientPage, 'Closed');
});
