import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { OrganizationConfigurationPage } from '../../../Pages/superadmin/organization-setup/OrganizationConfigurationPage';
import { OrganizationConfigurationLocators } from '../../../locators/superadmin/organization-setup/OrganizationConfigurationLocators';

import config from '../../../config';

// Changes org configuration, so it runs in the dedicated automation org.
const TEST_ORG = config.superadminOrgs.writableOrg;

test('PSOC001 - Verify that the Organization Configuration page loads with heading, table columns, and Add button', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new SuperAdminDashboardPage(sharedPage);
  const orgConfigPage = new OrganizationConfigurationPage(sharedPage);
  await dashboardPage.switchToOrganization(TEST_ORG);
  await orgConfigPage.navigateByUrl();
  await orgConfigPage.verifyPageHeadingVisible();
  await orgConfigPage.verifyTableColumnHeadersVisible();
  await sharedPage.getByRole('button', { name: OrganizationConfigurationLocators.addConfigButton }).waitFor({ state: 'visible' });
});

// Known issue (2026-11-18): the list API GET /api/TenantSetup/getall-yardi-configuration returns 404, so
// the table only shows "No Yardi configuration found" (in every org) and the row checks below cannot pass.
// The Organization Setup hub no longer links this page (legacy route). test.fail() flips once rows load again.
const LIST_API_404 = 'Known issue: GET /api/TenantSetup/getall-yardi-configuration returns 404 - no configuration rows';

test('PSOC002 - Verify that the API Token column shows a masked value with a Toggle visibility icon', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, LIST_API_404);
  const dashboardPage = new SuperAdminDashboardPage(sharedPage);
  const orgConfigPage = new OrganizationConfigurationPage(sharedPage);
  await dashboardPage.switchToOrganization(TEST_ORG);
  await orgConfigPage.navigateByUrl();
  await orgConfigPage.verifyFirstRowTokenMaskedWithToggle();
});

test('PSOC003 - Verify that "Add Configuration" opens a modal with API Base Address and API Token fields', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new SuperAdminDashboardPage(sharedPage);
  const orgConfigPage = new OrganizationConfigurationPage(sharedPage);
  await dashboardPage.switchToOrganization(TEST_ORG);
  await orgConfigPage.navigateByUrl();
  await orgConfigPage.clickAddConfigButton();
  await orgConfigPage.verifyAddModalVisible();
  await orgConfigPage.verifyAddModalFieldsVisible();
});

// Corrected 2026-07-29: originally assumed "Create" starts disabled like Platform Fee
// Rules' "Save Rule" (PSPF005) — confirmed live that assumption was wrong, it's always
// enabled here. Not clicked with empty fields to probe further: this page has no Delete
// action (PSOC006), so a bad submit could leave an unremovable junk row.
test('PSOC004 - Verify that "Create" is enabled even when both required fields are empty (no client-side disable gating)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new SuperAdminDashboardPage(sharedPage);
  const orgConfigPage = new OrganizationConfigurationPage(sharedPage);
  await dashboardPage.switchToOrganization(TEST_ORG);
  await orgConfigPage.navigateByUrl();
  await orgConfigPage.clickAddConfigButton();
  await orgConfigPage.verifyAddModalVisible();
  await orgConfigPage.verifyCreateButtonEnabledRegardlessOfFields();
});

test('PSOC005 - Verify that Cancel closes the modal without creating a configuration', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new SuperAdminDashboardPage(sharedPage);
  const orgConfigPage = new OrganizationConfigurationPage(sharedPage);
  await dashboardPage.switchToOrganization(TEST_ORG);
  await orgConfigPage.navigateByUrl();
  await orgConfigPage.clickAddConfigButton();
  await orgConfigPage.verifyAddModalVisible();
  await orgConfigPage.clickCancelInModal();
  await orgConfigPage.verifyModalClosed();
});

test('PSOC006 - Verify that each configuration row shows only an Edit action (no Delete)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, LIST_API_404);
  const dashboardPage = new SuperAdminDashboardPage(sharedPage);
  const orgConfigPage = new OrganizationConfigurationPage(sharedPage);
  await dashboardPage.switchToOrganization(TEST_ORG);
  await orgConfigPage.navigateByUrl();
  await orgConfigPage.verifyFirstRowHasOnlyEditAction();
});

// Non-mutating: opens the Edit modal to verify prefill, then Cancels without saving —
// no need to revert since nothing is ever submitted.
test('PSOC007 - Verify that Edit opens the configuration pre-filled with its existing data', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, LIST_API_404);
  const dashboardPage = new SuperAdminDashboardPage(sharedPage);
  const orgConfigPage = new OrganizationConfigurationPage(sharedPage);
  await dashboardPage.switchToOrganization(TEST_ORG);
  await orgConfigPage.navigateByUrl();
  // Fail fast (not by test timeout, which test.fail() would not accept) while the list is empty.
  // Wait for a real row: "no empty message" is also true before the table has rendered.
  await expect(sharedPage.locator('table tbody tr').first().getByTitle(OrganizationConfigurationLocators.editActionTitle, { exact: true })).toBeVisible({ timeout: 15000 });
  const originalApiBaseAddress = await orgConfigPage.getFirstRowApiBaseAddress();
  await orgConfigPage.clickEditOnFirstRow();
  await orgConfigPage.verifyEditModalPrefilledWithApiBaseAddress(originalApiBaseAddress);
  await orgConfigPage.clickCancelInModal();
  await orgConfigPage.verifyModalClosed();
});
