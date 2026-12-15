import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { ContractTemplatesPage, ContractTemplate } from '../../../Pages/superadmin/contract-templates/ContractTemplatesPage';
import { ContractTemplatesLocators as L } from '../../../locators/superadmin/contract-templates/ContractTemplatesLocators';
import config from '../../../config';

// Automated 2026-10-29 on Nauman Umer Property (real templates, lines and documents).
// Every Add / Update / Delete is answered by a mock (interceptContractWrites) - nothing here
// writes. Test templates are picked from the live list response.
const ORG = config.superadminOrgs.readOnlyOrg;

async function openList(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new ContractTemplatesPage(sharedPage);
  const { items, totalCount } = await page.openList();
  // withDocs: a template with documents (and usually lines); plain: any other template.
  const withDocs = items.find(t => t.documents?.length) ?? items[0];
  return { page, items, totalCount, withDocs, plain: items.find(t => t !== withDocs) ?? items[0] };
}

test.afterEach(async ({ sharedPage }) => {
  await new ContractTemplatesPage(sharedPage).removeMocks();
});

const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ── List ─────────────────────────────────────────────────────────────────────

test('PSCT001 - Verify that the Contract Templates list shows heading, breadcrumb, search, account filter, Clear, Add Template, summary and columns', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page, items, totalCount } = await openList(sharedPage);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect(sharedPage.locator(L.breadcrumbNav)).toContainText(L.heading);
  await expect(page.search()).toBeVisible();
  await expect(page.accountFilter().locator('option:checked')).toHaveText(L.allAccountsOption);
  await expect(page.clearButton()).toBeDisabled();
  await expect(sharedPage.locator(L.toolbar).getByRole('button', { name: L.addTemplateButton })).toBeEnabled();
  await expect(sharedPage.getByText(L.summaryFor(1, items.length, totalCount))).toBeVisible();
  expect(await page.getTableHeaders()).toEqual(L.tableColumns);
});

test('PSCT002 - Verify that the Contract Templates sidebar link opens /contract-templates', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await openList(sharedPage);
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
});

test('PSCT003 - Verify that list rows match the API (name, code or "-", account, billing frequency)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, items } = await openList(sharedPage);
  expect(await page.getRows()).toEqual(items.map(t => ({
    name: t.name,
    code: t.code || L.emptyValue,
    account: t.accountName,
    billing: L.billingFrequencies[t.billingFrequency],
  })));
});

test('PSCT004 - Verify that the Account filter lists every container that has income accounts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openList(sharedPage);
  const options = (await page.accountFilter().locator('option').allInnerTexts()).map(t => t.trim());
  expect(options).toEqual([L.allAccountsOption, ...page.accounts.map(a => a.path)]);
});

test('PSCT005 - Verify that search queries the server by name or code and enables Clear', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, items } = await openList(sharedPage);
  const withCode = items.find(t => t.code);
  for (const q of [items[0].name.slice(0, 4), withCode?.code?.slice(0, 3)].filter(Boolean) as string[]) {
    const { url, items: found } = await page.searchFor(q);
    expect(new URL(url).searchParams.get('search')).toBe(q);
    expect(found.length).toBeGreaterThan(0);
    expect((await page.getRows()).map(r => r.name)).toEqual(found.map(t => t.name));
    await expect(page.clearButton()).toBeEnabled();
  }
});

test('PSCT006 - Verify that a search with no match shows "No Matching Contract Templates"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openList(sharedPage);
  const { items } = await page.searchFor('zzz-no-such-template');
  expect(items).toHaveLength(0);
  await expect(sharedPage.getByText(L.noMatchText)).toBeVisible();
});

test('PSCT007 - Verify that the Account filter queries by accountId and shows only that account\'s templates', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, items } = await openList(sharedPage);
  const account = page.accounts.find(a => items.some(t => t.accountId === a.accountId))!;
  const { url, items: found } = await page.filterByAccount(account.accountId);
  expect(new URL(url).searchParams.get('accountId')).toBe(String(account.accountId));
  expect(found.length).toBeGreaterThan(0);
  expect((await page.getRows()).map(r => r.name)).toEqual(found.map(t => t.name));
  await expect(page.clearButton()).toBeEnabled();
});

