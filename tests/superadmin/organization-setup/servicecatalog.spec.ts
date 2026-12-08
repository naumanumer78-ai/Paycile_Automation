import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { ServiceCatalogPage } from '../../../Pages/superadmin/organization-setup/ServiceCatalogPage';
import { ServiceCatalogLocators as L } from '../../../locators/superadmin/organization-setup/ServiceCatalogLocators';
import config from '../../../config';

// Automated 2026-11-03 against the read-only org's real catalog. Every Create / Save /
// Deactivate / Delete / catalog Add is answered by a mocked API (interceptServiceWrites) -
// nothing in this file writes. Deactivate fires immediately with no confirmation.
const TEST_ORG = config.superadminOrgs.readOnlyOrg;

const SERVICE_CODE = 'LATE_FEE';
const SERVICE_NAME = 'Late Fee';
const OTHER_CODE = 'NSF_FEE';

async function openPage(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(TEST_ORG);
  const catalogPage = new ServiceCatalogPage(sharedPage);
  await catalogPage.navigateByUrl();
  return catalogPage;
}

test.afterEach(async ({ sharedPage }) => {
  await new ServiceCatalogPage(sharedPage).removeMocks();
});

test('PSSC001 - Verify that Service Catalog loads with heading, search, both Add buttons, and table columns', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  await catalogPage.verifyPageLoaded();
  await expect(sharedPage.getByText(L.descriptionStart)).toContainText(TEST_ORG);
});

test('PSSC002 - Verify that each service row shows a code, name, known Billing Type and Status', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const count = await catalogPage.rows().count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const row = await catalogPage.getRowSummary(catalogPage.rows().nth(i));
    expect(row.code.length, `row ${i} code`).toBeGreaterThan(0);
    expect(row.name.length, `row ${i} name`).toBeGreaterThan(0);
    expect(L.billingTypes, `row ${i} billing type`).toContain(row.billingType);
    expect(L.statusValues, `row ${i} status`).toContain(row.status);
  }
});

test('PSSC003 - Verify that the row More actions menu lists Edit details, Deactivate and Delete', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  await catalogPage.openRowMenu(catalogPage.row(SERVICE_CODE));
  expect(await catalogPage.getMenuItems()).toEqual([L.menuEditDetails, L.menuDeactivate, L.menuDelete]);
});

test('PSSC004 - Verify that search matches code or name (case-insensitive) and clearing it restores the list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const allCodes = await catalogPage.getAllCodes();

  await catalogPage.search('late');
  expect(await catalogPage.getAllCodes()).toEqual([SERVICE_CODE]);

  await catalogPage.search('NSF_');
  expect(await catalogPage.getAllCodes()).toEqual([OTHER_CODE]);

  await catalogPage.search('');
  expect(await catalogPage.getAllCodes()).toEqual(allCodes);
});

// Known bug (found 2026-11-03): a search with no matches shows the empty-catalog message
// "No services defined yet. Add one from the system catalog or create your own." even
// though the org has services. test.fail() flips once a "no results" message is shown.
test('PSSC005 - Verify that a no-match search should not claim no services are defined', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail();
  const catalogPage = await openPage(sharedPage);
  await catalogPage.search('zzzz-no-such-service');
  await expect(catalogPage.rows().filter({ has: sharedPage.getByRole('button', { name: L.moreActionsButton }) })).toHaveCount(0);
  await expect(sharedPage.getByText(L.emptyStateMessage)).toHaveCount(0, { timeout: 5000 });
});

test('PSSC006 - Verify that Add Service opens a modal with all fields and Billing Type options', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  await catalogPage.openAddServiceModal();
  const dialog = catalogPage.dialog();
  for (const field of [L.codeField, L.nameField, L.descriptionField, L.billingTypeSelect, L.unitOfMeasureField]) {
    await expect(dialog.locator(field)).toBeVisible();
  }
  const options = (await dialog.locator(L.billingTypeSelect).locator('option').allInnerTexts()).map(o => o.trim());
  expect(options).toEqual(L.billingTypes);
  await expect(dialog.locator(L.billingTypeSelect).locator('option:checked')).toHaveText('Recurring');
  await expect(dialog.getByRole('button', { name: L.createServiceButton })).toBeVisible();
});

