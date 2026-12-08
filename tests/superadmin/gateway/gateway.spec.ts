import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { GatewayPage } from '../../../Pages/superadmin/gateway/GatewayPage';
import { GatewayLocators as L } from '../../../locators/superadmin/gateway/GatewayLocators';
import config from '../../../config';

// Rewritten 2026-11-06 for the current hub: Organization Gateways moved to Organization Setup and
// Pending Merchant Credentials was added. Read-only.

async function openHub(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new GatewayPage(sharedPage);
  await page.closeModals();
  await page.openHub();
  return page;
}

test('PSGW001 - Verify that the Gateway sidebar link opens the hub with its title, breadcrumb and subtitle', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(page.pageTitle()).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
  await expect(sharedPage.getByText(L.subtitleText)).toBeVisible();
});

test('PSGW002 - Verify that the hub shows exactly the four cards, in order, each with its description, "Open" and "Manage"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await openHub(sharedPage);
  const labels = await sharedPage.locator('[role="button"][aria-label$=" configuration"]').evaluateAll(cs => cs.map(c => c.getAttribute('aria-label')));
  expect(labels).toEqual(L.cards.map(c => `${c.title} configuration`));
  for (const c of L.cards) {
    const card = sharedPage.locator(L.cardSelector(c.title));
    await expect(card.locator('h5'), c.title).toHaveText(c.title);
    await expect(card, c.title).toContainText(c.description);
    await expect(card.getByText(L.openLinkText, { exact: true }), c.title).toBeVisible();
    await expect(card.getByText(L.manageBadgeText, { exact: true }), c.title).toBeVisible();
  }
  await expect(sharedPage.locator(L.cardSelector('Organization Gateways'))).toHaveCount(0);
});

test('PSGW003 - Verify that each card opens its sub-page with its title and a "Home > Gateway > <page>" breadcrumb', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  for (const c of L.cards) {
    await page.openSubPage(c.title);
    expect(new URL(sharedPage.url()).pathname, c.title).toBe(c.url);
    await expect(page.pageTitle(), c.title).toHaveText(c.pageTitle);
    const crumbs = await page.getBreadcrumbItems();
    expect(crumbs.slice(0, 2), c.title).toEqual(L.breadcrumb);
    expect(crumbs[2], c.title).toBe(c.title);
  }
});

test('PSGW004 - Verify that the breadcrumb\'s "Gateway" link returns from a sub-page to the hub', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  await page.openSubPage('Gateways');
  await sharedPage.locator(L.breadcrumbNav).getByRole('link', { name: 'Gateway', exact: true }).click();
  await sharedPage.waitForURL(`**${L.pageUrl}`);
  await expect(page.card(L.cards[0].title)).toBeVisible();
});