test('PSCT008 - Verify that Clear resets both the search and the account filter', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, items, totalCount } = await openList(sharedPage);
  await page.filterByAccount(page.accounts[0].accountId);
  await page.searchFor(items[0].name.slice(0, 3));

  const reset = page.listResponse();
  await page.clearButton().click();
  const { url } = await reset;
  expect(new URL(url).searchParams.has('search')).toBe(false);
  expect(new URL(url).searchParams.has('accountId')).toBe(false);
  await expect(page.search()).toHaveValue('');
  await expect(page.accountFilter().locator('option:checked')).toHaveText(L.allAccountsOption);
  await expect(sharedPage.getByText(L.summaryFor(1, items.length, totalCount))).toBeVisible();
});

test('PSCT009 - Verify that a template row menu offers Update Template, View Document and Delete', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, plain } = await openList(sharedPage);
  expect(await page.openRowMenu(plain)).toEqual(L.rowMenuItems);
  await sharedPage.keyboard.press('Escape');
});

// Was a known bug (hard load left the page title blank, same as Organizations PSOR034 / Account Setup
// PSAC011); fixed in the app by 2026-12-15 (title shown on 3/3 hard loads), so this is a normal check now.
test('PSCT010 - Verify that a hard load of /contract-templates shows the page title', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ContractTemplatesPage(sharedPage);
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  await page.openByUrl(L.pageUrl);
  await page.rows().first().waitFor({ state: 'visible', timeout: 60000 });
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading, { timeout: 10000 });
});

// ── Detail (view) ────────────────────────────────────────────────────────────

test('PSCT011 - Verify that clicking a row opens the read-only detail with Name, Code, Account and Billing Frequency', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, withDocs } = await openList(sharedPage);
  const t = await page.openDetail(withDocs);
  const account = page.accounts.find(a => a.accountId === t.accountId);

  expect(await page.getDetailValue('Name')).toBe(t.name);
  expect(await page.getDetailValue('Code')).toBe(t.code || L.emptyDetailValue);
  if (account) expect(await page.getDetailValue('Account')).toBe(account.path);
  expect(await page.getDetailValue('Billing Frequency')).toBe(L.billingFrequencies[t.billingFrequency]);
  for (const b of [L.updateContractTemplateButton, L.deleteContractTemplateButton, L.backButton]) {
    await expect(page.detailButton(b)).toBeVisible();
  }
});

test('PSCT012 - Verify that the detail lines table matches the template\'s lines', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withDocs } = await openList(sharedPage);
  const t = await page.openDetail(withDocs);
  test.skip(!t.lines.length, 'Template has no lines');

  // The lines table renders after the detail loads; poll instead of reading it once.
  await expect.poll(async () => (await page.linesTable().locator('thead th').allTextContents()).map(s => s.trim()), { timeout: 30000 }).toEqual(L.lineColumns);
  const rows = await page.getLineRows();
  expect(rows).toHaveLength(t.lines.length);
  for (const [i, l] of t.lines.entries()) {
    expect(rows[i].slice(0, 7)).toEqual([
      l.isBillOnce ? `${l.serviceDisplayName} ${L.billOnceTag}` : l.serviceDisplayName,
      l.description ?? L.emptyDetailValue,
      String(l.quantity),
      money(l.unitPrice),
      money(l.unitPrice * l.quantity),
      l.unitOfMeasure ?? L.emptyDetailValue,
      l.isActive ? 'Active' : 'Inactive',
    ]);
  }
});

test('PSCT013 - Verify that a contract line row menu offers Edit and Delete', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withDocs } = await openList(sharedPage);
  const t = await page.openDetail(withDocs);
  test.skip(!t.lines.length, 'Template has no lines');

  await page.linesTable().locator('tbody tr').first().getByRole('button', { name: 'More actions' }).click();
  expect((await sharedPage.locator(L.openMenuItem).allInnerTexts()).map(s => s.trim())).toEqual(L.lineMenuItems);
  await sharedPage.keyboard.press('Escape');
});

test('PSCT014 - Verify that the detail lists the template\'s documents with Preview, Download and Delete, and Upload is disabled until files are chosen', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withDocs } = await openList(sharedPage);
  const t = await page.openDetail(withDocs);
  test.skip(!t.documents?.length, 'Template has no documents');

  const wrapper = sharedPage.locator('.page-wrapper');
  await expect(wrapper.getByText(L.documentsHint)).toBeVisible();
  await expect(page.detailButton(L.uploadButton)).toBeDisabled();
  for (const d of t.documents) {
    await expect(wrapper.getByText(d.fileName, { exact: true })).toBeVisible();
    await expect(wrapper.getByText(`${(d.fileSize / 1024).toFixed(1)} KB`, { exact: false }).first()).toBeVisible();
  }
  await expect(wrapper.getByRole('button', { name: 'Preview' })).toHaveCount(t.documents.length);
  await expect(wrapper.getByRole('button', { name: 'Download' })).toHaveCount(t.documents.length);
});

