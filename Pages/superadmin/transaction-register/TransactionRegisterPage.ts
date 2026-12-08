import { Page, Locator, Request, Response, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { TransactionRegisterLocators as L } from '../../../locators/superadmin/transaction-register/TransactionRegisterLocators';
import config from '../../../config';

// One row of GET /payments/gateway-transactions (fields the page reads).
export type GatewayTransaction = {
  providerTransactionId: string | null; tenantGatewayId: number; transactionDateUtc: string; amount: number | null;
  processingFee: number | null; paymentType: string | null; isAch: boolean; outcome: string | null; status: string | null;
  settled: boolean; settledDateUtc?: string | null; referenceNumber?: string | null; batchNumber?: string | null;
  orderId?: string | null; isPartial?: boolean; originalAmount?: number | null; gratuityAmount?: number | null; tipAmount?: number | null;
  cardType?: string | null; cardLast4?: string | null; cardholderName?: string | null; avs?: string | null; cvv?: string | null;
  billingAddress?: string | null; billingCity?: string | null; billingState?: string | null; billingPostalCode?: string | null;
  billingCountry?: string | null; billingPhone?: string | null; billingEmail?: string | null; metadata?: Record<string, string> | null;
};
export type RegisterRow = { date: string; transactionId: string; type: string; amount: string; fee: string; status: string; settlement: string };

// /reports/transaction-register
export class TransactionRegisterPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already on a report page is a no-op (SPA state bleed), so leave
  // via Dashboard first. A modal left open by the previous test blocks the sidebar.

  async open(): Promise<Response> {
    const openModal = this.page.locator(L.modal);
    for (let i = 0; i < 3 && await openModal.count(); i++) {
      await this.page.keyboard.press('Escape');
      await this.waitForTime(500);
    }
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const response = this.waitForTransactions();
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    const r = await response;
    await this.waitForTime(500);
    return r;
  }

  // Hard load with query params, e.g. ?date=2026-10-12&search=abc.
  async openByUrl(query: string): Promise<Response> {
    const response = this.waitForTransactions();
    await this.page.goto(`${config.superadminPortalUrl}${L.pageUrl}${query}`, { waitUntil: 'domcontentloaded', timeout: this.timeout_large });
    return await response;
  }

  waitForTransactions(): Promise<Response> {
    return this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.transactionsApi) && r.request().method() === 'GET', { timeout: this.timeout_large });
  }

  // Answers every transactions GET with the given rows, or with an error status and message.
  async mockTransactions(rows: GatewayTransaction[] | { status: number; error: string }) {
    await this.page.route(L.transactionsApiGlob, route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const body = Array.isArray(rows)
        ? { success: true, statusCode: 200, data: rows, error: null }
        : { success: false, statusCode: rows.status, data: null, error: rows.error };
      return route.fulfill({ status: Array.isArray(rows) ? 200 : rows.status, contentType: 'application/json', body: JSON.stringify(body) });
    });
  }

  // Records every non-GET API call and answers it with a fake success. Cancel and Refund move
  // real money through the payment gateway, so every test that can reach them uses this.
  async interceptWrites(): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(L.writeGlob, async route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: null, error: null }) });
    });
    return writes;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts();
    // Each non-first item starts with a chevron icon glyph; keep only the label text.
    return items.map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  async verifyToastContains(text: string) {
    // last(): an earlier toast with the same text (e.g. from opening the page) may be fading out.
    await expect(this.page.locator(L.toast).filter({ hasText: text }).last()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── Date range ───────────────────────────────────────────────────────────

  quickRange(name: string): Locator {
    return this.page.locator(L.quickRangeGroup).getByRole('button', { name, exact: true });
  }

  async getDates(): Promise<{ start: string; end: string }> {
    return { start: await this.page.locator(L.startDate).inputValue(), end: await this.page.locator(L.endDate).inputValue() };
  }

  async clickQuickRange(name: string): Promise<Response> {
    const response = this.waitForTransactions();
    await this.quickRange(name).click();
    return await response;
  }

  // Changing a date reloads straight away; returns that request.
  async fillDate(which: 'start' | 'end', value: string): Promise<Response> {
    const response = this.waitForTransactions();
    await this.page.locator(which === 'start' ? L.startDate : L.endDate).fill(value);
    const r = await response;
    await this.waitForTime(300);
    return r;
  }

  // ── Summary cards ────────────────────────────────────────────────────────

  card(label: string): Locator {
    return this.page.locator('.card-body .col').filter({ has: this.page.locator('.text-muted.small', { hasText: new RegExp(`^${label}$`) }) }).locator('h4');
  }

  async getCards(): Promise<Record<string, string>> {
    const result: Record<string, string> = {};
    for (const label of L.cards) result[label] = (await this.card(label).innerText()).trim();
    return result;
  }

  // ── Table ────────────────────────────────────────────────────────────────

  tableRows(): Locator {
    return this.page.locator('table tbody tr');
  }

  row(transactionId: string): Locator {
    return this.tableRows().filter({ has: this.page.locator('td:nth-child(2)', { hasText: transactionId }) }).first();
  }

  async getRows(): Promise<RegisterRow[]> {
    const rows = await this.tableRows().evaluateAll(rs => rs.map(r => Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.replace(/\s+/g, ' ').trim())));
    return rows.map(c => ({ date: c[0], transactionId: c[1], type: c[2], amount: c[3], fee: c[4], status: c[5], settlement: c[6] }));
  }

  async getColumn(index: number): Promise<string[]> {
    return (await this.getRows()).map(r => Object.values(r)[index]);
  }

  async getHeaders(): Promise<string[]> {
    return (await this.page.locator('table thead th').allTextContents()).map(t => t.trim());
  }

  header(name: string): Locator {
    return this.page.locator('table thead th').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).first();
  }

  async sortBy(name: string) {
    await this.header(name).click();
    await this.waitForTime(400);
  }

  // Font Awesome swaps the <i> for an <svg> whose data-icon names the direction.
  async getSortIcon(name: string): Promise<string> {
    return await this.header(name).innerHTML();
  }

  resultsSummary(): Locator {
    return this.page.getByText(/Showing \d+ to \d+ of \d+ transactions/);
  }

  pageLink(label: string): Locator {
    return this.page.locator('ngb-pagination').getByRole('link', { name: label, exact: true });
  }

  pageItem(label: string): Locator {
    return this.page.locator('ngb-pagination li').filter({ has: this.page.getByRole('link', { name: label, exact: true }) });
  }

  activePage(): Locator {
    return this.page.locator('ngb-pagination li.page-item.active');
  }

  searchInput(): Locator {
    return this.page.getByPlaceholder(L.searchPlaceholder);
  }

  async search(text: string) {
    await this.searchInput().fill(text);
    await this.waitForTime(500);
  }

  // ── Filter panel ─────────────────────────────────────────────────────────

  filterFieldSelect(): Locator {
    return this.page.locator('select').filter({ hasText: L.filterFieldPlaceholder });
  }

  filterValueSelect(): Locator {
    return this.page.locator('select').filter({ hasText: L.filterValuePlaceholder });
  }

  filterButton(): Locator {
    // Once a filter is applied the button also shows a count badge ("Filter 1").
    return this.page.getByRole('button', { name: new RegExp(`^${L.filterButton}( \\d+)?$`) });
  }

  async openFilter() {
    await this.filterButton().click();
    await this.filterFieldSelect().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async getOptions(select: Locator): Promise<string[]> {
    return (await select.locator('option').allTextContents()).map(t => t.trim());
  }

  // Add closes the panel.
  async addFilter(field: string, value: string) {
    await this.openFilter();
    await this.filterFieldSelect().selectOption({ label: field });
    await this.filterValueSelect().selectOption({ label: value });
    await this.page.getByRole('button', { name: L.filterAddButton, exact: true }).click();
    await this.waitForTime(400);
  }

  filterChips(): Locator {
    return this.page.locator(L.filterChip);
  }

  // ── Row actions and detail modal ─────────────────────────────────────────

  rowActionsButton(transactionId: string): Locator {
    return this.row(transactionId).getByTitle(L.rowActionsButton);
  }

  async openRowActions(transactionId: string): Promise<string[]> {
    await this.rowActionsButton(transactionId).click();
    const items = this.page.locator('.dropdown-menu.show [ngbdropdownitem], .dropdown-menu.show .dropdown-item');
    await items.first().waitFor({ state: 'visible', timeout: this.timeout_large });
    return (await items.allInnerTexts()).map(t => t.trim());
  }

  async clickRowAction(transactionId: string, action: string) {
    await this.openRowActions(transactionId);
    await this.page.locator('.dropdown-menu.show').getByText(action, { exact: true }).click();
  }

  modal(): Locator {
    return this.page.locator(L.modal).last();
  }

  // The footer "Close" button (the header X is also labelled "Close").
  async closeDetail() {
    await this.modal().locator('.modal-footer').getByRole('button', { name: L.closeButton, exact: true }).click();
    await this.verifyModalsClosed();
  }

  async openDetail(transactionId: string) {
    await this.row(transactionId).locator('td').first().click();
    await expect(this.modal().locator('.modal-title')).toHaveText(L.detailTitle, { timeout: this.timeout_large });
  }

  // { "Transaction Type": "Card Payment", ... } from the detail modal's label / value pairs.
  async getDetailFields(): Promise<Record<string, string>> {
    return await this.modal().locator('.detail-field').evaluateAll(fields => {
      const result: Record<string, string> = {};
      for (const f of fields) {
        const label = (f.querySelector('.detail-label') as HTMLElement)?.innerText.trim();
        const value = Array.from(f.children).filter(c => !c.classList.contains('detail-label')).map(c => (c as HTMLElement).innerText).join(' ');
        if (label) result[label] = value.replace(/\s+/g, ' ').trim();
      }
      return result;
    });
  }

  async getDetailSections(): Promise<string[]> {
    return (await this.modal().locator('.detail-section-title').allInnerTexts()).map(t => t.trim());
  }

  async verifyModalsClosed() {
    await expect(this.page.locator(L.modal)).toHaveCount(0, { timeout: this.timeout_large });
  }
}
