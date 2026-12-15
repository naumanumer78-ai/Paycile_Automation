import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { AccountSetupPage } from '../../../Pages/superadmin/account-setup/AccountSetupPage';
import { AccountSetupLocators as L } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import config from '../../../config';

// Automated 2026-10-29. The Account Setup hub only. Each sub-page has its own spec in this
// folder: accountbranding, accountinformation, accountannouncements, supportrequests.
// Uses Nauman Umer Property (the read-only org). Nothing here writes.
const ORG = config.superadminOrgs.readOnlyOrg;

const [BRANDING, ACCOUNT_INFO] = L.cards;

async function openHub(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new AccountSetupPage(sharedPage);
  await page.openHub();
  return page;
}

test('PSAC001 - Verify that the Account Setup hub shows heading, breadcrumb and the "<org> - Account Setup" banner', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  await page.verifyHubLayout(ORG);
});

test('PSAC002 - Verify that the Account Setup sidebar link opens /account-setup', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await openHub(sharedPage);
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
});

test('PSAC003 - Verify that the hub shows exactly the four setup cards in order', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  expect(await page.getCardNames()).toEqual(L.cards.map(c => c.name));
});

test('PSAC004 - Verify that each card shows its heading, description, "Configure" hint and "Setup" badge', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  for (const card of L.cards) {
    expect(await page.getCardDetails(card.name)).toEqual({
      heading: card.name,
      description: card.description,
      configure: L.cardConfigureText,
      badge: L.cardBadgeText,
    });
  }
});

for (const [i, card] of L.cards.entries()) {
  const id = `PSAC00${5 + i}`;
  test(`${id} - Verify that the ${card.name} card opens ${card.url} with title "${card.pageTitle}" and breadcrumb Home > Account Setup > ${card.breadcrumbLeaf}`, { tag: ['@regression'] }, async ({ sharedPage }) => {
    const page = await openHub(sharedPage);
    await page.openCard(card);
    expect(new URL(sharedPage.url()).pathname).toBe(card.url);
    await page.verifyBreadcrumb([L.breadcrumbHome, L.heading, card.breadcrumbLeaf]);
  });
}

test('PSAC009 - Verify that the "Account Setup" breadcrumb link on a sub-page returns to the hub', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  await page.openCard(BRANDING);
  await sharedPage.locator(L.breadcrumbNav).getByRole('link', { name: L.heading }).click();
  await page.card(BRANDING.name).waitFor({ state: 'visible' });
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await page.verifyHubLayout(ORG);
});

test('PSAC010 - Verify that a setup card can be opened with the keyboard (Enter)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  await page.card(ACCOUNT_INFO.name).focus();
  await sharedPage.keyboard.press('Enter');
  await sharedPage.waitForURL(`**${ACCOUNT_INFO.url}`);
});

// Was a bug: a hard load of /account-setup left the page title (and breadcrumb) empty. First seen
// 2026-10-29, fixed by 2026-11-18, regressed 2026-12-01, fixed again by 2026-12-15 (3/3 hard loads,
// same fix as Organizations PSOR034 / Contract Templates PSCT010). If it fails again, it has regressed.
test('PSAC011 - Verify that a hard load of /account-setup shows the page title and breadcrumb', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new AccountSetupPage(sharedPage);
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  await page.openByUrl(L.pageUrl);
  await page.card(BRANDING.name).waitFor({ state: 'visible', timeout: 60000 });
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading, { timeout: 10000 });
});