test('PSCT015 - Verify that "Back to Contract Templates" returns to the list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, plain } = await openList(sharedPage);
  await page.openDetail(plain);
  await page.detailButton(L.backButton).click();
  await sharedPage.waitForURL(`**${L.pageUrl}`);
  await page.rows().first().waitFor();
});

// ── Update ───────────────────────────────────────────────────────────────────

test('PSCT016 - Verify that Update Template opens ?edit=true prefilled with the account locked', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, plain } = await openList(sharedPage);
  await page.clickRowAction(plain, 'Update Template');
  await sharedPage.waitForURL(`**${L.pageUrl}/${plain.contractId}?edit=true`);

  await expect(page.nameInput()).toHaveValue(plain.name);
  await expect(page.codeInput()).toHaveValue(plain.code ?? '');
  await expect(page.billingSelect().locator('option:checked')).toHaveText(L.billingFrequencies[plain.billingFrequency]);
  await expect(page.accountSelect()).toBeDisabled();
  await expect(page.detailButton(L.updateTemplateButton)).toBeEnabled();
  await expect(page.detailButton(L.cancelButton)).toBeVisible();
});

test('PSCT017 - Verify that clearing Name shows "Name is required" and disables Update Template', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, plain } = await openList(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.clickRowAction(plain, 'Update Template');
  await page.nameInput().waitFor();

  await page.nameInput().fill('');
  await page.codeInput().click();
  await expect(sharedPage.getByText(L.nameRequiredError)).toBeVisible();
  await expect(page.detailButton(L.updateTemplateButton)).toBeDisabled();
  expect(writes).toHaveLength(0);
});

test('PSCT018 - Verify that Update Template sends a multipart PUT with the new values and shows the success toast (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, plain } = await openList(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.clickRowAction(plain, 'Update Template');
  await page.nameInput().waitFor();

  await page.nameInput().fill(`${plain.name} (edited)`);
  await page.billingSelect().selectOption({ label: 'Annual' });
  await page.detailButton(L.updateTemplateButton).click();

  await page.verifyToastContains(L.updatedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.contractApi(plain.contractId)}$`));
  expect(ContractTemplatesPage.requestJson(writes[0])).toMatchObject({ name: `${plain.name} (edited)`, billingFrequency: 3 });
});

// ── Delete ───────────────────────────────────────────────────────────────────

test('PSCT019 - Verify that Delete asks for confirmation naming the template, and Cancel keeps it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, plain, items } = await openList(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.clickRowAction(plain, 'Delete');

  const modal = sharedPage.locator(L.modal).last();
  await expect(modal).toContainText(L.deleteConfirmTitle);
  await expect(modal).toContainText(L.deleteConfirmFor(plain.name));
  await modal.getByRole('button', { name: L.cancelButton }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  await expect(page.rows()).toHaveCount(items.length);
  expect(writes).toHaveLength(0);
});

test('PSCT020 - Verify that confirming Delete sends DELETE for that template and shows "Contract template deleted successfully." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, plain } = await openList(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.clickRowAction(plain, 'Delete');

  await sharedPage.locator(L.modal).last().getByRole('button', { name: 'Delete', exact: true }).click();
  await page.verifyToastContains(L.deletedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.contractApi(plain.contractId)}$`));
});

// ── Add ──────────────────────────────────────────────────────────────────────

test('PSCT021 - Verify that the Add Contract Template page shows Account, Name, Code, Billing Frequency, a disabled Add Template, Cancel and Back', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openList(sharedPage);
  await page.openAddForm();

  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.addTitle);
  expect(await page.getFormAccountOptions()).toEqual([L.accountPlaceholder, ...page.accounts.map(a => a.path)]);
  await expect(sharedPage.getByText(L.accountHint)).toBeVisible();
  expect((await page.billingSelect().locator('option').allInnerTexts()).map(s => s.trim())).toEqual(L.billingFrequencies);
  await expect(page.billingSelect().locator('option:checked')).toHaveText('Monthly');
  await expect(page.submitAddButton()).toBeDisabled();
  await expect(page.detailButton(L.cancelButton)).toBeVisible();
  await expect(page.detailButton(L.backButton)).toBeVisible();
});

