import { test, expect } from '../../../fixtures/superadmin/auth';
import { OrganizationsPage } from '../../../Pages/superadmin/organizations/OrganizationsPage';
import { OrganizationsLocators } from '../../../locators/superadmin/organizations/OrganizationsLocators';
import config from '../../../config';

// Rewritten 2026-10-28 for the redesigned Organizations page (/tenants). The only real
// write in this file is PSOR001, which creates the automation org through the UI the
// first time and does nothing on later runs. Every other submit / disable / delete is
// either cancelled or answered by a mocked API (interceptOrganizationWrites).
const AUTOMATION_ORG = config.superadminOrgs.writableOrg;
const AUTOMATION_ORG_LEGAL_NAME = `${AUTOMATION_ORG} (test automation - do not use)`;

test.afterEach(async ({ sharedPage }) => {
  await new OrganizationsPage(sharedPage).removeWriteInterception();
});

// ── Setup org ────────────────────────────────────────────────────────────────

test('PSOR001 - Verify that the automation organization is created via "Add Organization" only if it does not already exist', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);

  const result = await organizationsPage.ensureOrganizationExists(AUTOMATION_ORG, AUTOMATION_ORG_LEGAL_NAME);
  test.info().annotations.push({ type: 'automation-org', description: result === 'created' ? `Created "${AUTOMATION_ORG}"` : `"${AUTOMATION_ORG}" already existed - nothing created` });

  await organizationsPage.searchOrganizations(AUTOMATION_ORG);
  await expect(organizationsPage.rowFor(AUTOMATION_ORG)).toHaveCount(1);
  expect((await organizationsPage.getRowDetails(AUTOMATION_ORG)).status).toBe(OrganizationsLocators.activeStatus);
  await organizationsPage.clearSearch();
});

// ── List page ────────────────────────────────────────────────────────────────

test('PSOR002 - Verify that the Organizations page loads with heading, breadcrumb, stat cards, search, Export and Add buttons', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.verifyListPageLayout();
});

test('PSOR003 - Verify that the Organizations sidebar link opens /tenants', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openByUrl('/dashboard');
  await sharedPage.locator('aside').getByRole('link', { name: 'Organizations', exact: true }).click();
  await organizationsPage.waitForListLoaded();
  expect(new URL(sharedPage.url()).pathname).toBe(OrganizationsLocators.pageUrl);
});

test('PSOR004 - Verify that Total and Active Organizations counts match the table', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clearSearch();

  // BUG (found 2026-12-01): deactivated organizations are counted in Total (and in the "Disabled
  // Organizations" card) but are no longer listed - there is no row, filter or tab to reach one and
  // reactivate it. On dev "smoke ISO Testing 1" (ID 45) is the hidden one. Fails only while one exists.
  const disabled = await organizationsPage.getStatCardValue(OrganizationsLocators.disabledOrganizationsLabel);
  test.fail(disabled > 0, `BUG 2026-12-01: ${disabled} deactivated organization(s) counted in Total but not listed in the table`);
  expect(await organizationsPage.getStatCardValue(OrganizationsLocators.activeOrganizationsLabel)).toBe(await organizationsPage.getEnabledRowCount());
  expect(await organizationsPage.getStatCardValue(OrganizationsLocators.totalOrganizationsLabel)).toBe(await organizationsPage.getTableRowCount());
});

test('PSOR005 - Verify that the table shows Organization, Status and Actions columns', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.verifyTableColumnHeadersVisible();
});

test('PSOR006 - Verify that a row shows initials avatar, name, "ID: n" and an Active status', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();

  const row = await organizationsPage.getRowDetails(AUTOMATION_ORG);
  expect(row.avatar).toBe('AO');
  expect(row.name).toBe(AUTOMATION_ORG);
  expect(row.idText).toMatch(/^ID: \d+$/);
  expect(row.status).toBe(OrganizationsLocators.activeStatus);
});

test('PSOR007 - Verify that each row shows Edit, Deactivate and Delete action buttons', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.verifyRowActionsVisible(AUTOMATION_ORG);
});

