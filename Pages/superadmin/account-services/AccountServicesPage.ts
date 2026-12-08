import { Page, Request, Locator, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { AccountServicesLocators } from '../../../locators/superadmin/account-services/AccountServicesLocators';

// occurrence: position among same-named accounts in the same group - Residential holds
// two accounts both named "Income", so name + group alone isn't unique.
export type IncomeAccount = { accountId: number; name: string; groupPath: string; occurrence: number };

export type AccountService = {
  accountServiceId: number;
  accountId: number;
  serviceDefinitionId: number;
  code: string;
  name: string;
  displayName: string | null;
  billingType: string;
  defaultUnitPrice: number | null;
  isActive: boolean;
};

type TreeNode = { accountId: number; name: string; accountType: string; children: TreeNode[] };

export class AccountServicesPage extends CommonSteps {
  // Income accounts from the /accounts/tree response captured on the last open, in tree order.
  incomeAccounts: IncomeAccount[] = [];

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // Clicking the sidebar link while already on /account-services is a no-op, so the
  // selected account and search text would carry over between tests (same SPA state-bleed
  // pattern as the report pages). Leaving via Dashboard first gives a fresh component.

  async openAccountServices() {
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === AccountServicesLocators.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const treeResponse = this.page.waitForResponse(r => r.url().includes(AccountServicesLocators.treeApi) && r.request().method() === 'GET', { timeout: this.timeout_large });
    await sidebar.getByRole('link', { name: AccountServicesLocators.sidebarLinkText, exact: true }).click();
    const tree = (await (await treeResponse).json()).data as TreeNode[];
    this.incomeAccounts = flattenIncomeAccounts(tree);
    await this.searchBox().waitFor({ state: 'visible', timeout: this.timeout_large });
    if (this.incomeAccounts.length) {
      await this.page.locator(AccountServicesLocators.accountButton).first().waitFor({ state: 'visible', timeout: this.timeout_large });
    }
  }

  // ── Layout ───────────────────────────────────────────────────────────────

  async verifyPageLayout() {
    await expect(this.page.locator(AccountServicesLocators.pageTitle)).toHaveText(AccountServicesLocators.heading);
    await expect(this.page.locator(AccountServicesLocators.cardTitle)).toHaveText(AccountServicesLocators.heading);
    const breadcrumb = this.page.locator(AccountServicesLocators.breadcrumbNav);
    await expect(breadcrumb.getByRole('link', { name: AccountServicesLocators.breadcrumbHome })).toBeVisible();
    await expect(breadcrumb).toContainText(AccountServicesLocators.heading);
    await expect(this.page.getByText(AccountServicesLocators.pickerHelperText)).toBeVisible();
    await expect(this.searchBox()).toBeVisible();
    await this.verifyEmptyDetailVisible();
  }

  async verifyEmptyDetailVisible() {
    await expect(this.page.getByText(AccountServicesLocators.emptyDetailText)).toBeVisible();
    await expect(this.panel()).toHaveCount(0);
  }

  // ── Account picker ───────────────────────────────────────────────────────

  searchBox(): Locator {
    return this.page.getByPlaceholder(AccountServicesLocators.searchPlaceholder);
  }

  async search(text: string) {
    await this.searchBox().fill(text);
    await this.waitForTime(800);
  }

  async getVisibleAccountNames(): Promise<string[]> {
    return (await this.page.locator(AccountServicesLocators.accountButton).allInnerTexts()).map(t => t.trim());
  }

  // Full paths from the headers' title attribute (header text itself is CSS upper-cased).
  async getVisibleGroupPaths(): Promise<string[]> {
    const headers = this.page.locator(AccountServicesLocators.accountGroupHeader);
    return await headers.evaluateAll(els => els.map(e => e.getAttribute('title') || ''));
  }

  async verifyNoAccountsMessageVisible() {
    await expect(this.page.getByText(AccountServicesLocators.noAccountsText)).toBeVisible();
    await expect(this.page.locator(AccountServicesLocators.accountButton)).toHaveCount(0);
  }

  findAccount(name: string, groupPath?: string): IncomeAccount {
    const account = this.incomeAccounts.find(a => a.name === name && (!groupPath || a.groupPath === groupPath));
    if (!account) throw new Error(`Income account "${name}"${groupPath ? ` under "${groupPath}"` : ''} not in /accounts/tree`);
    return account;
  }

  accountButton(account: IncomeAccount): Locator {
    return this.page.locator(AccountServicesLocators.accountGroup)
      .filter({ has: this.page.locator(`${AccountServicesLocators.accountGroupHeader}[title="${account.groupPath}"]`) })
      .getByRole('button', { name: account.name, exact: true })
      .nth(account.occurrence);
  }

  // Selects an account and returns the services the panel was built from (the real GET).
  async selectAccount(name: string, groupPath?: string): Promise<AccountService[]> {
    const account = this.findAccount(name, groupPath);
    const servicesResponse = this.page.waitForResponse(r =>
      new URL(r.url()).pathname.endsWith(AccountServicesLocators.servicesApiPath(account.accountId)) && r.request().method() === 'GET',
      { timeout: this.timeout_large });
    await this.accountButton(account).click();
    const services = (await (await servicesResponse).json()).data as AccountService[];
    await this.panel().locator('table').waitFor({ state: 'visible', timeout: this.timeout_large });
    return services;
  }

  // ── Services panel ───────────────────────────────────────────────────────

  panel(): Locator {
    return this.page.locator(AccountServicesLocators.servicesPanel);
  }

  async verifyPanelHeader(account: IncomeAccount) {
    const card = this.page.locator('.card-body', { has: this.panel() });
    await expect(card.locator('h5').first()).toHaveText(account.name);
    await expect(card.locator('p.small').first()).toHaveText(`${account.groupPath}${AccountServicesLocators.pathSeparator}${account.name}`);
    await expect(this.panel().getByText(AccountServicesLocators.panelDescription)).toBeVisible();
    await expect(this.panel().getByRole('button', { name: AccountServicesLocators.addServiceButton })).toBeVisible();
  }

  async getTableHeaders(): Promise<string[]> {
    return (await this.panel().locator('thead th').allInnerTexts()).map(t => t.trim());
  }

  serviceRow(code: string): Locator {
    return this.panel().locator('tbody tr').filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^\\s*${escapeRegExp(code)}\\s*$`) }) });
  }

  async getTableRows(): Promise<{ code: string; name: string; billingType: string; unitPrice: string; status: string }[]> {
    const rows = this.panel().locator('tbody tr');
    const result = [];
    for (let i = 0; i < await rows.count(); i++) {
      const cells = (await rows.nth(i).locator('td').allInnerTexts()).map(t => t.trim());
      result.push({ code: cells[0], name: cells[1], billingType: cells[2], unitPrice: cells[3], status: cells[4] });
    }
    return result;
  }

  async openRowMenu(code: string): Promise<string[]> {
    await this.serviceRow(code).getByRole('button', { name: AccountServicesLocators.moreActionsTitle }).click();
    const items = this.page.locator(AccountServicesLocators.openRowMenuItem);
    await items.first().waitFor({ state: 'visible', timeout: this.timeout_large });
    return (await items.allInnerTexts()).map(t => t.trim());
  }

  async clickRowAction(code: string, action: string) {
    await this.openRowMenu(code);
    await this.page.locator(AccountServicesLocators.openRowMenuItem, { hasText: action }).click();
  }

  async closeRowMenu() {
    await this.page.keyboard.press('Escape');
    await expect(this.page.locator(AccountServicesLocators.openRowMenuItem)).toHaveCount(0);
  }

  // ── Add / Edit form ──────────────────────────────────────────────────────

  form(): Locator {
    return this.panel().locator('form');
  }

  async openAddServiceForm() {
    await this.panel().getByRole('button', { name: AccountServicesLocators.addServiceButton }).click();
    await this.form().locator(AccountServicesLocators.catalogServiceToggle).waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async getFormLabels(): Promise<string[]> {
    return (await this.form().locator('label.form-label').allInnerTexts()).map(t => t.trim());
  }

  // Text on the Catalog Service toggle: the placeholder until a service is picked.
  async getCatalogToggleLabel(): Promise<string> {
    return (await this.form().locator(AccountServicesLocators.catalogServiceToggle).innerText()).trim();
  }

  // Opens the dropdown, reads its items ("CODE — Name") and closes it again.
  async getCatalogOptions(): Promise<string[]> {
    const toggle = this.form().locator(AccountServicesLocators.catalogServiceToggle);
    await toggle.click();
    const items = this.form().locator(AccountServicesLocators.catalogServiceItems);
    await items.first().waitFor({ state: 'visible', timeout: this.timeout_large });
    const options = (await items.allInnerTexts()).map(t => t.trim());
    await toggle.click();
    await expect(this.form().locator('.catalog-service-menu.show')).toHaveCount(0);
    return options;
  }

  // Catalog codes offered in the dropdown, i.e. option text before " — ".
  async getCatalogOptionCodes(): Promise<string[]> {
    return (await this.getCatalogOptions())
      .filter(o => o !== AccountServicesLocators.catalogServicePlaceholder)
      .map(o => o.split(AccountServicesLocators.catalogOptionSeparator)[0].trim());
  }

  async selectCatalogService(code: string) {
    const option = (await this.getCatalogOptions()).find(o => o.split(AccountServicesLocators.catalogOptionSeparator)[0].trim() === code);
    if (!option) throw new Error(`Catalog service "${code}" not offered`);
    await this.form().locator(AccountServicesLocators.catalogServiceToggle).click();
    await this.form().locator(AccountServicesLocators.catalogServiceItems).filter({ hasText: option }).first().click();
  }

  async getSelectedBillingType(): Promise<string> {
    return (await this.form().locator(`${AccountServicesLocators.billingTypeSelect} option:checked`).innerText()).trim();
  }

  async getBillingTypeOptions(): Promise<string[]> {
    return (await this.form().locator(`${AccountServicesLocators.billingTypeSelect} option`).allInnerTexts()).map(t => t.trim());
  }

  async fillServiceForm(data: { displayName?: string; description?: string; unitOfMeasure?: string; unitPrice?: string; minQuantity?: string; maxQuantity?: string; billingType?: string }) {
    const form = this.form();
    if (data.displayName !== undefined) await form.locator(AccountServicesLocators.displayNameInput).fill(data.displayName);
    if (data.billingType !== undefined) await form.locator(AccountServicesLocators.billingTypeSelect).selectOption({ label: data.billingType });
    if (data.description !== undefined) await form.locator(AccountServicesLocators.descriptionInput).fill(data.description);
    if (data.unitOfMeasure !== undefined) await form.locator(AccountServicesLocators.unitOfMeasureInput).fill(data.unitOfMeasure);
    if (data.unitPrice !== undefined) await form.locator(AccountServicesLocators.unitPriceInput).fill(data.unitPrice);
    if (data.minQuantity !== undefined) await form.locator(AccountServicesLocators.minQuantityInput).fill(data.minQuantity);
    if (data.maxQuantity !== undefined) await form.locator(AccountServicesLocators.maxQuantityInput).fill(data.maxQuantity);
  }

  // The "n/max" counter under a text field.
  async getCharCounter(fieldSelector: string): Promise<string> {
    return (await this.form().locator(fieldSelector).locator('xpath=following-sibling::div[1]//small').innerText()).trim();
  }

  async getMaxLength(fieldSelector: string): Promise<number> {
    return Number(await this.form().locator(fieldSelector).getAttribute('maxlength'));
  }

  async clickAssignService() {
    await this.form().getByRole('button', { name: AccountServicesLocators.assignServiceButton }).click();
  }

  async clickSaveChanges() {
    await this.form().getByRole('button', { name: AccountServicesLocators.saveChangesButton }).click();
  }

  async clickFormCancel() {
    await this.form().getByRole('button', { name: AccountServicesLocators.cancelButton }).click();
    await expect(this.form()).toHaveCount(0);
  }

  async verifyFormClosed() {
    await expect(this.form()).toHaveCount(0, { timeout: this.timeout_large });
    await expect(this.panel().locator('table')).toBeVisible();
  }

  async verifyFieldError(text: string) {
    await expect(this.form().getByText(text)).toBeVisible();
  }

  // Every number field renders its own "Must be 0 or greater" feedback, so a form-wide text
  // match hits several; this reads the one belonging to the given field.
  async verifyFieldErrorFor(fieldSelector: string, text: string) {
    await expect(this.form().locator(`${fieldSelector} ~ .invalid-feedback`)).toHaveText(text);
    await expect(this.form().locator(fieldSelector)).toHaveClass(/ng-invalid/);
  }

  // ── Remove inline confirm ────────────────────────────────────────────────

  removeConfirm(name: string): Locator {
    return this.panel().locator('.alert-danger').filter({ hasText: AccountServicesLocators.removeConfirmFor(name) });
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(AccountServicesLocators.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── API mocking ──────────────────────────────────────────────────────────
  // Records every non-GET call to /accounts/{id}/services** and answers it with a fake
  // success, so no real assignment changes. Deactivate/Activate fire their PUT with no
  // confirmation, so they must never be clicked without this.

  async interceptServiceWrites(): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(AccountServicesLocators.servicesApiGlob, async route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: null, error: null }) });
    });
    return writes;
  }

  // Rewrites the real services GET for one account, e.g. to show an inactive row or a price.
  async mockServicesList(accountId: number, transform: (services: AccountService[]) => AccountService[]) {
    await this.page.route(`**${AccountServicesLocators.servicesApiPath(accountId)}`, async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const response = await route.fetch();
      const json = await response.json();
      json.data = transform(json.data);
      await route.fulfill({ response, json });
    });
  }

  // Strips every Income node from the real /accounts/tree GET so the org looks like it has no
  // income accounts. No org on dev reliably stays empty (Automation QA Org gained 20 on
  // 2026-11-13), so the empty state is mocked. Register before openAccountServices().
  async mockTreeWithoutIncomeAccounts() {
    await this.page.route(`**${AccountServicesLocators.treeApi}**`, async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const response = await route.fetch();
      const json = await response.json();
      json.data = stripIncomeNodes(json.data as TreeNode[]);
      await route.fulfill({ response, json });
    });
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }
}

function flattenIncomeAccounts(nodes: TreeNode[], ancestors: string[] = []): IncomeAccount[] {
  const result: IncomeAccount[] = [];
  const groupPath = ancestors.join(AccountServicesLocators.pathSeparator);
  for (const node of nodes) {
    if (node.accountType === 'Income') {
      const occurrence = result.filter(a => a.groupPath === groupPath && a.name === node.name).length;
      result.push({ accountId: node.accountId, name: node.name, groupPath, occurrence });
    }
    result.push(...flattenIncomeAccounts(node.children || [], [...ancestors, node.name]));
  }
  return result;
}

function stripIncomeNodes(nodes: TreeNode[]): TreeNode[] {
  return nodes
    .filter(n => n.accountType !== 'Income')
    .map(n => ({ ...n, children: stripIncomeNodes(n.children || []) }));
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