test('PSCT022 - Verify that Add Template stays disabled until both Account and Name are filled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openList(sharedPage);
  await page.openAddForm();

  await page.selectFormAccount(page.accounts[0].accountId);
  await expect(page.submitAddButton()).toBeDisabled();
  await page.nameInput().fill('Automation Template');
  await expect(page.submitAddButton()).toBeEnabled();
  await page.chooseFormAccount(L.accountPlaceholder).catch(() => {});
});

test('PSCT023 - Verify that Name and Code have max lengths 200 and 50', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openList(sharedPage);
  await page.openAddForm();
  await expect(page.nameInput()).toHaveAttribute('maxlength', String(L.nameMaxLength));
  await expect(page.codeInput()).toHaveAttribute('maxlength', String(L.codeMaxLength));
});

test('PSCT024 - Verify that Add Template posts a multipart request with account, name, code and billing frequency (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openList(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.openAddForm();
  const account = page.accounts[1] ?? page.accounts[0];

  await page.selectFormAccount(account.accountId);
  await page.nameInput().fill('Automation Template (mocked)');
  await page.codeInput().fill('AUTO-1');
  await page.billingSelect().selectOption({ label: 'Quarterly' });
  await page.submitAddButton().click();

  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.contractsApi}$`));
  expect(ContractTemplatesPage.requestJson(writes[0])).toMatchObject({
    accountId: account.accountId,
    name: 'Automation Template (mocked)',
    code: 'AUTO-1',
    billingFrequency: 1,
    isOrgDefined: true,
  });
});

test('PSCT025 - Verify that Cancel and "Back to Contract Templates" on the Add page return to the list without saving', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openList(sharedPage);
  const writes = await page.interceptContractWrites();
  for (const button of [L.cancelButton, L.backButton]) {
    await page.openAddForm();
    await page.nameInput().fill('Should not be saved');
    await page.detailButton(button).click();
    await sharedPage.waitForURL(`**${L.pageUrl}`);
    await page.rows().first().waitFor();
  }
  expect(writes).toHaveLength(0);
});

// Known bug (found 2026-10-29): a Name of only spaces passes the required check.
test('PSCT026 - Verify that a whitespace-only Name keeps Add Template disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: a Name of only spaces enables Add Template');
  const { page } = await openList(sharedPage);
  await page.openAddForm();
  await page.selectFormAccount(page.accounts[0].accountId);
  await page.nameInput().fill('    ');
  await page.codeInput().click();
  await expect(page.submitAddButton()).toBeDisabled({ timeout: 5000 });
});

// ── View Document ────────────────────────────────────────────────────────────

test('PSCT027 - Verify that View Document opens a Documents modal for the template listing its files', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withDocs } = await openList(sharedPage);
  test.skip(!withDocs.documents?.length, 'No template with documents');
  await page.clickRowAction(withDocs, 'View Document');

  const modal = sharedPage.locator(L.modal).last();
  await expect(modal.locator('.modal-title')).toHaveText(L.documentsHeading);
  await expect(modal).toContainText(withDocs.name);
  for (const d of withDocs.documents) await expect(modal.getByText(d.fileName, { exact: true })).toBeVisible();
  await expect(modal.getByRole('button', { name: L.uploadButton })).toBeDisabled();
  await modal.getByRole('button', { name: 'Close' }).last().click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
});

// ── Contract template lines (added 2026-11-02) ───────────────────────────────
// Line writes are plain JSON (not multipart) to /contracts/{id}/lines[/{lineId}]; all mocked.

async function openLinesTemplate(sharedPage: any) {
  const ctx = await openList(sharedPage);
  const t = await ctx.page.openDetail(ctx.withDocs);
  test.skip(!t.lines.length, 'Template has no lines');
  return { ...ctx, t };
}

test('PSCT028 - Verify that line Edit opens "Edit Contract Template Line" prefilled from the line, with the service locked', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openLinesTemplate(sharedPage);
  const line = t.lines[0];
  await page.clickLineAction(0, 'Edit');

  const m = page.modal();
  await expect(m.locator('.modal-title')).toHaveText(L.editLineTitle);
  const v = await page.lineModalValues();
  expect(v.service).toContain(line.serviceDisplayName);
  expect(v.billingType).not.toBe('');
  expect(v).toMatchObject({ description: line.description ?? '', uom: line.unitOfMeasure ?? '', unitPrice: String(line.unitPrice), quantity: String(line.quantity) });
  await expect(m.locator(L.lineService)).toBeDisabled();
  await expect(m.locator(L.lineBillingType)).toBeDisabled();
  await expect(m.locator(L.lineBillOnce)).toBeChecked({ checked: line.isBillOnce });
  await expect(m.locator(L.lineActive)).toBeChecked({ checked: line.isActive });
  await expect(m.locator(L.lineDescription)).toHaveAttribute('maxlength', String(L.lineDescriptionMaxLength));
  await expect(m.locator(L.lineUom)).toHaveAttribute('maxlength', String(L.lineUomMaxLength));
  await expect(m.getByRole('button', { name: L.saveLineButton })).toBeEnabled();
  await m.getByRole('button', { name: L.cancelButton }).click();
});

// Since 2026-12-15 Unit Price blocks the minus sign itself (typing "-5" leaves "5", ArrowDown stops
// at 0), so a negative price can't be entered and "Unit price cannot be negative." never shows.
// Quantity still accepts "-1" and reports it.
test('PSCT029 - Verify that the line form rejects an empty Unit Price or Quantity, blocks a negative Unit Price and rejects a negative Quantity', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openLinesTemplate(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.clickLineAction(0, 'Edit');
  const m = page.modal();
  const save = m.getByRole('button', { name: L.saveLineButton });
  const price = m.locator(L.lineUnitPrice);
  const originalPrice = await price.inputValue();

  for (const [field, value, error] of [
    [L.lineUnitPrice, '', L.unitPriceRequiredError],
    [L.lineQuantity, '', L.quantityRequiredError],
    [L.lineQuantity, '-1', L.quantityNegativeError],
  ]) {
    const original = await m.locator(field).inputValue();
    await m.locator(field).fill(value);
    await m.locator(L.lineDescription).click();
    await expect(m.getByText(error), `${field} = "${value}"`).toBeVisible();
    await expect(save).toBeDisabled();
    await m.locator(field).fill(original);
    await expect(save).toBeEnabled();
  }

  // Unit Price: the minus sign is dropped when typed, and the spinner can't go below 0.
  await price.fill('');
  await price.pressSequentially('-5');
  await expect(price).toHaveValue('5');
  await price.fill('0');
  await price.press('ArrowDown');
  await expect(price).toHaveValue('0');
  await m.locator(L.lineDescription).click();
  await expect(m.getByText(L.unitPriceNegativeError)).toHaveCount(0);
  await price.fill(originalPrice);
  await expect(save).toBeEnabled();

  await m.getByRole('button', { name: L.cancelButton }).click();
  expect(writes).toHaveLength(0);
});

test('PSCT030 - Verify that Save Line sends a PUT with the edited values and shows "Contract template line updated successfully." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openLinesTemplate(sharedPage);
  const line = t.lines[0];
  const writes = await page.interceptContractWrites();
  await page.clickLineAction(0, 'Edit');
  const m = page.modal();

  await m.locator(L.lineDescription).fill('Automation edit (mocked)');
  await m.locator(L.lineUnitPrice).fill('125.5');
  await m.locator(L.lineQuantity).fill('2');
  await m.locator(L.lineUom).fill('Space');
  await m.getByRole('button', { name: L.saveLineButton }).click();

  await page.verifyToastContains(L.lineUpdatedToast);
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.lineApi(t.contractId, line.contractLineId)}$`));
  expect(writes[0].postDataJSON()).toEqual({
    description: 'Automation edit (mocked)', quantity: 2, unitPrice: 125.5, unitOfMeasure: 'Space',
    isActive: line.isActive, isBillOnce: line.isBillOnce,
  });
});

