import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { OrganizationHierarchyPage } from '../../../Pages/superadmin/organization-setup/OrganizationHierarchyPage';
import { OrganizationHierarchyLocators as L } from '../../../locators/superadmin/organization-setup/OrganizationHierarchyLocators';
import config from '../../../config';

// Automated 2026-11-03 against the read-only org's real account tree. Every Create / Save /
// Move / Set status / Delete is answered by a mocked API (interceptAccountWrites) - nothing
// in this file writes. Set status fires immediately with no confirmation.
const TEST_ORG = config.superadminOrgs.readOnlyOrg;

const ROOT = TEST_ORG;
const DIVISION = 'Commercial';            // container, child of root, collapsed on load
const DIVISION_CHILD = 'Testing';         // income account under Commercial
const NESTED_DIVISION = 'Residential';    // container with container descendants
const NESTED_DESCENDANTS = ['Sub Residential', 'sub sub child', 'child residential'];
const MOVE_TARGET = 'Bahria Heights';
const INCOME_ACCOUNT = 'Direct Org Income Account'; // income account directly under root

async function openPage(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(TEST_ORG);
  const hierarchyPage = new OrganizationHierarchyPage(sharedPage);
  await hierarchyPage.navigateByUrl();
  return hierarchyPage;
}

test.afterEach(async ({ sharedPage }) => {
  await new OrganizationHierarchyPage(sharedPage).removeMocks();
});

test('PSOH001 - Verify that Organization Hierarchy loads with heading, view toggle, search, and the org root node', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  await hierarchyPage.verifyPageLoaded();
  await hierarchyPage.verifyNodeBadge(ROOT, 'Organization');
  for (const child of [DIVISION, NESTED_DIVISION, MOVE_TARGET, INCOME_ACCOUNT]) {
    await expect(hierarchyPage.nodeName(child)).toBeVisible();
  }
});

test('PSOH002 - Verify that a container expands to show its children and collapses to hide them', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  await expect(hierarchyPage.nodeName(DIVISION_CHILD)).toBeHidden();
  await hierarchyPage.toggleNode(DIVISION);
  await expect(hierarchyPage.nodeName(DIVISION_CHILD)).toBeVisible();
  await hierarchyPage.toggleNode(DIVISION);
  await expect(hierarchyPage.nodeName(DIVISION_CHILD)).toBeHidden();
});

test('PSOH003 - Verify that container nodes offer "Add account under" but income nodes do not', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  await expect(hierarchyPage.node(DIVISION).getByRole('button', { name: L.addChildButton })).toBeVisible();
  await expect(hierarchyPage.node(INCOME_ACCOUNT).getByRole('button', { name: L.addChildButton })).toHaveCount(0);
  await expect(hierarchyPage.node(INCOME_ACCOUNT).getByRole('button', { name: L.moreActionsButton })).toBeVisible();
});

test('PSOH004 - Verify that the More actions menu lists the right items for containers and income accounts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  const common = [L.menuEditDetails, L.menuMove, L.menuSetActive, L.menuSetInactive, L.menuSetArchived, L.menuDelete];

  await hierarchyPage.openMenu(DIVISION);
  const containerItems = await hierarchyPage.getMenuItems();
  await sharedPage.keyboard.press('Escape');
  expect(containerItems.map(i => i.text)).toEqual(expect.arrayContaining([...common, L.menuManageBranding]));
  expect(containerItems.map(i => i.text)).not.toContain(L.menuManageServices);
  // current status (Active) can't be re-selected
  expect(containerItems.find(i => i.text === L.menuSetActive)?.disabled).toBe(true);
  expect(containerItems.find(i => i.text === L.menuSetInactive)?.disabled).toBe(false);

  await hierarchyPage.openMenu(INCOME_ACCOUNT);
  const incomeItems = await hierarchyPage.getMenuItems();
  await sharedPage.keyboard.press('Escape');
  expect(incomeItems.map(i => i.text)).toEqual(expect.arrayContaining([...common, L.menuManageServices]));
  expect(incomeItems.map(i => i.text)).not.toContain(L.menuManageBranding);
});

test('PSOH005 - Verify that search keeps matches and their ancestors, and Clear search restores the tree', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  await hierarchyPage.search(MOVE_TARGET);
  await expect(hierarchyPage.nodeName(MOVE_TARGET)).toBeVisible();
  await expect(hierarchyPage.nodeName(ROOT)).toBeVisible();
  await expect(hierarchyPage.nodeName(DIVISION)).toHaveCount(0);

  // Clear search brings the full tree back but fully collapsed - even the root, which is
  // expanded on a normal page load - so expand the root before checking its children.
  await hierarchyPage.clearSearch();
  await expect(sharedPage.getByPlaceholder(L.searchPlaceholder)).toHaveValue('');
  await expect(hierarchyPage.nodeName(DIVISION)).toBeHidden();
  await hierarchyPage.toggleNode(ROOT);
  await expect(hierarchyPage.nodeName(DIVISION)).toBeVisible();
  await expect(hierarchyPage.nodeName(INCOME_ACCOUNT)).toBeVisible();
});

