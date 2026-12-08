import { chromium } from '@playwright/test';
import { test, expect } from '../../../fixtures/client/auth';
import { DashboardPage } from '../../../Pages/client/dashboard/DashboardPage';
import { DashboardLocators } from '../../../locators/client/dashboard/DashboardLocators';
import config from '../../../config';

const BASE_URL = config.customerPortalUrl;
// The test customer's own account with no invoices, so the account-specific tests never
// land on a payable row by accident. (Was "Oak Hill" until it was removed from this
// customer on dev on 2026-10-26.)
const TEST_ACCOUNT = 'child residential · TestCustomer@yopmail.com';
// How the account appears in table cells (switcher titles append " · <owner email>")
const ACCOUNT_NAME = TEST_ACCOUNT.split(' · ')[0];

// The selected account persists across page.goto() for the whole worker session (and
// Pay Now switches into the row's account), so every test starts from a clean
// "All Accounts" dashboard.
test.beforeEach(async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
});

// ── All Accounts dashboard ────────────────────────────────────────────────

test('PCD001 - Verify that the dashboard should load successfully after a valid login', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.verifyDashboardVisible();
  await expect(sharedPage.getByRole('heading', { name: DashboardLocators.dashboardHeading, level: 1 })).toBeVisible();
});

test('PCD002 - Verify that the sidebar should greet the logged-in user with their email address', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.verifySidebarGreeting(config.credentials.validEmail);
});

test('PCD003 - Verify that the account switcher should default to All Accounts with only Dashboard and My Account in the sidebar', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  expect(await dashboardPage.getSelectedAccountLabel()).toBe(DashboardLocators.allAccountsOption);
  const links = await dashboardPage.getSidebarLinkNames();
  expect(links).toContain(DashboardLocators.dashboardNavLink);
  expect(links).toContain(DashboardLocators.myAccountNavLink);
  for (const accountLink of DashboardLocators.accountScopedNavLinks) {
    expect(links).not.toContain(accountLink);
  }
});

test('PCD004 - Verify that the dashboard should display today\'s date', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.verifyTodaysDateVisible();
});

test('PCD005 - Verify that each announcement should be displayed with a Close button', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const alerts = dashboardPage.announcementAlerts();
  const count = await alerts.count();
  test.skip(count === 0, 'No active announcements for this customer');
  await dashboardPage.waitForTextStrict(DashboardLocators.announcementsSectionHeading);
  for (let i = 0; i < count; i++) {
    await expect(alerts.nth(i).getByRole('button', { name: DashboardLocators.closeButton })).toBeVisible();
  }
});

test('PCD006 - Verify that closing an announcement should hide it until the page is reloaded', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const alerts = dashboardPage.announcementAlerts();
  const countBefore = await alerts.count();
  test.skip(countBefore === 0, 'No active announcements for this customer');
  await dashboardPage.closeFirstAnnouncement();
  await expect(alerts).toHaveCount(countBefore - 1);
  await dashboardPage.openDashboard();
  await expect(alerts).toHaveCount(countBefore);
});

test('PCD007 - Verify that the Make a Payment section should display the Account, Invoice #, Due Date, Amount Due and Action columns', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.waitForHeading(DashboardLocators.makePaymentSection);
  await dashboardPage.verifyTableColumns(DashboardLocators.makePaymentSection, DashboardLocators.makePaymentColumns);
});

test('PCD008 - Verify that clicking Pay Now should open the Pay Invoice page for that invoice', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const rows = dashboardPage.makePaymentRows();
  test.skip((await rows.count()) === 0, 'No outstanding invoices for this customer');
  const invoiceNumber = (await rows.first().locator('td').nth(1).innerText()).replace(/\s+/g, '');
  await rows.first().getByRole('button', { name: DashboardLocators.payNowButton }).click();
  await dashboardPage.waitingForURL(`**${DashboardLocators.payInvoiceUrl}**`);
  await dashboardPage.waitForHeading(DashboardLocators.payInvoiceHeading);
  // The invoice number also repeats in the details block below, so check the page header.
  const payInvoiceHeader = sharedPage.getByRole('banner')
    .filter({ has: sharedPage.getByRole('heading', { name: DashboardLocators.payInvoiceHeading }) });
  await expect(payInvoiceHeader.getByText(`Invoice ${invoiceNumber}`, { exact: true })).toBeVisible();
});

test('PCD009 - Verify that Automatic Payments should ask the user to select a specific account in All Accounts mode', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.verifyAutopaySelectAccountMessage();
  await expect(sharedPage.getByRole('button', { name: DashboardLocators.setUpAutopayButton })).toHaveCount(0);
});

test('PCD010 - Verify that the Active Contracts section should display the Contract, Account, Code, Effective From, Effective To and Actions columns', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.waitForHeading(DashboardLocators.activeContractsSection);
  await dashboardPage.verifyTableColumns(DashboardLocators.activeContractsSection, DashboardLocators.activeContractsColumns);
});

test('PCD011 - Verify that the Purchase Insurance button should be disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await expect(dashboardPage.purchaseInsuranceButton()).toBeVisible();
  await expect(dashboardPage.purchaseInsuranceButton()).toBeDisabled();
});