test('PSCT031 - Verify that Cancel on the line Edit modal closes it without saving', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openLinesTemplate(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.clickLineAction(0, 'Edit');
  await page.modal().locator(L.lineDescription).fill('Should not be saved');
  await page.modal().getByRole('button', { name: L.cancelButton }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toHaveLength(0);
});

test('PSCT032 - Verify that line Delete asks for confirmation, and Cancel keeps the line', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openLinesTemplate(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.clickLineAction(0, 'Delete');

  const m = page.modal();
  await expect(m).toContainText(L.deleteConfirmTitle);
  await expect(m).toContainText(L.lineDeleteFor);
  await m.getByRole('button', { name: L.cancelButton }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  await expect(page.linesTable().locator('tbody tr')).toHaveCount(t.lines.length);
  expect(writes).toHaveLength(0);
});

test('PSCT033 - Verify that confirming line Delete sends DELETE for that line and shows "Contract template line deleted successfully." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openLinesTemplate(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.clickLineAction(0, 'Delete');
  await page.modal().getByRole('button', { name: 'Delete', exact: true }).click();

  await page.verifyToastContains(L.lineDeletedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.lineApi(t.contractId, t.lines[0].contractLineId)}$`));
});

// Add Line offers the account's services minus One-Time ones and ones already on a line.
// The services call is mocked so the offered list (and min/max limits) are known.
const SERVICES = {
  free: { accountServiceId: 9001, code: 'AUTO_SVC', name: 'Automation Service', displayName: null, billingType: 'Recurring' },
  ranged: { accountServiceId: 9003, code: 'AUTO_RANGE', name: 'Ranged', displayName: 'Ranged Service', billingType: 'Recurring', minimumQuantity: 1, maximumQuantity: 5 },
  oneTime: { accountServiceId: 9002, code: 'AUTO_ONCE', name: 'One Time Service', displayName: null, billingType: 'OneTime' },
};
const optionText = (s: { code: string; name: string; displayName: string | null }) => `${s.code} — ${s.displayName ?? s.name}`;

async function openAddLine(sharedPage: any, extra: any[] = [SERVICES.free, SERVICES.ranged]) {
  const ctx = await openList(sharedPage);
  // Line services are looked up on detail load, so mock before opening it. The first
  // existing line's service is included too, to check it is not offered again.
  const detail = sharedPage.waitForResponse((r: any) => new URL(r.url()).pathname.endsWith(L.contractApi(ctx.withDocs.contractId)) && r.request().method() === 'GET');
  await ctx.page.mockAccountServices(async () => {
    const lines: ContractTemplate['lines'] = (await (await detail).json()).data.lines;
    const used = lines.slice(0, 1).map(l => ({ accountServiceId: l.accountServiceId, code: 'USED', name: l.serviceDisplayName, displayName: null, billingType: 'Recurring' }));
    return [...extra, SERVICES.oneTime, ...used];
  });
  const t = await ctx.page.openDetail(ctx.withDocs);
  test.skip(!t.lines.length, 'Template has no lines');
  return { ...ctx, t };
}

test('PSCT034 - Verify that Add Line offers only unused, non One-Time services and stays disabled until service and price are set', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openAddLine(sharedPage);
  await page.detailButton(L.addLineButton).click();
  const m = page.modal();
  const add = m.getByRole('button', { name: L.addLineButton });

  await expect(m.locator('.modal-title')).toHaveText(L.addLineTitle);
  expect((await m.locator(`${L.lineService} option`).allInnerTexts()).map(s => s.trim()))
    .toEqual([L.servicePlaceholder, optionText(SERVICES.free), optionText(SERVICES.ranged)]);
  await expect(m.locator(L.lineDescription)).toHaveAttribute('placeholder', L.lineDescriptionPlaceholder);
  await expect(m.locator(L.lineBillOnce)).toHaveCount(0);
  await expect(m.locator(L.lineActive)).toHaveCount(0);
  await expect(add).toBeDisabled();

  await m.locator(L.lineService).selectOption({ label: optionText(SERVICES.free) });
  await expect(m.locator(L.lineBillingType)).toHaveValue('Recurring');
  await expect(add).toBeDisabled();
  await m.locator(L.lineUnitPrice).fill('10');
  await expect(add).toBeEnabled();
  await m.getByRole('button', { name: L.cancelButton }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
});

test('PSCT035 - Verify that a service\'s min/max quantity is shown and enforced on Add Line', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openAddLine(sharedPage);
  await page.detailButton(L.addLineButton).click();
  const m = page.modal();
  const add = m.getByRole('button', { name: L.addLineButton });

  await m.locator(L.lineService).selectOption({ label: optionText(SERVICES.ranged) });
  await expect(m.getByText(L.quantityRangeHint(1, 5))).toBeVisible();
  await m.locator(L.lineUnitPrice).fill('10');
  for (const [qty, enabled] of [['6', false], ['0', false], ['5', true], ['1', true]] as const) {
    await m.locator(L.lineQuantity).fill(qty);
    await m.locator(L.lineDescription).click();
    await expect(add, `quantity ${qty}`).toBeEnabled({ enabled });
  }
  await m.getByRole('button', { name: L.cancelButton }).click();
});

test('PSCT036 - Verify that Add Line posts the new line and shows "Contract template line added successfully." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openAddLine(sharedPage);
  const writes = await page.interceptContractWrites();
  await page.detailButton(L.addLineButton).click();
  const m = page.modal();

  await m.locator(L.lineService).selectOption({ label: optionText(SERVICES.free) });
  await m.locator(L.lineDescription).fill('Automation line (mocked)');
  await m.locator(L.lineUnitPrice).fill('10.25');
  await m.locator(L.lineQuantity).fill('3');
  await m.locator(L.lineUom).fill('Space');
  await m.getByRole('button', { name: L.addLineButton }).click();

  await page.verifyToastContains(L.lineAddedToast);
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.linesApi(t.contractId)}$`));
  expect(writes[0].postDataJSON()).toEqual({
    accountServiceId: SERVICES.free.accountServiceId, description: 'Automation line (mocked)',
    quantity: 3, unitPrice: 10.25, unitOfMeasure: 'Space', isBillOnce: false,
  });
});

