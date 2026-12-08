import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { OrganizationSetupPage } from '../../../Pages/superadmin/organization-setup/OrganizationSetupPage';
import { OrganizationSetupLocators } from '../../../locators/superadmin/organization-setup/OrganizationSetupLocators';
import config from '../../../config';

// Rewritten 2026-11-03 for the redesigned hub (new heading, new card set). PSOS004-010
// covered the "No Active Organization" gate and are retired: a fresh context now already
// has an org active, so the gate can't be reached (see OrganizationSetupTestCases.md).
const TEST_ORG = config.superadminOrgs.readOnlyOrg;

async function openHub(sharedPage: any) {
  const dashboardPage = new SuperAdminDashboardPage(sharedPage);
  await dashboardPage.switchToOrganization(TEST_ORG);
  await dashboardPage.navigateToOrganizationSetup();
  return { dashboardPage, organizationSetupPage: new OrganizationSetupPage(sharedPage) };
}

test('PSOS001 - Verify that the Organization Setup page should show org-scoped heading and 4 setup cards', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { organizationSetupPage } = await openHub(sharedPage);

  await organizationSetupPage.verifyOrgHeadingVisible(TEST_ORG);
  await organizationSetupPage.verifySubtitleVisible();
  await organizationSetupPage.verifyBreadcrumbVisible();
  await organizationSetupPage.verifyAllSetupCardsVisible();
  expect(await organizationSetupPage.getSetupCardAriaLabels())
    .toEqual(OrganizationSetupLocators.setupCards.map(c => c.ariaLabel));
});

test('PSOS002 - Verify that each Organization Setup card should show a "Configure" link and "Setup" badge', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { organizationSetupPage } = await openHub(sharedPage);

  for (const card of OrganizationSetupLocators.setupCards) {
    await organizationSetupPage.verifyCardHasConfigureLinkAndBadge(card.ariaLabel);
  }
});

test('PSOS003 - Verify that clicking a setup card should navigate to its sub-page', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { dashboardPage, organizationSetupPage } = await openHub(sharedPage);

  for (const card of OrganizationSetupLocators.setupCards) {
    await dashboardPage.navigateToOrganizationSetup();
    await organizationSetupPage.clickSetupCard(card.ariaLabel);
    await organizationSetupPage.verifyOnSubPage(card.route);
  }
});

test('PSOS011 - Verify that each sub-page breadcrumb "Organization Setup" link should return to the hub', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { dashboardPage, organizationSetupPage } = await openHub(sharedPage);

  for (const card of OrganizationSetupLocators.setupCards) {
    await dashboardPage.navigateToOrganizationSetup();
    await organizationSetupPage.clickSetupCard(card.ariaLabel);
    await organizationSetupPage.clickBreadcrumbOrgSetupLink();
    await organizationSetupPage.verifyOnSubPage(OrganizationSetupLocators.pageUrl);
    await organizationSetupPage.verifyOrgHeadingVisible(TEST_ORG);
  }
});

for (const subRoute of OrganizationSetupLocators.removedSubRoutes) {
  test(`PSOS012 - Verify that the removed sub-route ${subRoute} should redirect to /dashboard`, { tag: ['@regression'] }, async ({ sharedPage }) => {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(TEST_ORG);
    const organizationSetupPage = new OrganizationSetupPage(sharedPage);
    await organizationSetupPage.navigateToSubRouteByUrl(subRoute);
    await expect(sharedPage).toHaveURL(/\/dashboard$/, { timeout: 30000 });
  });
}