test('PSOH006 - Verify that a search with no matches shows no nodes', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  await hierarchyPage.search('zzzz-no-such-account');
  await expect(hierarchyPage.visibleMoreActionsButtons()).toHaveCount(0);
});

test('PSOH007 - Verify that Chart view shows the same tree and List view switches back', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  await hierarchyPage.switchView(L.chartViewButton);
  for (const name of [ROOT, DIVISION, DIVISION_CHILD]) {
    await expect(sharedPage.getByRole('listitem').filter({ hasText: name }).first()).toBeVisible();
  }
  await expect(sharedPage.getByRole('button', { name: L.addChildButton })).toHaveCount(0);

  await hierarchyPage.switchView(L.listViewButton);
  await expect(hierarchyPage.node(ROOT).getByRole('button', { name: L.addChildButton })).toBeVisible();
});

test('PSOH008 - Verify that the Add modal defaults to Container and updates its help text per account type', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  await hierarchyPage.openAddModal(ROOT);
  const dialog = hierarchyPage.dialog();
  await expect(dialog.getByRole('radio', { name: 'Container' })).toBeChecked();
  await expect(dialog.locator(L.levelLabelField)).toHaveValue('Divisions');
  for (const type of L.accountTypes) {
    await hierarchyPage.selectAccountType(type);
    await expect(dialog.getByRole('radio', { name: type })).toBeChecked();
    await expect(dialog).toContainText(L.accountTypeHelp[type]);
  }
});

test('PSOH009 - Verify that the Level Label default follows the parent level (Property under a Division)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  await hierarchyPage.openAddModal(DIVISION);
  await expect(hierarchyPage.dialog().locator(L.levelLabelField)).toHaveValue('Property');
});

test('PSOH010 - Verify that Cancel closes the Add modal without creating an account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.openAddModal(ROOT);
  await hierarchyPage.fillAccountForm({ name: 'PSOH010' });
  await hierarchyPage.clickDialogButton(L.cancelButton);
  await hierarchyPage.verifyDialogClosed();
  expect(writes).toHaveLength(0);
});

// An Income account shows a "Deluxe Disbursement (Income DDA)" block. Since 2026-12-15 it is a single
// required "Disbursement Account" picker (the Deluxe split-funding account; its ID, Type ID and
// Description are saved together) instead of three text fields. No account is picked.
test('PSOH011 - Verify that an Income account requires a Deluxe Disbursement account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.openAddModal(DIVISION);
  await hierarchyPage.selectAccountType('Income');
  const dialog = hierarchyPage.dialog();
  await expect(dialog.getByText(L.disbursementHeading, { exact: true })).toBeVisible();
  const picker = dialog.locator(L.disbursementAccountPicker);
  await expect(picker).toBeVisible();
  await expect(picker).toHaveAccessibleName(L.disbursementAccountLabel);
  await expect(picker).toHaveText(L.disbursementPlaceholder);

  // Name + Code alone are not enough: the picker reports "Select a funding account." and nothing is sent.
  await hierarchyPage.fillAccountForm({ name: 'PSOH011 Income', code: 'P11' });
  await hierarchyPage.clickDialogButton(L.createAccountButton);
  await expect(dialog.getByText(L.disbursementRequiredError, { exact: true })).toBeVisible();
  expect(writes).toHaveLength(0);
  await hierarchyPage.clickDialogButton(L.cancelButton);
  await hierarchyPage.verifyDialogClosed();
});

// Known bug (found 2026-11-03): Name* has no client-side check. A whitespace-only name is
// trimmed and POSTed as name:"" (Create Account is never disabled). Mocked, so whether the
// server rejects it is unconfirmed. test.fail() flips once the UI blocks it.
test('PSOH012 - Verify that a whitespace-only Name should not be submitted on Create', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail();
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.openAddModal(ROOT);
  await hierarchyPage.fillAccountForm({ name: '   ' });
  await hierarchyPage.dialog().getByRole('button', { name: L.createAccountButton }).click({ timeout: 5000 }).catch(() => {});
  await hierarchyPage.waitForTime(1500);
  expect(writes).toHaveLength(0);
});