test('PSCT037 - Verify that Add Line is disabled when every service is One-Time or already used', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openAddLine(sharedPage, []);
  await expect(page.detailButton(L.addLineButton)).toBeDisabled();
});

// ── Detail page actions ──────────────────────────────────────────────────────

test('PSCT038 - Verify that "Update Contract Template" on the detail switches to edit mode and locks lines, documents and Delete', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withDocs } = await openList(sharedPage);
  const t = await page.openDetail(withDocs);
  await page.detailButton(L.updateContractTemplateButton).click();

  await expect(page.nameInput()).toHaveValue(t.name);
  await expect(page.accountSelect()).toBeDisabled();
  await expect(page.detailButton(L.updateTemplateButton)).toBeEnabled();
  for (const b of [L.deleteContractTemplateButton, L.addLineButton, L.uploadButton]) await expect(page.detailButton(b)).toBeDisabled();
  if (t.lines.length) await expect(page.linesTable().getByRole('button', { name: 'More actions' }).first()).toBeDisabled();

  await page.detailButton(L.cancelButton).click();
  await expect(page.detailButton(L.updateContractTemplateButton)).toBeVisible();
  expect(await page.getDetailValue('Name')).toBe(t.name);
});

test('PSCT039 - Verify that "Delete Contract Template" on the detail confirms, sends DELETE and returns to the list (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, plain } = await openList(sharedPage);
  await page.openDetail(plain);
  const writes = await page.interceptContractWrites();
  await page.detailButton(L.deleteContractTemplateButton).click();

  const m = page.modal();
  await expect(m).toContainText(L.deleteConfirmTitle);
  await expect(m).toContainText(L.deleteConfirmFor(plain.name));
  await m.getByRole('button', { name: 'Delete', exact: true }).click();

  await page.verifyToastContains(L.deletedToast);
  await sharedPage.waitForURL(`**${L.pageUrl}`);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.contractApi(plain.contractId)}$`));
});

// ── Documents (detail page) ──────────────────────────────────────────────────

async function openDocsTemplate(sharedPage: any) {
  const ctx = await openList(sharedPage);
  const t = await ctx.page.openDetail(ctx.withDocs);
  test.skip(!t.documents?.length, 'Template has no documents');
  return { ...ctx, t };
}

test('PSCT040 - Verify that document Delete asks "Delete "<file>" from this template?", and Cancel keeps it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openDocsTemplate(sharedPage);
  const doc = t.documents[0];
  const writes = await page.interceptContractWrites();
  await page.documentRow(doc.fileName).getByRole('button', { name: 'Delete' }).click();

  const m = page.modal();
  await expect(m).toContainText(L.docDeleteTitle);
  await expect(m).toContainText(L.docDeleteFor(doc.fileName));
  await m.getByRole('button', { name: L.cancelButton }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  await expect(page.documentRow(doc.fileName)).toBeVisible();
  expect(writes).toHaveLength(0);
});

test('PSCT041 - Verify that confirming document Delete sends DELETE for that document and shows "Document deleted successfully." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openDocsTemplate(sharedPage);
  const doc = t.documents[0];
  const writes = await page.interceptContractWrites();
  await page.documentRow(doc.fileName).getByRole('button', { name: 'Delete' }).click();
  await page.modal().getByRole('button', { name: 'Delete', exact: true }).click();

  await page.verifyToastContains(L.docDeletedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.documentApi(t.contractId, doc.contractDocumentId)}$`));
});

