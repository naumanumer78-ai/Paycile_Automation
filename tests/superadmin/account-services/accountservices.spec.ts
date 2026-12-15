import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { AccountServicesPage } from '../../../Pages/superadmin/account-services/AccountServicesPage';
import { AccountServicesLocators as L } from '../../../locators/superadmin/account-services/AccountServicesLocators';
import config from '../../../config';

// Automated 2026-10-29. Read tests use the read-only org's real data; the empty state
// (PSAS004) is a mocked /accounts/tree. Every Assign / Save / Deactivate / Activate / Remove
// is answered by a mocked API (interceptServiceWrites). Only exception: PSAS025 sends a real
// min > max POST, which the server rejects, on the writable org.
const READ_ORG = config.superadminOrgs.readOnlyOrg;
const WRITE_ORG = config.superadminOrgs.writableOrg;
const WRITE_ACCOUNT = 'def';
const WRITE_GROUP = `${WRITE_ORG} › sub QA org`;

const DIRECT_ACCOUNT = 'Direct Org Income Account';
const DIRECT_GROUP = READ_ORG;
const OTHER_ACCOUNT = 'Testing';
const OTHER_GROUP = `${READ_ORG} › Commercial`;

async function openPage(sharedPage: any, org = READ_ORG) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(org);
  const page = new AccountServicesPage(sharedPage);
  await page.openAccountServices();
  return page;
}

test.afterEach(async ({ sharedPage }) => {
  await new AccountServicesPage(sharedPage).removeMocks();
});

// ── Layout & navigation ──────────────────────────────────────────────────────

test('PSAS001 - Verify that the Account Services page shows heading, breadcrumb, helper text, search and the empty detail pane', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.verifyPageLayout();
});

test('PSAS002 - Verify that the Account Services sidebar link opens /account-services', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await openPage(sharedPage);
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
});

test('PSAS003 - Verify that the picker lists every income account from the account tree, grouped by parent path', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  expect(page.incomeAccounts.length).toBeGreaterThan(0);

  expect((await page.getVisibleAccountNames()).sort()).toEqual(page.incomeAccounts.map(a => a.name).sort());
  expect((await page.getVisibleGroupPaths()).sort()).toEqual([...new Set(page.incomeAccounts.map(a => a.groupPath))].sort());
  for (const account of page.incomeAccounts) {
    await expect(page.accountButton(account)).toBeVisible();
  }
});

test('PSAS004 - Verify that an organization with no income accounts shows "No income accounts found."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // No org on dev reliably has zero income accounts, so the tree response is mocked empty.
  await new AccountServicesPage(sharedPage).mockTreeWithoutIncomeAccounts();
  const page = await openPage(sharedPage);
  expect(page.incomeAccounts).toEqual([]);
  await page.verifyNoAccountsMessageVisible();
  await page.verifyEmptyDetailVisible();
});

// ── Search ───────────────────────────────────────────────────────────────────

test('PSAS005 - Verify that search filters income accounts by partial name, case-insensitively', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const expected = page.incomeAccounts.filter(a => a.name.toLowerCase().includes('testing')).map(a => a.name).sort();
  expect(expected.length).toBeGreaterThan(0);

  await page.search('TESTING');
  expect((await page.getVisibleAccountNames()).sort()).toEqual(expected);
});

test('PSAS006 - Verify that search also matches the parent group name', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.search('Commercial');
  const expected = page.incomeAccounts.filter(a => a.groupPath === OTHER_GROUP).map(a => a.name).sort();
  expect((await page.getVisibleAccountNames()).sort()).toEqual(expected);
  expect(await page.getVisibleGroupPaths()).toEqual([OTHER_GROUP]);
});

test('PSAS007 - Verify that leading and trailing spaces in the search are ignored', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.search(`   ${DIRECT_ACCOUNT}   `);
  expect(await page.getVisibleAccountNames()).toEqual([DIRECT_ACCOUNT]);
});

test('PSAS008 - Verify that a search with no match shows "No income accounts found."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.search('zzz-no-such-account');
  await page.verifyNoAccountsMessageVisible();
});

test('PSAS009 - Verify that clearing the search restores the full list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.search('zzz-no-such-account');
  await page.search('');
  expect((await page.getVisibleAccountNames()).length).toBe(page.incomeAccounts.length);
});

// ── Selecting an account ─────────────────────────────────────────────────────

test('PSAS010 - Verify that selecting an account highlights it and shows its name, path, description and Add Service', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const account = page.findAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);

  await expect(page.accountButton(account)).toHaveClass(/\bactive\b/);
  await expect(sharedPage.locator(`${L.accountButton}.active`)).toHaveCount(1);
  await page.verifyPanelHeader(account);
  await expect(sharedPage.getByText(L.emptyDetailText)).toHaveCount(0);
});