test('PSOH013 - Verify that Edit details opens pre-filled and Save Changes PUTs the edit (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.chooseMenuItem(DIVISION, L.menuEditDetails);
  const dialog = hierarchyPage.dialog();
  await expect(dialog.getByRole('heading', { name: L.editModalHeading })).toBeVisible();
  await expect(dialog.locator(L.nameField)).toHaveValue(DIVISION);
  await expect(dialog.locator(L.levelLabelField)).toHaveValue('Divisions');

  await hierarchyPage.fillAccountForm({ name: `${DIVISION} PSOH013`, code: 'P13' });
  await hierarchyPage.clickDialogButton(L.saveChangesButton);
  await hierarchyPage.verifyToastContains(L.toastUpdated);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(writes[0].url()).toMatch(/\/api\/v1\/accounts\/\d+$/);
  // Since 2026-11-18 the PUT also carries the (optional) disbursement fields, null when unset.
  expect(writes[0].postDataJSON()).toEqual({
    name: `${DIVISION} PSOH013`, code: 'P13', levelName: 'Divisions',
    disbursementTypeId: null, disbursementId: null, disbursementDescription: null,
  });
});

// Known bug (found 2026-11-03): same as PSOH012 but on Edit - a whitespace-only name is
// sent as PUT name:"".
test('PSOH014 - Verify that a whitespace-only Name should not be submitted on Edit', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail();
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.chooseMenuItem(DIVISION, L.menuEditDetails);
  await hierarchyPage.fillAccountForm({ name: '   ' });
  await hierarchyPage.dialog().getByRole('button', { name: L.saveChangesButton }).click({ timeout: 5000 }).catch(() => {});
  await hierarchyPage.waitForTime(1500);
  expect(writes).toHaveLength(0);
});

test('PSOH015 - Verify that Move excludes the account and its descendants, and PATCHes the new parent (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.chooseMenuItem(NESTED_DIVISION, L.menuMove);
  const dialog = hierarchyPage.dialog();
  await expect(dialog.getByRole('heading', { name: L.moveModalHeading(NESTED_DIVISION) })).toBeVisible();
  await expect(dialog).toContainText(L.moveHelp);

  const options = await hierarchyPage.getMoveParentOptions();
  expect(options).toContain(L.moveRootOption);
  expect(options).toContain(MOVE_TARGET);
  for (const excluded of [NESTED_DIVISION, ...NESTED_DESCENDANTS]) {
    expect(options, `"${excluded}" should not be offered`).not.toContain(excluded);
  }
  // income accounts can't be parents
  expect(options).not.toContain(INCOME_ACCOUNT);

  await hierarchyPage.selectMoveParent(MOVE_TARGET);
  await hierarchyPage.clickDialogButton(L.moveAccountButton);
  await hierarchyPage.verifyToastContains(L.toastMoved);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PATCH');
  expect(writes[0].url()).toMatch(/\/api\/v1\/accounts\/\d+\/parent$/);
  expect(typeof writes[0].postDataJSON().newParentAccountId).toBe('number');
});

test('PSOH016 - Verify that Set status applies immediately with no confirmation (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.chooseMenuItem(INCOME_ACCOUNT, L.menuSetInactive);

  await expect(hierarchyPage.dialog()).toHaveCount(0);
  await hierarchyPage.verifyToastContains(L.toastStatus('Inactive'));
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PATCH');
  expect(writes[0].url()).toMatch(/\/api\/v1\/accounts\/\d+\/status$/);
  expect(writes[0].postDataJSON()).toEqual({ status: 'Inactive', applyToDescendants: false });
});

test('PSOH017 - Verify that Delete asks for confirmation, Cancel sends nothing, and confirming sends DELETE (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.chooseMenuItem(INCOME_ACCOUNT, L.menuDelete);
  const dialog = hierarchyPage.dialog();
  await expect(dialog).toContainText(L.deleteModalHeading(INCOME_ACCOUNT));
  await expect(dialog).toContainText(L.deleteModalMessage);
  await hierarchyPage.clickDialogButton(L.cancelButton);
  await hierarchyPage.verifyDialogClosed();
  expect(writes).toHaveLength(0);

  await hierarchyPage.chooseMenuItem(INCOME_ACCOUNT, L.menuDelete);
  await hierarchyPage.clickDialogButton(L.deleteConfirmButton);
  await hierarchyPage.verifyToastContains(L.toastDeleted);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(writes[0].url()).toMatch(/\/api\/v1\/accounts\/\d+$/);
});

test('PSOH018 - Verify that Manage branding opens the container\'s branding modal and Cancel closes it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const hierarchyPage = await openPage(sharedPage);
  const writes = await hierarchyPage.interceptAccountWrites();
  await hierarchyPage.chooseMenuItem(DIVISION, L.menuManageBranding);
  const dialog = hierarchyPage.dialog();
  await expect(dialog).toContainText(L.brandingModalHeading(DIVISION));
  await expect(dialog).toContainText(L.useParentBranding);
  await hierarchyPage.clickDialogButton(L.cancelButton);
  await hierarchyPage.verifyDialogClosed();
  expect(writes).toHaveLength(0);
});
