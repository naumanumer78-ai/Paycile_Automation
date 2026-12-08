import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { PlatformFeeRulesPage } from '../../../Pages/superadmin/organization-setup/PlatformFeeRulesPage';
import { PlatformFeeRulesLocators as L } from '../../../locators/superadmin/organization-setup/PlatformFeeRulesLocators';
import config from '../../../config';

// Rewritten 2026-11-03 for the redesigned page (Add/Edit are full pages, no Gateway select,
// Disable has no confirm). Runs against the read-only org's real rules; every Create /
// Save / Disable / Delete is answered by a mocked API (interceptFeeWrites) - nothing in
// this file writes.
const TEST_ORG = config.superadminOrgs.readOnlyOrg;

async function openPage(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(TEST_ORG);
  const pfrPage = new PlatformFeeRulesPage(sharedPage);
  await pfrPage.navigateByUrl();
  return pfrPage;
}

async function openAddPage(sharedPage: any) {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.clickAddRuleButton();
  return pfrPage;
}

test.afterEach(async ({ sharedPage }) => {
  await new PlatformFeeRulesPage(sharedPage).removeMocks();
});

test('PSPF001 - Verify that the Platform Fee Rules page loads with heading, table columns, and Add button', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.verifyPageHeadingVisible();
  await pfrPage.verifyTableColumnHeadersVisible();
  await expect(sharedPage.getByRole('button', { name: L.addRuleButton })).toBeVisible();
});

test('PSPF002 - Verify that existing rules display Fee Label/Payment Method/Account/Fee Type/Status values', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.waitForRows();
  const row = await pfrPage.getRowSummary();
  expect(row.feeLabel.length).toBeGreaterThan(0);
  expect(row.paymentMethod).toContain(L.paymentMethodSeparator);
  expect(row.account.length).toBeGreaterThan(0);
  expect(L.feeTypeValues).toContain(row.feeType);
  expect(row.feeAmount).toMatch(row.feeType === 'Percentage' ? /^[\d.]+%$/ : /^\$[\d,.]+$/);
  expect(row.effectiveDate).toMatch(/^\d{1,2}\/\d{1,2}\/\d{4}$/);
  expect(L.statusValues).toContain(row.status);
});

test('PSPF003 - Verify that "Add Platform Fee Rule" opens the Add page with all expected fields', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  await pfrPage.verifyAddPageVisible();
  await pfrPage.verifyAddFormFieldsVisible();
});

test('PSPF004 - Verify that the Fee Amount prefix switches between $ and % with Fee Type', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  await expect(pfrPage.feeAmountPrefix()).toHaveText('$');
  await pfrPage.selectFeeType(L.feeTypePercentage);
  await expect(pfrPage.feeAmountPrefix()).toHaveText('%');
  await pfrPage.selectFeeType(L.feeTypeFixed);
  await expect(pfrPage.feeAmountPrefix()).toHaveText('$');
});

test('PSPF005 - Verify that "Create Rule" stays disabled until every required field is filled', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  await expect(pfrPage.createButton()).toBeDisabled();
  await pfrPage.selectPaymentMethodByIndex();
  await pfrPage.fillFeeLabel('PSPF005');
  await pfrPage.selectFeeType(L.feeTypeFixed);
  await pfrPage.fillFeeAmount('1');
  await expect(pfrPage.createButton()).toBeDisabled(); // Effective Date still empty
  await pfrPage.fillEffectiveDate('2026-12-01');
  await expect(pfrPage.createButton()).toBeEnabled();
});

test('PSPF006 - Verify that "Cancel" on the Add page returns to the list without creating a rule', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  const writes = await pfrPage.interceptFeeWrites();
  await pfrPage.fillValidRule('PSPF006');
  await pfrPage.clickCancel();
  await expect(sharedPage).toHaveURL(new RegExp(L.pageUrl + '$'));
  expect(writes).toHaveLength(0);
});

test('PSPF007 - Verify that each rule row shows Edit Rule, Disable Platform Fee, and Delete Rule action icons', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.waitForRows();
  await pfrPage.verifyRowActionIconsVisible();
});

test('PSPF008 - Verify that Edit Rule opens the detail page pre-filled with the rule\'s data', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.waitForRows();
  const row = await pfrPage.getRowSummary();
  await pfrPage.clickRowAction(L.editRuleActionTitle);
  await pfrPage.verifyEditFormPrefilled(row);
});

test('PSPF009 - Verify that Delete Rule asks for confirmation and sends DELETE once confirmed (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.waitForRows();
  const writes = await pfrPage.interceptFeeWrites();
  const row = await pfrPage.getRowSummary();

  await pfrPage.clickRowAction(L.deleteRuleActionTitle);
  await pfrPage.verifyDeleteDialog(row.feeLabel);
  expect(writes).toHaveLength(0);

  await pfrPage.confirmDelete();
  await pfrPage.verifyToastContains(L.toastDeleted);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(writes[0].url()).toMatch(/\/tenants\/partner-fees\/\d+$/);
});