test('PSCT042 - Verify that document Preview opens the file in a new tab', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openDocsTemplate(sharedPage);
  const popup = sharedPage.context().waitForEvent('page');
  await page.documentRow(t.documents[0].fileName).getByRole('button', { name: 'Preview' }).click();
  const tab = await popup;
  expect(tab.url()).toMatch(/^blob:/);
  await tab.close();
});

test('PSCT043 - Verify that document Download saves the file under its name', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, t } = await openDocsTemplate(sharedPage);
  const doc = t.documents[t.documents.length - 1];
  const download = sharedPage.waitForEvent('download');
  await page.documentRow(doc.fileName).getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe(doc.fileName);
});

test('PSCT044 - Verify that the file picker accepts PDF, DOCX, XLSX, JPG and PNG, and lists chosen files under "Ready to upload" with Remove', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withDocs } = await openList(sharedPage);
  await page.openDetail(withDocs);
  const input = sharedPage.locator(L.fileInput);
  await expect(input).toHaveAttribute('accept', L.fileAccept);
  await expect(page.uploadButton()).toBeDisabled();

  await input.setInputFiles([
    { name: 'automation-a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 a') },
    { name: 'automation-b.png', mimeType: 'image/png', buffer: Buffer.from('png') },
  ]);
  await expect(sharedPage.locator('.page-wrapper').getByText(L.readyToUpload, { exact: true })).toBeVisible();
  for (const name of ['automation-a.pdf', 'automation-b.png']) {
    await expect(page.documentRow(name)).toContainText(L.newBadge);
    await expect(page.documentRow(name)).toContainText(L.readyToUpload);
  }
  await expect(page.uploadButton()).toHaveText(L.uploadButtonFor(2));
  await expect(page.uploadButton()).toBeEnabled();

  await page.documentRow('automation-b.png').getByRole('button', { name: 'Remove' }).click();
  await expect(page.documentRow('automation-b.png')).toHaveCount(0);
  await expect(page.uploadButton()).toHaveText(L.uploadButtonFor(1));
});