test('PSOR008 - Verify that search filters by partial name, case-insensitively', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();

  for (const query of ['Automation', 'automation qa']) {
    await organizationsPage.searchOrganizations(query);
    const names = await organizationsPage.getVisibleOrgNames();
    expect(names).toContain(AUTOMATION_ORG);
    for (const name of names) expect(name.toLowerCase()).toContain(query.toLowerCase());
  }
  await organizationsPage.clearSearch();
});

test('PSOR009 - Verify that search does not change the stat card counts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clearSearch();
  const totalBefore = await organizationsPage.getStatCardValue(OrganizationsLocators.totalOrganizationsLabel);
  const activeBefore = await organizationsPage.getStatCardValue(OrganizationsLocators.activeOrganizationsLabel);

  await organizationsPage.searchOrganizations(AUTOMATION_ORG);

  expect(await organizationsPage.getStatCardValue(OrganizationsLocators.totalOrganizationsLabel)).toBe(totalBefore);
  expect(await organizationsPage.getStatCardValue(OrganizationsLocators.activeOrganizationsLabel)).toBe(activeBefore);
  await organizationsPage.clearSearch();
});

test('PSOR010 - Verify that a search with no matches shows a "No organizations found" message', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  const query = 'zzzznotfound';
  await organizationsPage.openOrganizationsList();
  await organizationsPage.searchOrganizations(query);
  await organizationsPage.verifyNoResultsMessageVisible(query);
  expect(await organizationsPage.getTableRowCount()).toBe(0);
  await organizationsPage.clearSearch();
});

test('PSOR011 - Verify that clearing the search restores the full list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clearSearch();
  const fullCount = await organizationsPage.getTableRowCount();
  expect(fullCount).toBeGreaterThan(1);

  await organizationsPage.searchOrganizations(AUTOMATION_ORG);
  expect(await organizationsPage.getTableRowCount()).toBeLessThan(fullCount);

  await organizationsPage.clearSearch();
  expect(await organizationsPage.getTableRowCount()).toBe(fullCount);
});

test('PSOR012 - Verify that "Export" shows a "not implemented" toast', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clickExport();
  await organizationsPage.verifyToastContains(OrganizationsLocators.exportNotImplementedToast);
});

// Confirmed live 2026-10-28: opening /tenants directly (refresh, bookmark, pasted link) loads
// the table but leaves the <h4> page title and breadcrumb empty; they only fill in after
// in-app navigation.
test('PSOR034 - Verify that the heading and breadcrumb render when /tenants is opened directly', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: hard load of /tenants leaves the page heading and breadcrumb blank');
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openByUrl(OrganizationsLocators.pageUrl);
  await organizationsPage.waitForListLoaded();
  await expect(sharedPage.getByRole('heading', { name: OrganizationsLocators.pageHeading, exact: true })).toBeVisible({ timeout: 10000 });
});

test('PSOR013 - Verify that the old /organizations URL redirects to /dashboard', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openByUrl(OrganizationsLocators.legacyPageUrl);
  expect(sharedPage.url()).toContain('/dashboard');
});

// ── Detail page ──────────────────────────────────────────────────────────────

test('PSOR014 - Verify that clicking a row opens its read-only Organization Detail page', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  const orgId = await organizationsPage.getOrganizationId(AUTOMATION_ORG);

  await organizationsPage.clickRow(AUTOMATION_ORG);

  expect(new URL(sharedPage.url()).pathname).toBe(`${OrganizationsLocators.pageUrl}/${orgId}`);
  expect(await organizationsPage.getDetailValue('Organization ID')).toBe(String(orgId));
  expect(await organizationsPage.getDetailValue('Organization Name')).toBe(AUTOMATION_ORG);
  expect(await organizationsPage.getDetailValue('Industry Type')).toBe(OrganizationsLocators.defaultIndustryType);
  await expect(sharedPage.locator(OrganizationsLocators.orgNameInput)).toHaveCount(0);
  await organizationsPage.verifyDetailActionsVisible();
});