// The July version opened a "Confirm" dialog first; the redesign sends the PUT straight
// away. Mocked, since an unmocked click would really disable the rule.
test('PSPF010 - Verify that Disable Platform Fee sends isActive:false immediately, with no confirmation (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.waitForRows();
  const writes = await pfrPage.interceptFeeWrites();
  const row = await pfrPage.getRowSummary();
  test.skip(row.status !== 'Active', 'first rule is not Active');

  await pfrPage.clickRowAction(L.disableRuleActionTitle);
  await expect(sharedPage.getByRole('dialog')).toHaveCount(0);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(writes[0].postDataJSON()).toMatchObject({ feeLabel: row.feeLabel, isActive: false });
});

test('PSPF011 - Verify that a Fee Amount of 0 or below keeps "Create Rule" disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  await pfrPage.fillValidRule('PSPF011');
  await expect(pfrPage.createButton()).toBeEnabled();
  for (const amount of ['0', '-5']) {
    await pfrPage.fillFeeAmount(amount);
    await expect(pfrPage.createButton(), `amount ${amount}`).toBeDisabled();
  }
});

test('PSPF012 - Verify that a Percentage over 100 shows an error and keeps "Create Rule" disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  await pfrPage.fillValidRule('PSPF012');
  await pfrPage.selectFeeType(L.feeTypePercentage);
  await pfrPage.fillFeeAmount('150');
  await expect(sharedPage.getByText(L.percentageOver100Error)).toBeVisible();
  await expect(pfrPage.createButton()).toBeDisabled();
  await pfrPage.fillFeeAmount('100');
  await expect(sharedPage.getByText(L.percentageOver100Error)).toHaveCount(0);
  await expect(pfrPage.createButton()).toBeEnabled();
});

test('PSPF013 - Verify that an Expiration Date before the Effective Date shows an error and keeps "Create Rule" disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  await pfrPage.fillValidRule('PSPF013');
  await pfrPage.fillExpirationDate('2026-11-01'); // effective is 2026-12-01
  await expect(sharedPage.getByText(L.expirationBeforeEffectiveError)).toBeVisible();
  await expect(pfrPage.createButton()).toBeDisabled();
  await pfrPage.fillExpirationDate('2026-12-01'); // same day is allowed ("on or after")
  await expect(sharedPage.getByText(L.expirationBeforeEffectiveError)).toHaveCount(0);
  await expect(pfrPage.createButton()).toBeEnabled();
});

test('PSPF014 - Verify that "Create Rule" POSTs the entered rule and shows a success toast (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  const writes = await pfrPage.interceptFeeWrites();
  await pfrPage.fillValidRule('PSPF014 Automated Rule');
  await pfrPage.clickCreate();

  await pfrPage.verifyToastContains(L.toastCreated);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(writes[0].postDataJSON()).toMatchObject({
    accountId: null, feeLabel: 'PSPF014 Automated Rule', feeType: 'Fixed', feeAmount: 1,
    effectiveDate: '2026-12-01', expirationDate: null, isActive: true,
  });
});

test('PSPF015 - Verify that "Save Changes" on the edit page PUTs the edited rule and shows a success toast (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.waitForRows();
  const row = await pfrPage.getRowSummary();
  await pfrPage.clickRowAction(L.editRuleActionTitle);
  await pfrPage.verifyEditFormPrefilled(row);

  const writes = await pfrPage.interceptFeeWrites();
  await pfrPage.fillFeeLabel(row.feeLabel + ' PSPF015');
  await pfrPage.clickSaveChanges();

  await pfrPage.verifyToastContains(L.toastUpdated);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(writes[0].postDataJSON()).toMatchObject({ feeLabel: row.feeLabel + ' PSPF015' });
});

test('PSPF016 - Verify that cancelling the detail page\'s Delete confirmation sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openPage(sharedPage);
  await pfrPage.waitForRows();
  const row = await pfrPage.getRowSummary();
  await pfrPage.clickRowAction(L.editRuleActionTitle);
  await pfrPage.verifyEditFormPrefilled(row);

  const writes = await pfrPage.interceptFeeWrites();
  await pfrPage.clickDetailAction(L.detailDeleteButton);
  await pfrPage.verifyDeleteDialog(row.feeLabel);
  await pfrPage.cancelDelete();
  await expect(pfrPage.deleteDialog()).toHaveCount(0);
  expect(writes).toHaveLength(0);
});

test('PSPF017 - Verify that "Back to Platform Fee Rules" on the Add page returns to the list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const pfrPage = await openAddPage(sharedPage);
  await pfrPage.clickBackToList();
  await expect(sharedPage).toHaveURL(new RegExp(L.pageUrl + '$'));
  await pfrPage.verifyTableColumnHeadersVisible();
});

// Known bug (found 2026-11-03): every "Apply To" account option renders an empty code in
// parentheses, e.g. "Income ()", which also leaves several same-named "Income" accounts
// indistinguishable. Marked test.fail() so it flips to a failure once fixed.
test('PSPF018 - Verify that "Apply To" account options should not show empty "()" codes', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail();
  const pfrPage = await openAddPage(sharedPage);
  const options = (await pfrPage.getOptionTexts(L.applyToSelect)).map(o => o.trim());
  expect(options.filter(o => o.endsWith('()'))).toEqual([]);
});
