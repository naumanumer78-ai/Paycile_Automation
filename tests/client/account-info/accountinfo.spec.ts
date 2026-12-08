import { chromium } from '@playwright/test';
import { test, expect } from '../../../fixtures/client/auth';
import { DashboardPage } from '../../../Pages/client/dashboard/DashboardPage';
import { AccountInfoPage } from '../../../Pages/client/account-info/AccountInfoPage';
import { AccountInfoLocators } from '../../../locators/client/account-info/AccountInfoLocators';
import config from '../../../config';

// No hard-coded accounts (2026-11-17): works for whichever customer config.ts logs in as.
// Each account in the header switcher is opened once per worker and classified:
// - linked: managed by another customer (the "Managing" panel is shown);
// - noContactDetails: every contact field is "—".
// The main account is the first linked one (else the first account); tests that need a kind
// of account the customer doesn't have skip themselves.
type AccountProfile = { title: string; linked: boolean; noContactDetails: boolean };
const CONTACT_FIELDS = ['Primary Contact', 'Primary Email', 'Primary Phone', 'Website URL', 'Notes'];
let profiles: Promise<AccountProfile[]> | undefined;

function accountProfiles(sharedPage: import('@playwright/test').Page): Promise<AccountProfile[]> {
  return profiles ??= new DashboardPage(sharedPage).scanAccounts(async title => {
    const accountInfoPage = await openAccountInfoFor(sharedPage, title);
    const linked = (await accountInfoPage.managingPanel().count()) > 0;
    let noContactDetails = true;
    for (const label of CONTACT_FIELDS) {
      if ((await accountInfoPage.getFieldValue(label)) !== AccountInfoLocators.noValue) {
        noContactDetails = false;
        break;
      }
    }
    return { title, linked, noContactDetails };
  }).catch(error => {
    // Don't cache a failed scan (e.g. a network timeout): the next test or retry scans again
    // instead of every later test in this worker failing at once on the same rejected promise.
    profiles = undefined;
    throw error;
  });
}

async function mainAccount(sharedPage: import('@playwright/test').Page): Promise<AccountProfile | undefined> {
  const all = await accountProfiles(sharedPage);
  return all.find(p => p.linked) ?? all[0];
}

// Switcher titles are "<name> · <owner email>" except for some linked accounts.
const accountName = (title: string) => title.split(' · ')[0];

// Account Info is account-scoped and the selected account is sticky, so every
// test resets to All Accounts and re-selects the account it needs.
async function openAccountInfoFor(sharedPage: import('@playwright/test').Page, account: string) {
  const dashboardPage = new DashboardPage(sharedPage);
  const accountInfoPage = new AccountInfoPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await dashboardPage.selectAccount(account);
  await accountInfoPage.navigateToAccountInfo();
  return accountInfoPage;
}