test('PCD012 - Verify that clicking Learn More should open the What Is Insurance dialog and Got It should close it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.openInsuranceLearnMore();
  await dashboardPage.closeInsuranceDialog();
});

test('PCD013 - Verify that the Support Request button should be disabled in All Accounts mode', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await expect(dashboardPage.supportRequestButton()).toBeVisible();
  await expect(dashboardPage.supportRequestButton()).toBeDisabled();
});

test('PCD014 - Verify that clicking My Account in the sidebar should navigate to the My Account page', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.navigateToMyAccount();
  await dashboardPage.waitForHeading(DashboardLocators.myAccountNavLink);
});

// BUG (found 2026-12-01): "Collapse sidebar" works, but "Expand sidebar" does nothing - the sidebar
// stays 65px wide after repeated clicks; only a page reload restores it (verified 2026-12-01).
// test.fail() until it's fixed; remove it once this passes.
test('PCD015 - Verify that the sidebar should collapse and expand', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'BUG 2026-12-01: Expand sidebar does not re-expand the collapsed sidebar');
  const dashboardPage = new DashboardPage(sharedPage);
  const sidebar = sharedPage.getByRole('complementary');
  try {
    await dashboardPage.collapseSidebar();
    await sidebar.getByRole('link', { name: DashboardLocators.expandSidebarLink, exact: true }).click();
    await expect(sidebar.getByRole('link', { name: DashboardLocators.collapseSidebarLink, exact: true })).toBeVisible({ timeout: 10000 });
  } finally {
    // A reload is the only way back to the expanded sidebar (verified 2026-12-01); later tests need it.
    await sharedPage.reload();
    await dashboardPage.waitForHeading(DashboardLocators.dashboardHeading);
  }
});

test('PCD016 - Verify that searching the account switcher should filter the account list', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const term = ACCOUNT_NAME.split(' ')[0].toLowerCase();   // "child"
  await dashboardPage.searchAccounts(term);
  const titles = await dashboardPage.getAccountSwitcherItemTitles();
  expect(titles).toContain(TEST_ACCOUNT);
  for (const title of titles) {
    expect(title.toLowerCase()).toContain(term);
  }
});

test('PCD017 - Verify that searching the account switcher with no match should show a no-results message', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.searchAccounts('zzzzzz');
  await dashboardPage.verifyNoAccountsMatch('zzzzzz');
  expect(await dashboardPage.getAccountSwitcherItemTitles()).toHaveLength(0);
});

// ── Account-specific dashboard ────────────────────────────────────────────

test('PCD018 - Verify that selecting an account should show its name in the switcher and its address in the header', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.selectAccount(TEST_ACCOUNT);
  expect(await dashboardPage.getSelectedAccountLabel()).toBe(TEST_ACCOUNT);
  await dashboardPage.verifyAccountAddressLinkVisible();
});

test('PCD019 - Verify that selecting an account should show the account-specific sidebar links', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.selectAccount(TEST_ACCOUNT);
  const links = await dashboardPage.getSidebarLinkNames();
  for (const accountLink of DashboardLocators.accountScopedNavLinks) {
    expect(links).toContain(accountLink);
  }
});

test('PCD020 - Verify that the Make a Payment section should only list invoices for the selected account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.selectAccount(TEST_ACCOUNT);
  const accounts = await dashboardPage.getMakePaymentRowAccounts();
  if (accounts.length === 0) {
    await dashboardPage.verifyMakePaymentEmptyState();
  }
  for (const account of accounts) {
    expect(account).toBe(ACCOUNT_NAME);
  }
});

test('PCD021 - Verify that Automatic Payments should show the Set Up Autopay button for a selected account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.selectAccount(TEST_ACCOUNT);
  await dashboardPage.waitForButton(DashboardLocators.setUpAutopayButton);
  await expect(sharedPage.getByText(DashboardLocators.selectAccountForAutopayText)).toHaveCount(0);
});

test('PCD022 - Verify that the Support Request button should be enabled for a selected account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.selectAccount(TEST_ACCOUNT);
  await expect(dashboardPage.supportRequestButton()).toBeEnabled();
});

test('PCD023 - Verify that switching back to All Accounts should restore the All Accounts dashboard', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  await dashboardPage.selectAccount(TEST_ACCOUNT);
  await dashboardPage.selectAllAccounts();
  const links = await dashboardPage.getSidebarLinkNames();
  for (const accountLink of DashboardLocators.accountScopedNavLinks) {
    expect(links).not.toContain(accountLink);
  }
  await dashboardPage.verifyAutopaySelectAccountMessage();
});

// ── Security ──────────────────────────────────────────────────────────────

test('PCD024 - Verify that an unauthenticated user should be redirected away from the dashboard when accessing it directly', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    await freshPage.goto(`${BASE_URL}/dashboard`, { timeout: 30000 });
    await freshPage.waitForTimeout(3000);
    expect(freshPage.url()).not.toContain('/dashboard');
  } finally {
    await freshBrowser.close();
  }
});