test('PSAS011 - Verify that the services table shows Code, Name, Billing Type, Unit Price, Status and Actions columns', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  expect(await page.getTableHeaders()).toEqual(L.tableColumnHeaders);
});

test('PSAS012 - Verify that the table rows match the account services returned by the API', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  expect(services.length).toBeGreaterThan(0);

  const rows = await page.getTableRows();
  expect(rows.map(r => r.code)).toEqual(services.map(s => s.code));
  for (const [i, s] of services.entries()) {
    expect(rows[i].name).toBe(s.displayName || s.name);
    expect(rows[i].billingType).toBe(L.billingTypeLabels[s.billingType]);
    expect(rows[i].status).toBe(s.isActive ? L.activeBadge : L.inactiveBadge);
  }
});

test('PSAS013 - Verify that selecting a different account replaces the panel contents', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const other = page.findAccount(OTHER_ACCOUNT, OTHER_GROUP);
  const services = await page.selectAccount(OTHER_ACCOUNT, OTHER_GROUP);

  await page.verifyPanelHeader(other);
  expect((await page.getTableRows()).map(r => r.code)).toEqual(services.map(s => s.code));
  await expect(sharedPage.locator(`${L.accountButton}.active`)).toHaveCount(1);
});

test('PSAS014 - Verify that Unit Price is shown as currency, and "-" when not set', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const account = page.findAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.mockServicesList(account.accountId, list => list.map((s, i) => ({ ...s, defaultUnitPrice: i === 0 ? 1234.5 : null })));
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);

  const rows = await page.getTableRows();
  expect(rows[0].unitPrice).toBe('$1,234.50');
  if (services.length > 1) expect(rows[1].unitPrice).toBe(L.emptyValue);
});

test('PSAS015 - Verify that an inactive service shows an Inactive badge and its menu offers Activate', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const account = page.findAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.mockServicesList(account.accountId, list => list.map((s, i) => ({ ...s, isActive: i !== 0 })));
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const code = services[0].code;

  await expect(page.serviceRow(code).locator('.badge.bg-secondary')).toHaveText(L.inactiveBadge);
  expect(await page.openRowMenu(code)).toEqual(L.inactiveMenuItems);
  await page.closeRowMenu();
});

test('PSAS016 - Verify that an active service row menu offers Edit details, Deactivate and Remove', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const active = services.find(s => s.isActive)!;

  await expect(page.serviceRow(active.code).locator('.badge.bg-success')).toHaveText(L.activeBadge);
  expect(await page.openRowMenu(active.code)).toEqual(L.activeMenuItems);
  await page.closeRowMenu();
});

// ── Add Service ──────────────────────────────────────────────────────────────

test('PSAS017 - Verify that Add Service opens the inline form with all fields, Recurring as default billing type, Cancel and Assign Service', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.openAddServiceForm();

  expect(await page.getFormLabels()).toEqual(L.formLabels);
  // Catalog Service became a dropdown 2026-12-01: the placeholder sits on its toggle, not in the list.
  expect(await page.getCatalogToggleLabel()).toBe(L.catalogServicePlaceholder);
  expect((await page.getCatalogOptions()).length).toBeGreaterThan(0);
  expect(await page.getBillingTypeOptions()).toEqual(L.billingTypeOptions);
  expect(await page.getSelectedBillingType()).toBe(L.defaultBillingType);
  await expect(page.form().getByRole('button', { name: L.cancelButton })).toBeVisible();
  await expect(page.form().getByRole('button', { name: L.assignServiceButton })).toBeVisible();
  await expect(page.panel().locator('table')).toHaveCount(0);
});

test('PSAS018 - Verify that the catalog dropdown does not offer services already assigned to the account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.openAddServiceForm();

  const offered = await page.getCatalogOptionCodes();
  expect(offered.length).toBeGreaterThan(0);
  for (const s of services) expect(offered).not.toContain(s.code);
});

test('PSAS019 - Verify that Assign Service with no catalog service shows "A catalog service is required." and sends nothing', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.openAddServiceForm();

  await page.clickAssignService();
  await page.verifyFieldError(L.catalogRequiredError);
  await expect(page.form()).toBeVisible();
  expect(writes).toHaveLength(0);
});

test('PSAS020 - Verify that picking a catalog service sets Billing Type to that service\'s type', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.openAddServiceForm();

  await page.selectCatalogService('APPLICATION_FEE');
  expect(await page.getSelectedBillingType()).toBe('One-Time');
});