test.describe('Account Info - linked account', () => {
  let accountInfoPage: AccountInfoPage;
  let main: AccountProfile;

  test.beforeEach(async ({ sharedPage }) => {
    const account = await mainAccount(sharedPage);
    test.skip(!account, 'The logged-in customer has no accounts');
    main = account!;
    accountInfoPage = await openAccountInfoFor(sharedPage, main.title);
  });

  test('PCAI001 - Verify that the Account Information page should load from the sidebar after selecting an account', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
    expect(sharedPage.url()).toContain(AccountInfoLocators.url);
    await expect(sharedPage.getByRole('heading', { name: AccountInfoLocators.heading, level: 1 })).toBeVisible();
    await accountInfoPage.waitForText(AccountInfoLocators.subtitle);
  });

  test('PCAI002 - Verify that the page should show the selected account name and its status', { tag: ['@sanity', '@regression'] }, async () => {
    await expect(accountInfoPage.root().getByText(AccountInfoLocators.accountEyebrow, { exact: true })).toBeVisible();
    await expect(accountInfoPage.accountName()).toHaveText(accountName(main.title));
    await expect(accountInfoPage.statusPill()).toHaveText('Active');
  });

  test('PCAI003 - Verify that the Account Info panel should list the contact and location fields in order', { tag: ['@regression'] }, async () => {
    await expect(accountInfoPage.root().getByRole('heading', { name: AccountInfoLocators.detailsPanelTitle, level: 3 })).toBeVisible();
    expect(await accountInfoPage.getFieldLabels()).toEqual(AccountInfoLocators.fieldLabels);
  });

  test('PCAI004 - Verify that the Primary Email and Primary Phone should be mailto and tel links', { tag: ['@regression'] }, async () => {
    const email = await accountInfoPage.getFieldValue('Primary Email');
    const phone = await accountInfoPage.getFieldValue('Primary Phone');
    test.skip(email === AccountInfoLocators.noValue || phone === AccountInfoLocators.noValue, 'Account has no email or phone');
    expect(email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
    await expect(accountInfoPage.fieldValue('Primary Email')).toHaveAttribute('href', `mailto:${email}`);
    expect(phone).toMatch(/^\+?\d[\d\s()-]{6,}$/);
    await expect(accountInfoPage.fieldValue('Primary Phone')).toHaveAttribute('href', `tel:${phone}`);
  });

  test('PCAI005 - Verify that the Website URL should open the site in a new tab', { tag: ['@regression'] }, async () => {
    const website = await accountInfoPage.getFieldValue('Website URL');
    test.skip(website === AccountInfoLocators.noValue, 'Account has no website');
    await expect(accountInfoPage.fieldValue('Website URL')).toHaveAttribute('href', website);
    await expect(accountInfoPage.fieldValue('Website URL')).toHaveAttribute('target', '_blank');
  });

  test('PCAI006 - Verify that the Address should open a Google Maps search for that address in a new tab', { tag: ['@regression'] }, async () => {
    const address = await accountInfoPage.getFieldValue('Address');
    await expect(accountInfoPage.fieldValue('Address')).toHaveAttribute('href', `${AccountInfoLocators.mapsSearchUrl}${encodeURIComponent(address)}`);
    await expect(accountInfoPage.fieldValue('Address')).toHaveAttribute('target', '_blank');
  });

  test('PCAI007 - Verify that the Address should contain every part of the address shown in the header', { tag: ['@regression'] }, async () => {
    const address = await accountInfoPage.getFieldValue('Address');
    const headerParts = (await accountInfoPage.getHeaderAddress()).split(',').map(p => p.trim()).filter(Boolean);
    test.skip(headerParts.length === 0, 'No address in the header');
    for (const part of headerParts) {
      expect(address, `header part "${part}"`).toContain(part);
    }
  });

  test('PCAI008 - Verify that a linked account should show the Managing panel with the owner matching the header', { tag: ['@regression'] }, async () => {
    test.skip(!main.linked, 'The logged-in customer has no linked account');
    await expect(accountInfoPage.managingPanel().getByRole('heading', { name: AccountInfoLocators.managingTitle })).toBeVisible();
    await expect(accountInfoPage.managingPanel()).toContainText(AccountInfoLocators.managingSubtitle);
    const owner = await accountInfoPage.getManagingOwner();
    expect(owner.name).not.toBe('');
    expect(owner.email).toBe(await accountInfoPage.getHeaderOwnerEmail());
  });

  test('PCAI009 - Verify that the page should be read-only', { tag: ['@regression'] }, async () => {
    await expect(accountInfoPage.root().locator('input, textarea, select, [contenteditable="true"]')).toHaveCount(0);
    await expect(accountInfoPage.root().getByRole('button')).toHaveCount(0);
  });

  test('PCAI010 - Verify that switching the account in the header should update the details without leaving the page', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
    const other = (await accountProfiles(sharedPage)).find(p => p.title !== main.title);
    test.skip(!other, 'The logged-in customer has only one account');
    const dashboardPage = new DashboardPage(sharedPage);
    await dashboardPage.selectAccount(other!.title);
    await accountInfoPage.waitForTime(3000);
    expect(sharedPage.url()).toContain(AccountInfoLocators.url);
    await expect(accountInfoPage.accountName()).toHaveText(accountName(other!.title));
    await expect(accountInfoPage.managingPanel()).toHaveCount(other!.linked ? 1 : 0);
  });

  test('PCAI011 - Verify that reloading the page should keep the selected account', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await sharedPage.reload();
    await accountInfoPage.waitForHeading(AccountInfoLocators.heading);
    await accountInfoPage.waitForTime(2000);
    expect(sharedPage.url()).toContain(AccountInfoLocators.url);
    await expect(accountInfoPage.accountName()).toHaveText(accountName(main.title));
    expect(await new DashboardPage(sharedPage).getSelectedAccountLabel()).toBe(main.title);
  });
});