test('PSOR015 - Verify that "Back to Organizations" returns to the list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clickRow(AUTOMATION_ORG);
  await organizationsPage.clickBackToOrganizations();
  expect(new URL(sharedPage.url()).pathname).toBe(OrganizationsLocators.pageUrl);
});

test('PSOR016 - Verify that a non-existent organization ID redirects back to the list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openByUrl(`${OrganizationsLocators.pageUrl}/999999`);
  await organizationsPage.waitForListLoaded();
  expect(new URL(sharedPage.url()).pathname).toBe(OrganizationsLocators.pageUrl);
});

test('PSOR017 - Verify that "Organization Setup" on the detail page opens /tenant-setup for that organization', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  // Start in a different org so the test proves the button switches context.
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clickRow(config.superadminOrgs.readOnlyOrg);
  await organizationsPage.clickOnButton(OrganizationsLocators.organizationSetupButton);
  await sharedPage.waitForURL('**/tenant-setup**');

  await organizationsPage.openOrganizationsList();
  await organizationsPage.clickRow(AUTOMATION_ORG);
  await organizationsPage.clickOnButton(OrganizationsLocators.organizationSetupButton);
  await sharedPage.waitForURL('**/tenant-setup**');
  await expect(sharedPage.locator('header')).toContainText(AUTOMATION_ORG, { timeout: 15000 });
});

// ── Edit ─────────────────────────────────────────────────────────────────────

test('PSOR018 - Verify that the row Edit action opens the edit form pre-filled with the organization data', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  const orgId = await organizationsPage.getOrganizationId(AUTOMATION_ORG);

  await organizationsPage.clickRowAction(AUTOMATION_ORG, OrganizationsLocators.editRowTitle);

  expect(sharedPage.url()).toContain(`${OrganizationsLocators.pageUrl}/${orgId}?edit=true`);
  await expect(sharedPage.locator(OrganizationsLocators.orgNameInput)).toHaveValue(AUTOMATION_ORG);
  expect(await organizationsPage.getSelectedIndustryType()).toBe(OrganizationsLocators.defaultIndustryType);
  expect(await organizationsPage.getSelectedOption(OrganizationsLocators.organizationTypeSelect)).toBe(OrganizationsLocators.defaultOrganizationType);
  // Primary Email became required 2026-12-01. The automation org was created without one, so Save
  // stays disabled until an email is entered (nothing is saved here).
  if (!(await organizationsPage.getFieldValue(OrganizationsLocators.primaryEmailInput))) {
    await expect(organizationsPage.saveChangesButton()).toBeDisabled();
    await organizationsPage.fillOrganizationForm({ email: 'psor018@example.com' });
  }
  await expect(organizationsPage.saveChangesButton()).toBeEnabled();
});

test('PSOR019 - Verify that "Save Changes" is disabled when Organization Name is cleared', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clickRowAction(AUTOMATION_ORG, OrganizationsLocators.editRowTitle);

  await organizationsPage.fillAndBlur(OrganizationsLocators.orgNameInput, '');
  await expect(organizationsPage.saveChangesButton()).toBeDisabled();
});

test('PSOR020 - Verify that Cancel on the edit form discards changes without saving', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  const writes = await organizationsPage.interceptOrganizationWrites();
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clickRowAction(AUTOMATION_ORG, OrganizationsLocators.editRowTitle);

  await organizationsPage.fillOrganizationForm({ name: 'PSOR020 Unsaved Name' });
  await organizationsPage.clickCancel();

  expect(writes).toHaveLength(0);
  await expect(sharedPage.locator('.page-wrapper')).toContainText(AUTOMATION_ORG);
  await expect(sharedPage.locator('.page-wrapper')).not.toContainText('PSOR020 Unsaved Name');
});

test('PSOR021 - Verify that Save Changes sends the edited values (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  const writes = await organizationsPage.interceptOrganizationWrites();
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clickRowAction(AUTOMATION_ORG, OrganizationsLocators.editRowTitle);

  await organizationsPage.fillOrganizationForm({ legalName: 'PSOR021 Legal', websiteUrl: 'https://example.com', email: 'psor021@example.com' });
  await organizationsPage.saveChangesButton().click();

  await expect.poll(() => writes.length).toBeGreaterThan(0);
  const body = writes[0].postDataJSON();
  expect(body).toMatchObject({ organizationName: AUTOMATION_ORG, legalName: 'PSOR021 Legal', websiteUrl: 'https://example.com', primaryEmail: 'psor021@example.com' });
});