test('PSAS021 - Verify that Display Name, Description and Unit of Measure have max lengths 100/500/50 with live counters', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.openAddServiceForm();

  expect(await page.getMaxLength(L.displayNameInput)).toBe(L.displayNameMaxLength);
  expect(await page.getMaxLength(L.descriptionInput)).toBe(L.descriptionMaxLength);
  expect(await page.getMaxLength(L.unitOfMeasureInput)).toBe(L.unitOfMeasureMaxLength);
  expect(await page.getCharCounter(L.displayNameInput)).toBe(`0/${L.displayNameMaxLength}`);

  await page.fillServiceForm({ displayName: 'Probe name', unitOfMeasure: 'Hour' });
  expect(await page.getCharCounter(L.displayNameInput)).toBe(`10/${L.displayNameMaxLength}`);
  expect(await page.getCharCounter(L.unitOfMeasureInput)).toBe(`4/${L.unitOfMeasureMaxLength}`);

  await page.fillServiceForm({ displayName: 'x'.repeat(L.displayNameMaxLength + 20) });
  await expect(page.form().locator(L.displayNameInput)).toHaveValue('x'.repeat(L.displayNameMaxLength));
});

// Since 2026-12-15 Suggested Unit Price blocks the minus sign itself (typing "-5" leaves "5",
// ArrowDown stops at 0), so its "Must be 0 or greater" can no longer be reached. The quantity
// fields still accept negatives, so the error is checked on Minimum Quantity instead.
test('PSAS022 - Verify that Suggested Unit Price blocks negatives, and a negative Minimum Quantity shows "Must be 0 or greater" and sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.openAddServiceForm();
  await page.selectCatalogService('APPLICATION_FEE');

  const price = page.form().locator(L.unitPriceInput);
  await price.fill('');
  await price.pressSequentially('-5');
  await expect(price).toHaveValue('5');
  await price.fill('0');
  await price.press('ArrowDown');
  await expect(price).toHaveValue('0');

  await page.fillServiceForm({ minQuantity: '-5' });
  await page.clickAssignService();
  await page.verifyFieldErrorFor(L.minQuantityInput, L.negativeNumberError);
  expect(writes).toHaveLength(0);
});

test('PSAS023 - Verify that Assign Service posts the form to the account and shows "Service assigned to account." (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  const account = page.findAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.openAddServiceForm();

  await page.selectCatalogService('APPLICATION_FEE');
  await page.fillServiceForm({ displayName: 'Automation Fee', description: 'Created by automation (mocked)', unitOfMeasure: 'Each', unitPrice: '12.5', minQuantity: '1', maxQuantity: '3' });
  await page.clickAssignService();

  await page.verifyToastContains(L.assignedToast);
  await page.verifyFormClosed();
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.servicesApiPath(account.accountId)}$`));
  expect(writes[0].postDataJSON()).toMatchObject({
    displayName: 'Automation Fee',
    description: 'Created by automation (mocked)',
    billingType: 'OneTime',
    unitOfMeasure: 'Each',
    defaultUnitPrice: 12.5,
    minimumQuantity: 1,
    maximumQuantity: 3,
  });
  expect(typeof writes[0].postDataJSON().serviceDefinitionId).toBe('number');
});

test('PSAS024 - Verify that Cancel closes the Add Service form without sending anything', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.openAddServiceForm();

  await page.selectCatalogService('APPLICATION_FEE');
  await page.clickFormCancel();
  await page.verifyFormClosed();
  expect(writes).toHaveLength(0);
});

// Known bug (found 2026-10-29): Minimum Quantity 10 with Maximum Quantity 2 is accepted -
// no field error, and the POST goes out with min > max.
// min > max isn't validated in the form; the server rejects it. So this one test lets the real
// POST through (no interceptServiceWrites) and runs on the writable org, so if the server ever
// accepted it the stray assignment would land on Automation QA Org, not the read org.
test('PSAS025 - Verify that Minimum Quantity greater than Maximum Quantity is rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage, WRITE_ORG);
  await page.selectAccount(WRITE_ACCOUNT, WRITE_GROUP);
  // On 2026-12-01 "def" already had every service its org catalog offers (DELIVERY, LATE_FEE, RENT),
  // so Add Service was disabled and APPLICATION_FEE no longer offered. Needs test data, not a code fix.
  const addService = page.panel().getByRole('button', { name: L.addServiceButton });
  test.skip(await addService.isDisabled(), `No catalog service left to assign on "${WRITE_ACCOUNT}" (${WRITE_ORG}) - Add Service is disabled`);
  await page.openAddServiceForm();
  const codes = await page.getCatalogOptionCodes();
  test.skip(!codes.includes('APPLICATION_FEE'), `APPLICATION_FEE is not offered on "${WRITE_ACCOUNT}" (${WRITE_ORG})`);

  await page.selectCatalogService('APPLICATION_FEE');
  await page.fillServiceForm({ unitPrice: '5', minQuantity: '10', maxQuantity: '2' });
  const post = sharedPage.waitForResponse(r => r.url().includes('/services') && r.request().method() === 'POST');
  await page.clickAssignService();

  expect((await post).ok()).toBe(false);
  await page.verifyToastContains('MinimumQuantity cannot exceed MaximumQuantity.');
  await expect(page.form()).toBeVisible();
});

// ── Edit details ─────────────────────────────────────────────────────────────

test('PSAS026 - Verify that Edit details opens a prefilled form with a read-only Catalog Service and an Active checkbox', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const s = services.find(x => x.isActive)!;
  await page.clickRowAction(s.code, 'Edit details');
  await page.form().waitFor({ state: 'visible' });

  const catalog = page.form().locator('input[disabled]').first();
  await expect(catalog).toHaveValue(`${s.code}${L.catalogOptionSeparator}${s.name}`);
  await expect(page.form().locator(L.catalogServiceToggle)).toHaveCount(0);
  expect(await page.getSelectedBillingType()).toBe(L.billingTypeLabels[s.billingType]);
  await expect(page.form().locator(L.displayNameInput)).toHaveValue(s.displayName ?? '');
  await expect(page.form().locator(L.activeCheckbox)).toBeChecked();
  await expect(page.form().getByRole('button', { name: L.saveChangesButton })).toBeVisible();
  await expect(page.form().getByRole('button', { name: L.cancelButton })).toBeVisible();
});

test('PSAS027 - Verify that Save Changes sends a PUT for that service and shows "Account service updated." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  const account = page.findAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const s = services.find(x => x.isActive)!;
  await page.clickRowAction(s.code, 'Edit details');
  await page.form().waitFor({ state: 'visible' });

  await page.fillServiceForm({ displayName: 'Edited by automation', unitPrice: '7.25' });
  await page.clickSaveChanges();

  await page.verifyToastContains  (L.updatedToast);
  await page.verifyFormClosed();
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.servicesApiPath(account.accountId)}/${s.accountServiceId}$`));
  expect(writes[0].postDataJSON()).toMatchObject({ displayName: 'Edited by automation', defaultUnitPrice: 7.25, billingType: s.billingType, isActive: true });
});

