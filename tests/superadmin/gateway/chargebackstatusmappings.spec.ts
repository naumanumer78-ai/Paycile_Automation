import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { ChargebackStatusMappingsPage } from '../../../Pages/superadmin/gateway/ChargebackStatusMappingsPage';
import { ChargebackStatusMappingsLocators as L } from '../../../locators/superadmin/gateway/ChargebackStatusMappingsLocators';
import { GatewayLocators as G } from '../../../locators/superadmin/gateway/GatewayLocators';
import config from '../../../config';

// Automated 2026-11-06. The page is broken on dev: it calls routes that no longer exist (see
// PSGC002 / PSGC003), so nothing can be listed or saved. No test saves a mapping.

// 2026-12-01: the page was removed from the Gateway hub and /gateway/chargeback-status-mappings now
// redirects to /login, so there is nothing left to test. Kept (skipped) in case the page comes back.
test.skip(true, 'Chargeback Status Mappings was removed from the Gateway hub on 2026-12-01');

test.afterEach(async ({ sharedPage }) => {
  const page = new ChargebackStatusMappingsPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

async function openPage(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new ChargebackStatusMappingsPage(sharedPage);
  const responses = await page.open();
  return { page, ...responses };
}

test('PSGC001 - Verify that the page shows its title, breadcrumb, Add Mapping, the gateway filter and the table headings', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage);
  await expect(page.pageTitle()).toHaveText(L.cardTitle);
  expect(await page.getBreadcrumbItems()).toEqual([...G.breadcrumb, L.cardTitle]);
  await expect(sharedPage.getByRole('button', { name: L.addButton })).toBeEnabled();
  await expect(page.filterGateway().locator('option').first()).toHaveText(L.allGateways);
  await expect(sharedPage.getByRole('button', { name: L.resetFilters })).toBeVisible();
  expect(await page.getHeaders()).toEqual(L.columns);
});

// Known bug (found 2026-11-06): the page's generated client calls GET /api/chargeback-status-mappings
// (no /v1), which returns 404, so it shows "Failed to load chargeback status mappings" and an
// empty table even if mappings exist.
test('PSGC002 - Verify that the mappings load from the API without an error', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: GET /api/chargeback-status-mappings returns 404');
  const { mappings } = await openPage(sharedPage);
  expect(mappings.status(), new URL(mappings.url()).pathname).toBe(200);
  await expect(sharedPage.locator(G.toast).filter({ hasText: L.loadMappingsError })).toHaveCount(0);
});

// Known bug (found 2026-11-06): the gateway list comes from GET /api/gateways/gateway (404), so the
// filter and the form only offer their placeholders, and "Failed to load gateways. Please try
// again." is shown. The other Gateway pages use /api/v1/gateways, which has 7 gateways on dev.
test('PSGC003 - Verify that the gateway filter lists the system\'s gateways', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: GET /api/gateways/gateway returns 404, so no gateways are listed');
  const { page, gateways } = await openPage(sharedPage);
  expect(gateways.status(), new URL(gateways.url()).pathname).toBe(200);
  expect(await page.filterGateway().locator('option').count()).toBeGreaterThan(1);
});

test('PSGC004 - Verify that "Add Mapping" opens "Create Chargeback Status Mapping" with the five statuses, In Progress first, and Save disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage);
  await page.openAdd();
  await expect(page.modalSelect(0).locator('option').first()).toHaveText(L.gatewayPlaceholder);
  expect((await page.modalSelect(1).locator('option').allTextContents()).map(t => t.trim())).toEqual(L.statuses);
  await expect(page.modalSelect(1).locator('option:checked')).toHaveText(L.statuses[0]);
  await expect(page.modal().getByRole('button', { name: 'Save' })).toBeDisabled();
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
});