test('PSSC007 - Verify that Cancel closes the Add Service modal without creating a service', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.openAddServiceModal();
  await catalogPage.fillServiceForm({ code: 'PSSC007', name: 'PSSC007' });
  await catalogPage.clickDialogButton(L.cancelButton);
  await catalogPage.verifyDialogClosed();
  expect(writes).toHaveLength(0);
});

test('PSSC008 - Verify that Create Service POSTs the entered service and shows a success toast (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.openAddServiceModal();
  await catalogPage.fillServiceForm({ code: 'PSSC008', name: 'PSSC008 Service', description: 'Automated', billingType: 'One-Time', unitOfMeasure: 'Space' });
  await catalogPage.clickDialogButton(L.createServiceButton);

  await catalogPage.verifyToastContains(L.toastCreated);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(writes[0].url()).toMatch(/\/api\/v1\/service-definitions$/);
  expect(writes[0].postDataJSON()).toEqual({
    code: 'PSSC008', name: 'PSSC008 Service', description: 'Automated', defaultBillingType: 'OneTime', defaultUnitOfMeasure: 'Space',
  });
});

// Known bug (found 2026-11-03): Code* and Name* have no client-side check. Whitespace-only
// values are trimmed and POSTed as code:"" / name:"" (Create Service is never disabled).
test('PSSC009 - Verify that whitespace-only Code and Name should not be submitted on Create', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail();
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.openAddServiceModal();
  await catalogPage.fillServiceForm({ code: '   ', name: '   ' });
  await catalogPage.dialog().getByRole('button', { name: L.createServiceButton }).click({ timeout: 5000 }).catch(() => {});
  await catalogPage.waitForTime(1500);
  expect(writes).toHaveLength(0);
});

test('PSSC010 - Verify that Edit details opens pre-filled with Code read-only, and Save Changes PUTs the edit (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.chooseRowAction(catalogPage.row(SERVICE_CODE), L.menuEditDetails);
  const dialog = catalogPage.dialog();
  await expect(dialog.getByRole('heading', { name: L.editModalHeading })).toBeVisible();
  await expect(dialog.locator(L.codeField)).toHaveValue(SERVICE_CODE);
  await expect(dialog.locator(L.codeField)).toHaveAttribute('readonly', '');
  await expect(dialog.locator(L.nameField)).toHaveValue(SERVICE_NAME);
  await expect(dialog.locator(L.isActiveCheckbox)).toBeChecked();

  await catalogPage.fillServiceForm({ name: `${SERVICE_NAME} PSSC010` });
  await catalogPage.clickDialogButton(L.saveChangesButton);
  await catalogPage.verifyToastContains(L.toastUpdated);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(writes[0].url()).toMatch(/\/api\/v1\/service-definitions\/\d+$/);
  const body = writes[0].postDataJSON();
  expect(body).toMatchObject({ name: `${SERVICE_NAME} PSSC010`, isActive: true });
  expect(body).not.toHaveProperty('code');
});

// Known bug (found 2026-11-03): same as PSSC009 on Edit - a whitespace-only name is sent
// as PUT name:"".
test('PSSC011 - Verify that a whitespace-only Name should not be submitted on Edit', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail();
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.chooseRowAction(catalogPage.row(SERVICE_CODE), L.menuEditDetails);
  await catalogPage.fillServiceForm({ name: '   ' });
  await catalogPage.dialog().getByRole('button', { name: L.saveChangesButton }).click({ timeout: 5000 }).catch(() => {});
  await catalogPage.waitForTime(1500);
  expect(writes).toHaveLength(0);
});

