import { Page, Locator, Request, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { ContractTemplatesLocators as L } from '../../../locators/superadmin/contract-templates/ContractTemplatesLocators';
import config from '../../../config';

type TreeNode = { accountId: number; name: string; accountType: string; children: TreeNode[] };

export type ContractLine = {
  contractLineId: number; accountServiceId: number; serviceDisplayName: string; description: string | null; unitPrice: number;
  quantity: number; unitOfMeasure: string | null; isActive: boolean; isBillOnce: boolean;
};
export type ContractDocument = { contractDocumentId: number; fileName: string; fileSize: number; createdUtc: string };
export type ContractTemplate = {
  contractId: number; accountId: number; accountName: string; name: string; code: string | null;
  status: number; billingFrequency: number; lines: ContractLine[]; documents: ContractDocument[];
};
export type TemplateAccount = { accountId: number; path: string };
export type AccountService = {
  accountServiceId: number; code: string; name: string; displayName: string | null; billingType: string;
  isActive: boolean; minimumQuantity: number | null; maximumQuantity: number | null;
};

export class ContractTemplatesPage extends CommonSteps {
  // Containers offered by the Account filter / Add form, from the last /accounts/tree.
  accounts: TemplateAccount[] = [];

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already under /contract-templates is a no-op (SPA state bleed),
  // and a modal left open by a previous test blocks the sidebar - handle both first.

  async openList(): Promise<{ items: ContractTemplate[]; totalCount: number }> {
    if (await this.page.locator(L.modal).count()) {
      await this.page.keyboard.press('Escape');
      await expect(this.page.locator(L.modal)).toHaveCount(0, { timeout: this.timeout_large });
    }
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname.startsWith(L.pageUrl)) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const tree = this.page.waitForResponse(r => r.url().includes(L.treeApi) && r.request().method() === 'GET', { timeout: this.timeout_large });
    const list = this.listResponse();
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    this.accounts = ContractTemplatesPage.templateAccounts((await (await tree).json()).data);
    const result = await list;
    await this.rows().first().waitFor({ state: 'visible', timeout: this.timeout_large });
    return result;
  }

  async openByUrl(path: string) {
    await this.page.goto(config.superadminPortalUrl + path, { waitUntil: 'domcontentloaded', timeout: this.timeout_large });
  }

  // Resolves with the next GET /contracts?… list response.
  async listResponse(): Promise<{ url: string; items: ContractTemplate[]; totalCount: number }> {
    const r = await this.page.waitForResponse(res => new URL(res.url()).pathname.endsWith(L.contractsApi) && res.request().method() === 'GET', { timeout: this.timeout_large });
    const data = (await r.json()).data;
    return { url: r.url(), items: data.items, totalCount: data.totalCount };
  }

  // "Same accounts as Customers": containers with at least one direct Income child.
  static templateAccounts(tree: TreeNode[]): TemplateAccount[] {
    const result: TemplateAccount[] = [];
    const walk = (nodes: TreeNode[], ancestors: string[]) => {
      for (const n of nodes) {
        const path = [...ancestors, n.name];
        if (n.accountType === 'Container' && (n.children || []).some(c => c.accountType === 'Income')) {
          result.push({ accountId: n.accountId, path: path.join(' › ') });
        }
        walk(n.children || [], path);
      }
    };
    walk(tree, []);
    return result;
  }

  // ── List ─────────────────────────────────────────────────────────────────

  search(): Locator {
    return this.page.getByPlaceholder(L.searchPlaceholder);
  }

  accountFilter(): Locator {
    return this.page.getByLabel(L.accountFilterLabel);
  }

  clearButton(): Locator {
    return this.page.locator(L.toolbar).getByRole('button', { name: L.clearButton });
  }

  async searchFor(text: string) {
    const response = this.listResponse();
    await this.search().fill(text);
    const result = await response;
    await this.waitForTime(500);
    return result;
  }

  async filterByAccount(accountId: number) {
    const response = this.listResponse();
    await this.accountFilter().selectOption({ index: this.accounts.findIndex(a => a.accountId === accountId) + 1 });
    const result = await response;
    await this.waitForTime(500);
    return result;
  }

  rows(): Locator {
    return this.page.locator('.page-wrapper table').first().locator('tbody tr');
  }

  rowFor(name: string, nth = 0): Locator {
    return this.rows().filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^\\s*${escapeRegExp(name)}\\s*$`) }) }).nth(nth);
  }

  async getRows(): Promise<{ name: string; code: string; account: string; billing: string }[]> {
    const result = [];
    for (let i = 0; i < await this.rows().count(); i++) {
      const c = (await this.rows().nth(i).locator('td').allInnerTexts()).map(t => t.trim());
      if (c.length >= 4) result.push({ name: c[0], code: c[1], account: c[2], billing: c[3] });
    }
    return result;
  }

  async getTableHeaders(): Promise<string[]> {
    return (await this.page.locator('.page-wrapper table').first().locator('thead th').allTextContents()).map(t => t.trim());
  }

  async openRowMenu(template: ContractTemplate): Promise<string[]> {
    await this.rowForTemplate(template).getByRole('button', { name: 'More actions' }).click();
    const items = this.page.locator(L.openMenuItem);
    await items.first().waitFor({ state: 'visible', timeout: this.timeout_large });
    return (await items.allInnerTexts()).map(t => t.trim());
  }

  async clickRowAction(template: ContractTemplate, action: string) {
    await this.openRowMenu(template);
    await this.page.locator(L.openMenuItem, { hasText: action }).first().click();
  }

  // Names repeat ("Nauman sharing project" x2), so match on name + account cell.
  rowForTemplate(t: ContractTemplate): Locator {
    return this.rows()
      .filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^\\s*${escapeRegExp(t.name)}\\s*$`) }) })
      .filter({ has: this.page.locator('td:nth-child(3)', { hasText: new RegExp(`^\\s*${escapeRegExp(t.accountName)}\\s*$`) }) })
      .first();
  }

  // ── Detail ───────────────────────────────────────────────────────────────

  // Opens the read-only detail by clicking the row; returns the template with its lines.
  async openDetail(template: ContractTemplate): Promise<ContractTemplate> {
    const response = this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.contractApi(template.contractId)) && r.request().method() === 'GET', { timeout: this.timeout_large });
    await this.rowForTemplate(template).locator('td').first().click();
    await this.page.waitForURL(`**${L.pageUrl}/${template.contractId}`, { timeout: this.timeout_large });
    const full = (await (await response).json()).data as ContractTemplate;
    await expect(this.page.locator(L.pageTitle)).toHaveText(L.detailTitle, { timeout: this.timeout_large });
    return full;
  }

  async getDetailValue(label: string): Promise<string> {
    const field = this.page.locator('.page-wrapper').getByText(label, { exact: true }).first();
    return (await field.locator('xpath=following-sibling::p[1]').innerText()).trim();
  }

  linesTable(): Locator {
    return this.page.locator('.page-wrapper table').filter({ has: this.page.locator('th', { hasText: 'Service' }) });
  }

  async getLineRows(): Promise<string[][]> {
    const rows = this.linesTable().locator('tbody tr');
    const result: string[][] = [];
    for (let i = 0; i < await rows.count(); i++) result.push((await rows.nth(i).locator('td').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()));
    return result;
  }

  detailButton(name: string): Locator {
    return this.page.locator('.page-wrapper').getByRole('button', { name, exact: true });
  }

  async clickLineAction(index: number, action: 'Edit' | 'Delete') {
    await this.linesTable().locator('tbody tr').nth(index).getByRole('button', { name: 'More actions' }).click();
    await this.page.locator(L.openMenuItem, { hasText: action }).first().click();
  }

  // The Add / Edit line modal, and the Confirm Delete / Delete Document modals.
  modal(): Locator {
    return this.page.locator(L.modal).last();
  }

  async lineModalValues() {
    const m = this.modal();
    return {
      service: (await m.locator(`${L.lineService} option:checked`).innerText()).trim(),
      billingType: await m.locator(L.lineBillingType).inputValue(),
      description: await m.locator(L.lineDescription).inputValue(),
      uom: await m.locator(L.lineUom).inputValue(),
      unitPrice: await m.locator(L.lineUnitPrice).inputValue(),
      quantity: await m.locator(L.lineQuantity).inputValue(),
    };
  }

  // Each uploaded (or pending) document is a .list-group-item holding its name and buttons.
  documentRow(fileName: string): Locator {
    return this.page.locator('.page-wrapper .list-group-item').filter({ has: this.page.getByText(fileName, { exact: true }) });
  }

  uploadButton(): Locator {
    return this.page.locator('.page-wrapper').getByRole('button', { name: /Upload/ });
  }

  // Services offered by Add Line come from GET /accounts/{id}/services; answer it with a fixed list.
  // Accepts a list, or a function resolving one (for ids only known once the detail loads).
  async mockAccountServices(services: Partial<AccountService>[] | (() => Promise<Partial<AccountService>[]>)) {
    await this.page.route(L.accountServicesGlob, async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const list = typeof services === 'function' ? await services() : services;
      const data = list.map(s => ({ isActive: true, minimumQuantity: null, maximumQuantity: null, description: null, unitOfMeasure: null, defaultUnitPrice: null, ...s }));
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data, error: null }) });
    });
  }

  // ── Add / Edit form ──────────────────────────────────────────────────────

  accountSelect(): Locator {
    return this.page.getByLabel(L.accountSelectLabel);
  }

  nameInput(): Locator {
    return this.page.getByLabel(L.nameLabel);
  }

  codeInput(): Locator {
    return this.page.getByLabel(L.codeLabel, { exact: true });
  }

  billingSelect(): Locator {
    return this.page.getByLabel(L.billingLabel);
  }

  async openAddForm() {
    await this.page.locator(L.toolbar).getByRole('button', { name: L.addTemplateButton }).click();
    await this.page.waitForURL(`**${L.addUrl}`, { timeout: this.timeout_large });
    await this.nameInput().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  submitAddButton(): Locator {
    return this.page.locator('.page-wrapper form').getByRole('button', { name: L.addTemplateButton });
  }

  // Since 2026-12-01 the form's Account field is an ngbDropdown (button#accountId + .dropdown-menu of
  // button.dropdown-item: "Select account", then each account path), not a <select>.
  private formAccountItems(): Locator {
    return this.page.locator('.account-dropdown-menu.show .dropdown-item');
  }

  async getFormAccountOptions(): Promise<string[]> {
    await this.accountSelect().click();
    await this.formAccountItems().first().waitFor({ timeout: this.timeout_large });
    const options = (await this.formAccountItems().allInnerTexts()).map(t => t.trim());
    await this.accountSelect().click();   // close it again
    await expect(this.page.locator('.account-dropdown-menu.show')).toHaveCount(0);
    return options;
  }

  // Picks an option by its exact text ("Select account" clears the choice).
  async chooseFormAccount(text: string) {
    await this.accountSelect().click();
    await this.formAccountItems().filter({ hasText: new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).click();
  }

  async selectFormAccount(accountId: number) {
    await this.chooseFormAccount(this.accounts.find(a => a.accountId === accountId)!.path);
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── API mocking ──────────────────────────────────────────────────────────
  // Records every non-GET call to /contracts** and answers it with a fake success.

  // `data` is the fake response's data field (document upload needs the uploaded documents back).
  async interceptContractWrites(data: any = null): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(L.contractsWriteGlob, async route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data, error: null }) });
    });
    return writes;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  // Contract writes are multipart with a single "request" field holding JSON.
  static requestJson(request: Request): Record<string, any> {
    const m = (request.postData() || '').match(/name="request"\r?\n\r?\n([\s\S]*?)\r?\n--/);
    return m ? JSON.parse(m[1]) : {};
  }
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