test('PCAI012 - Verify that an account with no contact details should show dashes and the empty Managed By panel', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const bare = (await accountProfiles(sharedPage)).find(p => p.noContactDetails && !p.linked);
  test.skip(!bare, 'The logged-in customer has no own account without contact details');
  const accountInfoPage = await openAccountInfoFor(sharedPage, bare!.title);
  await expect(accountInfoPage.accountName()).toHaveText(accountName(bare!.title));
  for (const label of ['Primary Contact', 'Primary Email', 'Primary Phone', 'Website URL', 'Notes']) {
    await expect(accountInfoPage.fieldValue(label), label).toHaveText(AccountInfoLocators.noValue);
    // An empty value must not be rendered as a link
    await expect(accountInfoPage.field(label).locator('a'), label).toHaveCount(0);
  }
  const managedBy = accountInfoPage.root().locator('aside');
  await expect(managedBy.getByRole('heading', { name: AccountInfoLocators.managedByTitle })).toBeVisible();
  await expect(managedBy).toContainText(AccountInfoLocators.managedBySubtitle);
  await expect(managedBy).toContainText(AccountInfoLocators.managedByEmptyText);
});

test('PCAI013 - Verify that the Managing owner should match the Owner listed on My Account for each linked account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const linkedAccounts = (await accountProfiles(sharedPage)).filter(p => p.linked).map(p => p.title);
  test.skip(linkedAccounts.length === 0, 'The logged-in customer has no linked account');
  const owners: Record<string, { name: string; email: string }> = {};
  for (const account of linkedAccounts) {
    const accountInfoPage = await openAccountInfoFor(sharedPage, account);
    owners[account] = await accountInfoPage.getManagingOwner();
  }

  const dashboardPage = new DashboardPage(sharedPage);
  const accountInfoPage = new AccountInfoPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await accountInfoPage.openMyAccount();
  for (const account of linkedAccounts) {
    expect(await accountInfoPage.getAddedAccountOwner(accountName(account)), account).toEqual(owners[account]);
  }
});

test('PCAI014 - Verify that opening Account Information in All Accounts mode should redirect to My Account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const accountInfoPage = new AccountInfoPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await expect(sharedPage.getByRole('complementary').getByRole('link', { name: AccountInfoLocators.sidebarLink })).toHaveCount(0);
  await accountInfoPage.openAccountInfoByUrl();
  expect(sharedPage.url()).toContain(AccountInfoLocators.myAccountUrl);
  await expect(accountInfoPage.root()).toHaveCount(0);
});

test('PCAI015 - Verify that an unauthenticated user should be redirected away from Account Information', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    await freshPage.goto(`${config.customerPortalUrl}${AccountInfoLocators.url}`, { timeout: 30000 });
    await freshPage.waitForTimeout(3000);
    expect(freshPage.url()).not.toContain(AccountInfoLocators.url);
  } finally {
    await freshBrowser.close();
  }
});
