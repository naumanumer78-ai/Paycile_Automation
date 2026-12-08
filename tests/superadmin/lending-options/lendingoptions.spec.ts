import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { LendingOptionsPage } from '../../../Pages/superadmin/lending-options/LendingOptionsPage';
import { LendingOptionsLocators as L } from '../../../locators/superadmin/lending-options/LendingOptionsLocators';
import config from '../../../config';

// Automated 2026-11-06. Lending Options is a sidebar link to an external loan application, not a
// portal page. The tests only check the link and that it opens in a new tab; nothing is filled in
// on the external site.

test('PSLO001 - Verify that Lending Options sits under Banking and links to the loan application in a new, isolated tab', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new LendingOptionsPage(sharedPage);
  expect(await page.getBankingSectionLinks()).toEqual(L.sectionLinks);
  await expect(page.link()).toHaveAttribute('href', L.href);
  await expect(page.link()).toHaveAttribute('target', L.target);
  await expect(page.link()).toHaveAttribute('rel', L.rel);
  await expect(page.link()).toHaveAttribute('title', L.sidebarLinkText);
});

test('PSLO002 - Verify that clicking Lending Options opens the loan application in a new tab and leaves the portal where it was', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new LendingOptionsPage(sharedPage);
  const before = sharedPage.url();
  const tab = await page.openInNewTab();
  try {
    expect(tab.url()).toContain(L.href);
    // rel="noopener": the new tab can't reach back into the portal.
    expect(await tab.evaluate(() => window.opener)).toBeNull();
  } finally {
    await tab.close();
  }
  expect(sharedPage.url()).toBe(before);
});