test('PSCT045 - Verify that Upload sends the chosen files as multipart "Files" to /contracts/{id}/documents (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withDocs } = await openList(sharedPage);
  const t = await page.openDetail(withDocs);
  const uploaded = { contractDocumentId: 999999, contractId: t.contractId, contentType: 'Pdf', fileName: 'automation-upload.pdf', fileSize: 16, createdUtc: new Date().toISOString() };
  const writes = await page.interceptContractWrites([uploaded]);

  await sharedPage.locator(L.fileInput).setInputFiles({ name: 'automation-upload.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 upload') });
  await page.uploadButton().click();

  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.documentsApi(t.contractId)}$`));
  expect(writes[0].headers()['content-type']).toContain('multipart/form-data');
  expect(writes[0].postData()).toMatch(/name="Files"; filename="automation-upload\.pdf"/);
  // A failed upload keeps the file queued and toasts "Failed to upload documents."
  await expect(sharedPage.locator('.page-wrapper').getByText(L.readyToUpload, { exact: true })).toHaveCount(0);
  await expect(sharedPage.locator(L.toast).filter({ hasText: 'Failed to upload' })).toHaveCount(0);
});

test('PSCT046 - Verify that a blocked file type and a file over 25 MB are rejected with a toast and not queued', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, plain } = await openList(sharedPage);
  await page.openDetail(plain);
  const input = sharedPage.locator(L.fileInput);

  await input.setInputFiles({ name: 'automation.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') });
  await page.verifyToastContains(L.blockedTypeToast('automation.exe'));
  await input.setInputFiles({ name: 'automation-big.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(25 * 1024 * 1024 + 1, 1) });
  await page.verifyToastContains(L.tooLargeToast('automation-big.pdf'));

  await expect(sharedPage.locator('.page-wrapper').getByText(L.readyToUpload, { exact: true })).toHaveCount(0);
  await expect(page.uploadButton()).toBeDisabled();
});

test('PSCT047 - Verify that a template without documents shows "No documents on this template yet."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, items } = await openList(sharedPage);
  const noDocs = items.find(t => !t.documents?.length);
  test.skip(!noDocs, 'Every template has documents');
  await page.openDetail(noDocs!);
  await expect(sharedPage.locator('.page-wrapper').getByText(L.noDocumentsText)).toBeVisible();
  await expect(page.uploadButton()).toBeDisabled();
});