test('PSAS028 - Verify that Cancel on Edit details returns to the table without sending anything', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.clickRowAction(services[0].code, 'Edit details');
  await page.form().waitFor({ state: 'visible' });

  await page.fillServiceForm({ displayName: 'Should not be saved' });
  await page.clickFormCancel();
  await page.verifyFormClosed();
  expect(writes).toHaveLength(0);
});

// ── Deactivate / Activate ────────────────────────────────────────────────────

test('PSAS029 - Verify that Deactivate sends isActive:false immediately with no confirmation and shows a toast (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  const account = page.findAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const s = services.find(x => x.isActive)!;

  await page.clickRowAction(s.code, 'Deactivate');
  await page.verifyToastContains(L.deactivatedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.servicesApiPath(account.accountId)}/${s.accountServiceId}$`));
  expect(writes[0].postDataJSON()).toMatchObject({ isActive: false });
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);
});

test('PSAS030 - Verify that Activate on an inactive service sends isActive:true and shows "Service activated for this account." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  const account = page.findAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  await page.mockServicesList(account.accountId, list => list.map((s, i) => ({ ...s, isActive: i !== 0 })));
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const s = services[0];

  await page.clickRowAction(s.code, 'Activate');
  await page.verifyToastContains(L.activatedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.servicesApiPath(account.accountId)}/${s.accountServiceId}$`));
  expect(writes[0].postDataJSON()).toMatchObject({ isActive: true });
});

// ── Remove ───────────────────────────────────────────────────────────────────

test('PSAS031 - Verify that Remove shows an inline confirm, and Cancel dismisses it without sending anything', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const s = services[0];
  const label = s.displayName || s.name;

  await page.clickRowAction(s.code, 'Remove');
  const confirm = page.removeConfirm(label);
  await expect(confirm).toBeVisible();
  await expect(confirm.getByRole('button', { name: L.removeConfirmYes })).toBeVisible();
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);

  await confirm.getByRole('button', { name: L.cancelButton }).click();
  await expect(confirm).toHaveCount(0);
  await expect(page.serviceRow(s.code)).toBeVisible();
  expect(writes).toHaveLength(0);
});

test('PSAS032 - Verify that "Yes, remove" sends a DELETE for that service and shows "Service removed from account." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  const writes = await page.interceptServiceWrites();
  const account = page.findAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const services = await page.selectAccount(DIRECT_ACCOUNT, DIRECT_GROUP);
  const s = services[0];

  await page.clickRowAction(s.code, 'Remove');
  await page.removeConfirm(s.displayName || s.name).getByRole('button', { name: L.removeConfirmYes }).click();

  await page.verifyToastContains(L.removedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.servicesApiPath(account.accountId)}/${s.accountServiceId}$`));
});