// ── Disable / Delete (never applied for real) ────────────────────────────────

test('PSOR022 - Verify that Delete opens a "Confirm Delete" dialog naming the organization, and Cancel closes it without deleting', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  const writes = await organizationsPage.interceptOrganizationWrites();
  await organizationsPage.openOrganizationsList();

  await organizationsPage.clickRowAction(AUTOMATION_ORG, OrganizationsLocators.deleteRowTitle);
  await expect(organizationsPage.deleteDialog()).toBeVisible();
  await expect(organizationsPage.deleteDialog()).toContainText(`Are you sure you want to delete "${AUTOMATION_ORG}"?`);
  await expect(organizationsPage.deleteDialog().getByRole('button', { name: 'Delete', exact: true })).toBeVisible();

  await organizationsPage.cancelDeleteDialog();
  expect(writes).toHaveLength(0);
  await expect(organizationsPage.rowFor(AUTOMATION_ORG)).toHaveCount(1);
});

// Changed 2026-12-01: "Disable" became "Deactivate" and now asks for confirmation with a required
// reason (max 500 characters). Before, it fired PATCH .../isActive?isActive=false straight away.
// Confirming sends PATCH .../organizations/{id}/status. It is mocked here, so the org stays active.
// 2026-12-04: the dialog became "Change status of {org}" with a Suspend / Deactivate choice (Suspend first).
test('PSOR023 - Verify that Deactivate asks for a reason in a confirmation dialog, Cancel sends nothing, and confirming sends the status change (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  const writes = await organizationsPage.interceptOrganizationWrites();
  await organizationsPage.openOrganizationsList();
  const orgId = await organizationsPage.getOrganizationId(AUTOMATION_ORG);

  await organizationsPage.clickRowAction(AUTOMATION_ORG, OrganizationsLocators.disableRowTitle);
  const dialog = organizationsPage.deactivateDialog();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(OrganizationsLocators.suspendOption)).toBeChecked();
  await expect(dialog.locator(OrganizationsLocators.suspendedUntilInput)).toBeVisible();
  await dialog.locator(OrganizationsLocators.deactivateOption).check();
  await expect(dialog.locator(OrganizationsLocators.suspendedUntilInput)).toHaveCount(0);
  await expect(dialog).toContainText(`Deactivating ${AUTOMATION_ORG} signs out its users and customers`);
  await expect(dialog.locator(OrganizationsLocators.deactivateReasonInput)).toHaveAttribute('maxlength', String(OrganizationsLocators.deactivateReasonMaxLength));
  await expect(organizationsPage.deactivateConfirmButton()).toBeDisabled();
  await organizationsPage.fillDeactivateReason('   ');
  await expect(organizationsPage.deactivateConfirmButton()).toBeDisabled();
  expect(writes).toHaveLength(0);

  await dialog.getByRole('button', { name: OrganizationsLocators.cancelButton, exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(writes).toHaveLength(0);

  await organizationsPage.clickRowAction(AUTOMATION_ORG, OrganizationsLocators.disableRowTitle);
  await dialog.locator(OrganizationsLocators.deactivateOption).check();
  await organizationsPage.fillDeactivateReason('PSOR023 mocked deactivation');
  await expect(organizationsPage.deactivateConfirmButton()).toBeEnabled();
  await organizationsPage.deactivateConfirmButton().click();

  await expect.poll(() => writes.length).toBeGreaterThan(0);
  expect(writes[0].method()).toBe('PATCH');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/tenants/organizations/${orgId}/status$`));
  expect(writes[0].postDataJSON()).toEqual({ status: OrganizationsLocators.deactivatedStatus, reason: 'PSOR023 mocked deactivation', suspendedUntilUtc: null });
});

// ── Add Organization form ────────────────────────────────────────────────────

test('PSOR024 - Verify that "Add Organization" opens /tenants/add with all fields and defaults', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openOrganizationsList();
  await organizationsPage.clickOnButton(OrganizationsLocators.addOrganizationButton);
  await sharedPage.waitForURL(`**${OrganizationsLocators.addPageUrl}`);
  await organizationsPage.verifyAddFormLayout();
});

// Changed 2026-12-01: Primary Email became required, so the name alone no longer enables Create.
test('PSOR025 - Verify that "Create Organization" is disabled until both a name and a Primary Email are entered', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openAddOrganizationForm();
  await expect(organizationsPage.createButton()).toBeDisabled();

  await organizationsPage.fillOrganizationForm({ name: 'PSOR025 Probe' });
  await expect(organizationsPage.createButton()).toBeDisabled();
  await organizationsPage.fillOrganizationForm({ email: 'psor025@example.com' });
  await expect(organizationsPage.createButton()).toBeEnabled();
});

test('PSOR026 - Verify that a whitespace-only name keeps "Create Organization" disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openAddOrganizationForm();
  await organizationsPage.fillAndBlur(OrganizationsLocators.orgNameInput, '   ');
  await expect(organizationsPage.createButton()).toBeDisabled();
});

test('PSOR027 - Verify that Organization Name is limited to 200 characters', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openAddOrganizationForm();
  await organizationsPage.fillOrganizationForm({ name: 'x'.repeat(250) });
  expect((await organizationsPage.getFieldValue(OrganizationsLocators.orgNameInput)).length).toBe(OrganizationsLocators.orgNameMaxLength);
});

test('PSOR028 - Verify that an invalid Website URL shows an error and disables Create', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openAddOrganizationForm();
  await organizationsPage.fillOrganizationForm({ name: 'PSOR028 Probe', email: 'psor028@example.com' });

  for (const url of ['not a url', 'example.com']) {
    await organizationsPage.fillOrganizationForm({ websiteUrl: url });
    expect(await organizationsPage.getFieldErrors()).toContain(OrganizationsLocators.invalidUrlError);
    await expect(organizationsPage.createButton()).toBeDisabled();
  }
  await organizationsPage.fillOrganizationForm({ websiteUrl: 'https://example.com' });
  expect(await organizationsPage.getFieldErrors()).toHaveLength(0);
  await expect(organizationsPage.createButton()).toBeEnabled();
});

test('PSOR029 - Verify that an invalid Primary Email shows an error and disables Create', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openAddOrganizationForm();
  await organizationsPage.fillOrganizationForm({ name: 'PSOR029 Probe' });

  for (const email of ['bad', 'a@b']) {
    await organizationsPage.fillOrganizationForm({ email });
    expect(await organizationsPage.getFieldErrors()).toContain(OrganizationsLocators.invalidEmailError);
    await expect(organizationsPage.createButton()).toBeDisabled();
  }
  await organizationsPage.fillOrganizationForm({ email: 'a@b.com' });
  expect(await organizationsPage.getFieldErrors()).toHaveLength(0);
  await expect(organizationsPage.createButton()).toBeEnabled();
});

test('PSOR030 - Verify that Primary Phone formats digits, ignores letters and caps at 10 digits', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openAddOrganizationForm();

  await organizationsPage.fillOrganizationForm({ phone: '2025550123' });
  expect(await organizationsPage.getFieldValue(OrganizationsLocators.primaryPhoneInput)).toBe('(202) 555-0123');
  await organizationsPage.fillOrganizationForm({ phone: '202555012345678' });
  expect(await organizationsPage.getFieldValue(OrganizationsLocators.primaryPhoneInput)).toBe('(202) 555-0123');
  await organizationsPage.fillOrganizationForm({ phone: 'abc' });
  expect(await organizationsPage.getFieldValue(OrganizationsLocators.primaryPhoneInput)).toBe('');
});

// Was a bug on 2026-10-28 ("12" accepted, Create enabled); fixed - passes since 2026-11-12, test.fail removed 2026-11-18.
test('PSOR031 - Verify that an incomplete Primary Phone is rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  await organizationsPage.openAddOrganizationForm();
  await organizationsPage.fillOrganizationForm({ name: 'PSOR031 Probe', phone: '12' });
  await expect(organizationsPage.createButton()).toBeDisabled();
});

test('PSOR032 - Verify that Cancel on the Add form returns to the list without creating anything', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  const writes = await organizationsPage.interceptOrganizationWrites();
  await organizationsPage.openAddOrganizationForm();
  await organizationsPage.fillOrganizationForm({ name: 'PSOR032 Cancelled Org' });

  await organizationsPage.clickCancel();

  await organizationsPage.waitForListLoaded();
  expect(new URL(sharedPage.url()).pathname).toBe(OrganizationsLocators.pageUrl);
  expect(writes).toHaveLength(0);
});

test('PSOR033 - Verify that Create Organization sends the form values, sets up default branding, and returns to the list (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  const writes = await organizationsPage.interceptOrganizationWrites();
  await organizationsPage.openAddOrganizationForm();

  await organizationsPage.fillOrganizationForm({
    name: 'PSOR033 Mocked Org', legalName: 'PSOR033 Legal LLC', industryType: 'Energy & Fuel',
    websiteUrl: 'https://example.com', email: 'psor033@example.com', phone: '2025550123',
  });
  await organizationsPage.clickCreateOrganization();

  await expect.poll(() => writes.length, { timeout: 15000 }).toBeGreaterThanOrEqual(2);
  expect(writes[0].postDataJSON()).toMatchObject({
    // "Energy & Fuel" is posted as Propane; isActive is no longer sent (2026-12-01).
    organizationName: 'PSOR033 Mocked Org', legalName: 'PSOR033 Legal LLC', industryType: 'Propane', organizationType: 'Merchant',
    websiteUrl: 'https://example.com', primaryEmail: 'psor033@example.com', primaryPhone: '+12025550123',
  });
  expect(writes[1].url()).toContain('/tenants/brandings');
  expect(writes[1].postData()).toContain('999999');
  await organizationsPage.verifyToastContains(OrganizationsLocators.createdToast);
  await sharedPage.waitForURL(url => url.pathname.endsWith(OrganizationsLocators.pageUrl));
});

// Added 2026-12-01: an ISO (Independent Sales Organization) has no industry - picking ISO removes the
// Industry Type field and the create request sends industryType "Other". Picking Merchant brings it back.
test('PSOR035 - Verify that choosing Organization Type ISO hides Industry Type and creates the organization with industry "Other" (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const organizationsPage = new OrganizationsPage(sharedPage);
  const writes = await organizationsPage.interceptOrganizationWrites();
  await organizationsPage.openAddOrganizationForm();
  await organizationsPage.fillOrganizationForm({ name: 'PSOR035 Mocked ISO', email: 'psor035@example.com', industryType: 'Insurance' });

  await organizationsPage.fillOrganizationForm({ organizationType: OrganizationsLocators.organizationTypes[1] });
  await expect(sharedPage.locator(OrganizationsLocators.industryTypeSelect)).toHaveCount(0);
  await organizationsPage.fillOrganizationForm({ organizationType: OrganizationsLocators.organizationTypes[0] });
  await expect(sharedPage.locator(OrganizationsLocators.industryTypeSelect)).toBeVisible();
  await organizationsPage.fillOrganizationForm({ organizationType: OrganizationsLocators.organizationTypes[1] });

  await organizationsPage.clickCreateOrganization();
  await expect.poll(() => writes.length, { timeout: 15000 }).toBeGreaterThanOrEqual(1);
  expect(writes[0].postDataJSON()).toMatchObject({ organizationName: 'PSOR035 Mocked ISO', organizationType: 'Iso', industryType: 'Other' });
  // The app goes to /tenants/{new id}, then back to the list. Let it finish, or it redirects the next test.
  await sharedPage.waitForURL(url => url.pathname.endsWith(OrganizationsLocators.pageUrl));
});