test('PSSC012 - Verify that Deactivate sends isActive:false immediately, with no confirmation (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.chooseRowAction(catalogPage.row(SERVICE_CODE), L.menuDeactivate);

  await expect(catalogPage.dialog()).toHaveCount(0);
  await catalogPage.verifyToastContains(L.toastDeactivated);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(writes[0].postDataJSON()).toMatchObject({ name: SERVICE_NAME, isActive: false });
});

test('PSSC013 - Verify that Delete asks for confirmation, Cancel sends nothing, and confirming sends DELETE (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.chooseRowAction(catalogPage.row(SERVICE_CODE), L.menuDelete);
  const dialog = catalogPage.dialog();
  await expect(dialog).toContainText(L.deleteModalHeading(SERVICE_NAME));
  await expect(dialog).toContainText(L.deleteModalMessage);
  await catalogPage.clickDialogButton(L.cancelButton);
  await catalogPage.verifyDialogClosed();
  expect(writes).toHaveLength(0);

  await catalogPage.chooseRowAction(catalogPage.row(SERVICE_CODE), L.menuDelete);
  await catalogPage.clickDialogButton(L.deleteConfirmButton);
  await catalogPage.verifyToastContains(L.toastDeleted);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(writes[0].url()).toMatch(/\/api\/v1\/service-definitions\/\d+$/);
});

test('PSSC014 - Verify that the System Catalog modal tracks the selection in its count and Add button', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  await catalogPage.openCatalogModal();
  const dialog = catalogPage.dialog();
  const total = await catalogPage.catalogCheckboxes().count();
  expect(total).toBeGreaterThan(0);

  await expect(dialog).toContainText(L.catalogSelectedCount(0, total));
  await expect(catalogPage.catalogAddButton()).toHaveText(L.catalogAddLabel(0));
  await expect(catalogPage.catalogAddButton()).toBeDisabled();

  // "Select all" only shows while something is unselected, then turns into "Clear all" - so it is
  // used from 0 selected (with a single catalog item, ticking it already selects everything).
  await dialog.getByRole('button', { name: L.catalogSelectAll }).click();
  await expect(dialog).toContainText(L.catalogSelectedCount(total, total));
  await expect(catalogPage.catalogAddButton()).toHaveText(L.catalogAddLabel(total));
  await expect(dialog.getByRole('button', { name: L.catalogSelectAll })).toHaveCount(0);

  await dialog.getByRole('button', { name: L.catalogClearAll }).click();
  await expect(dialog).toContainText(L.catalogSelectedCount(0, total));
  await expect(catalogPage.catalogAddButton()).toBeDisabled();

  await catalogPage.catalogCheckboxes().first().check();
  await expect(dialog).toContainText(L.catalogSelectedCount(1, total));
  await expect(catalogPage.catalogAddButton()).toHaveText(L.catalogAddLabel(1));
  await expect(catalogPage.catalogAddButton()).toBeEnabled();
  await catalogPage.catalogCheckboxes().first().uncheck();
});

test('PSSC015 - Verify that adding from the System Catalog POSTs the picked service and shows a success toast (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.openCatalogModal();
  await catalogPage.catalogCheckboxes().first().check();
  await catalogPage.catalogAddButton().click();

  await catalogPage.verifyToastContains(L.toastCatalogAdded(1, TEST_ORG));
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(writes[0].url()).toMatch(/\/api\/v1\/service-definitions$/);
  const body = writes[0].postDataJSON();
  expect(body.code.length).toBeGreaterThan(0);
  expect(body.name.length).toBeGreaterThan(0);
});

test('PSSC016 - Verify that Cancel in the System Catalog modal adds nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const catalogPage = await openPage(sharedPage);
  const writes = await catalogPage.interceptServiceWrites();
  await catalogPage.openCatalogModal();
  await catalogPage.catalogCheckboxes().first().check();
  await catalogPage.clickDialogButton(L.cancelButton);
  await catalogPage.verifyDialogClosed();
  expect(writes).toHaveLength(0);
});
