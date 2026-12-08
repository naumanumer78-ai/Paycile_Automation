import { Page, Locator, Request, Response, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { CustomersLocators as L } from '../../../locators/superadmin/customers/CustomersLocators';
import { ContractTemplatesPage, TemplateAccount } from '../contract-templates/ContractTemplatesPage';

export type Customer = {
  customerId: number; customerCode: string | null; displayName: string; primaryEmail: string; isActive: boolean;
  isSignInDeactivated?: boolean;
};

// API values -> what the page prints.
export const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const words = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2');

export class CustomersPage extends CommonSteps {
  // Containers offered by the picker (same rule as Contract Templates), from the last /accounts/tree.
  accounts: TemplateAccount[] = [];
  // The selected account's customers, from the last /customers/by-account/{id}.
  customers: Customer[] = [];

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already on /customers is a no-op (SPA state bleed), and a modal
  // left open by a previous test blocks the sidebar - handle both first.

  async open() {
    while (await this.page.locator(L.modal).count()) {
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(500);
    }
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname.startsWith(L.pageUrl)) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const tree = this.json(L.treeApi);
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    this.accounts = ContractTemplatesPage.templateAccounts(await tree);
    await this.pickerButtons().first().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  // Opens the page and picks an account by name; returns its customers.
  async openAccount(name: string): Promise<Customer[]> {
    await this.open();
    return this.pickAccount(name);
  }

  async pickAccount(name: string): Promise<Customer[]> {
    const account = this.account(name);
    const list = this.json(L.byAccountApi(account.accountId));
    await this.pickerButton(name).click();
    this.customers = await list;
    await expect(this.workspace().locator('h5').first()).toHaveText(name, { timeout: this.timeout_large });
    return this.customers;
  }

  account(name: string): TemplateAccount {
    return this.accounts.find(a => a.path.split(' › ').pop() === name)!;
  }

  // Opens a customer from the list; resolves with their contracts (the default tab).
  async openCustomer(name: string): Promise<{ customer: Customer; contracts: any[] }> {
    const customer = this.customers.find(c => c.displayName === name)!;
    const contracts = this.json(`/contracts/by-customer/${customer.customerId}/with-lines`);
    await this.customerCard(name).click();
    const data = await contracts;
    await expect(this.workspace().locator('h5').first()).toHaveText(name, { timeout: this.timeout_large });
    return { customer, contracts: data.items };
  }

  // Switches tab; when `api` is given, resolves with that GET's data.
  async openTab(name: string, api?: string): Promise<any> {
    const response = api ? this.json(api) : Promise.resolve(undefined);
    await this.workspace().getByRole('tab', { name, exact: true }).click();
    const data = await response;
    await this.page.waitForTimeout(500);
    return data;
  }

  // Resolves with `data` of the next GET whose path+query contains `fragment`.
  async json(fragment: string): Promise<any> {
    const r = await this.page.waitForResponse(res => res.request().method() === 'GET' && res.url().includes(fragment) && res.url().includes('/api/v1/'), { timeout: this.timeout_large });
    return (await r.json()).data;
  }

  // ── Picker / list ────────────────────────────────────────────────────────

  picker(): Locator {
    return this.page.locator(L.pickerCard);
  }

  pickerButtons(): Locator {
    return this.picker().getByRole('button');
  }

  pickerButton(name: string): Locator {
    return this.picker().getByRole('button', { name, exact: true });
  }

  workspace(): Locator {
    return this.page.locator(L.workspace);
  }

  // Customer cards are buttons holding name, [Inactive], email and code.
  customerCards(): Locator {
    return this.workspace().getByRole('button').filter({ hasText: '@' });
  }

  customerCard(name: string): Locator {
    return this.customerCards().filter({ has: this.page.getByText(name, { exact: true }) }).first();
  }

  async cardTexts(): Promise<string[][]> {
    return (await this.customerCards().allInnerTexts()).map(t => t.split('\n').map(s => s.trim()).filter(Boolean));
  }

  workspaceButton(name: string | RegExp): Locator {
    return this.workspace().getByRole('button', { name, exact: typeof name === 'string' });
  }

  // ── Tables (active tab) ──────────────────────────────────────────────────

  pane(): Locator {
    return this.workspace().locator(L.activePane);
  }

  table(): Locator {
    return this.pane().locator('table').first();
  }

  async headers(): Promise<string[]> {
    return (await this.table().locator('thead th').allInnerTexts()).map(t => t.trim());
  }

  // Top-level rows only (expanded detail rows hold nested tables).
  rows(): Locator {
    return this.table().locator(':scope > tbody > tr').filter({ has: this.page.locator(':scope > td:last-child button[title="More actions"], :scope > td:last-child button.dropdown-toggle') });
  }

  async rowCells(): Promise<string[][]> {
    const result: string[][] = [];
    for (let i = 0; i < await this.rows().count(); i++) {
      result.push((await this.rows().nth(i).locator(':scope > td').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()));
    }
    return result;
  }

  rowWith(text: string): Locator {
    return this.rows().filter({ hasText: text }).first();
  }

  async openRowMenu(row: Locator): Promise<string[]> {
    await row.locator(':scope > td:last-child button').first().click();
    const items = this.page.locator(L.openMenuItem);
    await items.first().waitFor({ state: 'visible', timeout: this.timeout_large });
    return (await items.allInnerTexts()).map(t => t.trim());
  }

  async rowAction(row: Locator, action: string) {
    await this.openRowMenu(row);
    await this.page.locator(L.openMenuItem, { hasText: action }).first().click();
  }

  async expand(row: Locator) {
    await row.locator(':scope > td').first().click();
  }

  modal(): Locator {
    return this.page.locator(L.modal).last();
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── Real billing writes (cross-portal tests only) ────────────────────────
  // These hit the real API. The single-portal Customers spec mocks every write; only the
  // cross-portal specs call these, and they clean up after themselves (void).

  // Charges tab must be open. Creates a one-off charge and returns the service it used.
  // Some services can't take any charge (e.g. Commercial's "Application Fee" has a maximum quantity
  // of 0 and the API answers 422 "Quantity cannot exceed the account service's maximum of 0.0000."),
  // and the services list doesn't expose the limit, so each billable service is tried in turn. A
  // rejected POST creates nothing. (2026-11-23)
  async createCharge(charge: { unitPrice: number; quantity?: number; date: string; description: string }): Promise<string> {
    await this.workspaceButton(L.newChargeButton).click();
    const pane = this.pane();
    const select = pane.locator('select[formcontrolname=accountServiceId]');
    await select.locator('option').nth(1).waitFor({ state: 'attached', timeout: this.timeout_large });
    const options = await select.locator('option').count();
    const rejected: string[] = [];
    for (let index = 1; index < options; index++) {
      await select.selectOption({ index });
      await pane.locator('input[formcontrolname=quantity]').fill(String(charge.quantity ?? 1));
      await pane.locator('input[formcontrolname=unitPrice]').fill(String(charge.unitPrice));
      await pane.locator('input[type=date]').fill(charge.date);
      await pane.locator('textarea').fill(charge.description);
      const service = (await select.locator('option').nth(index).innerText()).trim();
      const posted = this.page.waitForResponse(r => r.request().method() === 'POST' && /\/api\/v1\/charges$/.test(new URL(r.url()).pathname), { timeout: this.timeout_large });
      await pane.getByRole('button', { name: L.createChargeButton }).click();
      const response = await posted;
      if (response.status() === 422) {
        rejected.push(`${service}: ${(await response.json().catch(() => ({}))).error}`);
        continue;
      }
      await expectOk(response);
      await this.verifyToastContains(L.chargeCreatedToast);
      return service;
    }
    throw new Error(`Every billable service rejected the charge:\n${rejected.join('\n')}`);
  }

  // Invoices tab must be open. Generates a draft from every pending charge of the customer and
  // resolves with the reloaded invoice list (drafts included).
  async generateInvoice(customerId: number): Promise<any[]> {
    const posted = this.page.waitForResponse(r => r.request().method() === 'POST' && /\/api\/v1\/invoices$/.test(new URL(r.url()).pathname), { timeout: this.timeout_large });
    const reloaded = this.reloadedInvoices(customerId, posted);
    await this.workspaceButton(L.generateInvoiceButton).click();
    await expectOk(await posted);
    await this.verifyToastContains(L.draftGeneratedToast);
    return reloaded;
  }

  // Drafts view must be showing. Finalizes the draft; resolves with the reloaded invoice list.
  async finalizeDraft(customerId: number, invoiceId: number): Promise<any[]> {
    const patched = this.page.waitForResponse(r => r.request().method() === 'PATCH' && r.url().includes(`/api/v1/invoices/${invoiceId}/finalize`), { timeout: this.timeout_large });
    const reloaded = this.reloadedInvoices(customerId, patched);
    await this.rowAction(this.rowWith(L.draftLabel(invoiceId)), L.finalizeAction);
    await expectOk(await patched);
    await this.verifyToastContains(L.finalizedToast);
    return reloaded;
  }

  // Invoices view must be showing. Voids the invoice through the confirm modal.
  async voidInvoice(invoiceNumber: string) {
    await this.rowAction(this.rowWith(invoiceNumber), L.voidAction);
    const patched = this.page.waitForResponse(r => r.request().method() === 'PATCH' && /\/api\/v1\/invoices\/\d+\/void/.test(r.url()), { timeout: this.timeout_large });
    await this.modal().getByRole('button', { name: L.voidTitle, exact: true }).click();
    await expectOk(await patched);
    await this.verifyToastContains(L.voidedToast);
  }

  // The panel re-fetches GET /invoices?CustomerId=<id> after each write; wait for the one after `write`.
  // The listener is registered before the write so a fast reload can't slip past it.
  private async reloadedInvoices(customerId: number, write: Promise<Response>): Promise<any[]> {
    let written = false;
    write.then(() => { written = true; }, () => {});
    const r = await this.page.waitForResponse(res => written && res.request().method() === 'GET' && new URL(res.url()).pathname.endsWith('/api/v1/invoices') && new URL(res.url()).searchParams.get('CustomerId') === String(customerId), { timeout: this.timeout_large });
    return (await r.json()).data;
  }

  // ── API mocking ──────────────────────────────────────────────────────────
  // Records every non-GET API call and answers it with a fake success.

  async interceptWrites(data: any = null): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(L.writeGlob, async route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data, error: null }) });
    });
    return writes;
  }

  async mockPendingInvites(invites: any[]) {
    await this.page.route(L.invitesGlob, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: invites, error: null }) }));
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }
}

export const pathOf = (r: Request | Response) => new URL(r.url()).pathname + new URL(r.url()).search;

// Fails with the method, path, status and server error body, so a rejected real write explains itself.
async function expectOk(r: Response) {
  if (!r.ok()) {
    const body = await r.text().catch(() => '');
    throw new Error(`${r.request().method()} ${pathOf(r)} -> ${r.status()}: ${body.slice(0, 500)}`);
  }
}
