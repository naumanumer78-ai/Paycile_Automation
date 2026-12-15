import { Page, Locator, Response, Request, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { AutopayReportLocators as L } from '../../../locators/superadmin/autopay-report/AutopayReportLocators';

export type AutopayOutcome = 'Succeeded' | 'Failed' | 'Skipped' | 'Disabled';
export type AutopayAttempt = {
  autopayAttemptId: number | null; customerPaymentScheduleId: number; createdUtc: string;
  customerDisplayName: string | null; accountName: string | null; invoiceNumber: string | null;
  amount: number; outcome: AutopayOutcome; attemptNumber: number;
  failureCode: string | null; failureMessage: string | null; isRetryable: boolean | null; paymentId: number | null;
};
export type AutopayAttemptDetail = AutopayAttempt & {
  invoice?: { invoiceNumber: string | null; status: string; invoiceDateUtc: string | null; dueDateUtc: string | null;
    subtotal: number; adjustedAmount: number; amountPaid: number; balanceDue: number; memo?: string | null } | null;
  paymentInstrument?: { isAch: boolean; cardType?: string | null; cardLast4?: string | null; cardholderName?: string | null;
    billingAddress?: string | null; billingAddress2?: string | null; billingCity?: string | null; billingState?: string | null;
    billingPostalCode?: string | null; billingCountry?: string | null; billingEmail?: string | null } | null;
  charges?: { description: string; totalAmount: number; amountPaid: number }[] | null;
};
export type AutopaySummary = {
  enabledSchedulesCount: number; succeededCount: number; failedCount: number; skippedCount: number; disabledCount: number; totalAmountSucceeded: number;
};
// What a mocked endpoint answers: data, or an error status with an optional `error` message.
export type MockReply = { data: unknown } | { status: number; error?: string };
export type ReportRow = { date: string; customer: string; account: string; invoice: string; amount: string; outcome: string; attempt: string; failureCode: string; message: string };

// /reports/autopay
export class AutopayReportPage extends CommonSteps {
  // URLs of every report (list) request since the page object was created.
  readonly requests: URL[] = [];

  constructor(page: Page) {
    super(page);
    page.on('request', r => { if (this.isList(r)) this.requests.push(new URL(r.url())); });
  }

  private isList(r: Request): boolean {
    return r.method() === 'GET' && new URL(r.url()).pathname.endsWith(L.reportApi);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already on a report page is a no-op (SPA state bleed), so leave via
  // Dashboard first. Returns the first report response.

  async open(): Promise<Response> {
    for (let i = 0; i < 3 && await this.page.locator(L.modal).count(); i++) {
      await this.page.keyboard.press('Escape');
      await this.waitForTime(500);
    }
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const response = this.waitForReport();
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    const r = await response;
    await this.waitForLoaded();
    return r;
  }

  waitForReport(): Promise<Response> {
    return this.page.waitForResponse(r => this.isList(r.request()), { timeout: this.timeout_large });
  }

  waitForDetail(id: number): Promise<Response> {
    return this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(`${L.reportApi}/${id}`), { timeout: this.timeout_large });
  }

  // Cards show "-" while a request is in flight.
  async waitForLoaded() {
    await expect(this.cardValue('Succeeded')).not.toHaveText('-', { timeout: this.timeout_large });
    await this.waitForTime(300);
  }

  // Answers the list GET with list(params) and the detail GET with detail(id). Call before open().
  async mockApi(list: (params: URLSearchParams) => MockReply, detail?: (id: number) => MockReply) {
    await this.page.route(url => url.pathname.includes(L.reportApi), route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const url = new URL(route.request().url());
      const id = url.pathname.match(/autopay-attempts\/(\d+)$/)?.[1];
      const reply = id ? (detail ? detail(Number(id)) : { status: 404, error: 'Not found' }) : list(url.searchParams);
      if ('data' in reply) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: reply.data, error: null }) });
      }
      const body = reply.error === undefined ? {} : { success: false, statusCode: reply.status, data: null, error: reply.error };
      return route.fulfill({ status: reply.status, contentType: 'application/json', body: JSON.stringify(body) });
    });
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts();
    return items.map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  async verifyToastContains(text: string) {
    // last(): an earlier toast with the same text may still be fading out.
    await expect(this.page.locator(L.toast).filter({ hasText: text }).last()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── Date range and outcome ───────────────────────────────────────────────

  quickRange(name: string): Locator {
    return this.page.locator(L.quickRangeGroup).getByRole('button', { name, exact: true });
  }

  async clickQuickRange(name: string): Promise<Response> {
    const response = this.waitForReport();
    await this.quickRange(name).click();
    const r = await response;
    await this.waitForLoaded();
    return r;
  }

  async getDates(): Promise<{ start: string; end: string }> {
    return { start: await this.page.locator(L.startDate).inputValue(), end: await this.page.locator(L.endDate).inputValue() };
  }

  // Each date change reloads at once (there is no GO button).
  async setDate(which: 'start' | 'end', value: string) {
    const input = this.page.locator(which === 'start' ? L.startDate : L.endDate);
    await input.fill(value);
    await input.blur();
  }

  async setDateAndWait(which: 'start' | 'end', value: string): Promise<Response> {
    const response = this.waitForReport();
    await this.setDate(which, value);
    const r = await response;
    await this.waitForLoaded();
    return r;
  }

  async getDateErrors(): Promise<string[]> {
    return (await this.page.locator(L.dateError).allInnerTexts()).map(t => t.trim()).filter(Boolean);
  }

  // The dropdown's toggle button; its text is the chosen outcome.
  outcomeSelect(): Locator {
    return this.page.locator(L.outcomeSelect);
  }

  outcomeMenuItems(): Locator {
    return this.page.locator(L.outcomeMenuItem);
  }

  async getOutcomeOptions(): Promise<string[]> {
    return (await this.outcomeMenuItems().allTextContents()).map(t => t.trim());
  }

  async selectOutcome(label: string): Promise<Response> {
    const response = this.waitForReport();
    await this.outcomeSelect().click();
    await this.outcomeMenuItems().filter({ hasText: new RegExp(`^\\s*${label}\\s*$`) }).click();
    const r = await response;
    await this.waitForLoaded();
    return r;
  }

  // ── Cards ────────────────────────────────────────────────────────────────

  cardValue(label: string): Locator {
    return this.page.locator(`${L.root} .col`).filter({ has: this.page.locator('.small', { hasText: new RegExp(`^${label}$`) }) }).locator('h4');
  }

  async getCards(): Promise<Record<string, string>> {
    const cards: Record<string, string> = {};
    for (const [label] of L.cards) cards[label] = (await this.cardValue(label).innerText()).trim();
    return cards;
  }

  // ── Search ───────────────────────────────────────────────────────────────

  searchInput(): Locator {
    return this.page.getByPlaceholder(L.searchPlaceholder);
  }

  clearSearchButton(): Locator {
    return this.page.getByTitle(L.clearSearchTitle);
  }

  // Search is debounced 300 ms and sent to the API.
  async search(text: string): Promise<Response> {
    const response = this.waitForReport();
    await this.searchInput().fill(text);
    const r = await response;
    await this.waitForLoaded();
    return r;
  }

  // ── Table ────────────────────────────────────────────────────────────────

  tableRows(): Locator {
    return this.page.locator(`${L.root} table tbody tr`);
  }

  async getHeaders(): Promise<string[]> {
    return (await this.page.locator(`${L.root} table thead th`).allTextContents()).map(t => t.trim());
  }

  async getRows(): Promise<ReportRow[]> {
    const rows = await this.tableRows().evaluateAll(rs => rs.map(r => Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.trim())));
    return rows.map(c => ({ date: c[0].replace(/\s+/g, ' '), customer: c[1], account: c[2], invoice: c[3], amount: c[4], outcome: c[5], attempt: c[6], failureCode: c[7], message: c[8] }));
  }

  row(invoiceOrCustomer: string): Locator {
    return this.tableRows().filter({ hasText: invoiceOrCustomer });
  }

  resultsSummary(): Locator {
    // The text is padded with spaces, so match it as a substring.
    return this.page.locator(`${L.root} small`, { hasText: /Showing \d+ to \d+ of \d+ Records/ });
  }

  pagination(): Locator {
    return this.page.locator(`${L.root} ngb-pagination`);
  }

  pageLink(label: string): Locator {
    return this.pagination().getByRole('link', { name: label, exact: true });
  }

  pageItem(label: string): Locator {
    return this.pagination().locator('li').filter({ has: this.page.getByRole('link', { name: label, exact: true }) });
  }

  activePage(): Locator {
    return this.pagination().locator('li.page-item.active');
  }

  async goToPage(label: string): Promise<Response> {
    const response = this.waitForReport();
    await this.pageLink(label).click();
    const r = await response;
    await this.waitForLoaded();
    return r;
  }

  // ── Detail modal ─────────────────────────────────────────────────────────

  modal(): Locator {
    return this.page.locator(L.modal);
  }

  async openDetail(rowText: string, id: number): Promise<Response> {
    const response = this.waitForDetail(id);
    await this.row(rowText).first().click();
    const r = await response;
    await expect(this.modal().locator(L.detailSection).first()).toBeVisible({ timeout: this.timeout_large });
    return r;
  }

  async getDetailSectionTitles(): Promise<string[]> {
    return (await this.modal().locator(L.detailSectionTitle).allInnerTexts()).map(t => t.trim());
  }

  // { label: value } of one detail section (charges excluded).
  async getDetailSection(title: string): Promise<Record<string, string>> {
    const section = this.modal().locator(L.detailSection).filter({ has: this.page.locator(L.detailSectionTitle, { hasText: new RegExp(`^${title}$`) }) });
    return await section.locator(L.detailField).evaluateAll((fields, labelSel) => {
      const out: Record<string, string> = {};
      for (const f of fields as HTMLElement[]) {
        const label = (f.querySelector(labelSel) as HTMLElement).innerText.trim();
        out[label] = f.innerText.trim().slice(label.length).trim().replace(/\s+/g, ' ');
      }
      return out;
    }, L.detailLabel);
  }

  async getCharges(): Promise<string[][]> {
    const section = this.modal().locator(L.detailSection).filter({ has: this.page.locator(L.detailSectionTitle, { hasText: /^Charges$/ }) });
    return await section.locator('tbody tr').evaluateAll(rs => rs.map(r => Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.trim())));
  }

  async closeDetail() {
    await this.modal().getByRole('button', { name: 'Close', exact: true }).last().click();
    await expect(this.modal()).toHaveCount(0, { timeout: this.timeout_large });
  }
}
