import { Page, Locator, Request, Response, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { PlatformFeeReportLocators as L } from '../../../locators/superadmin/platform-fee-report/PlatformFeeReportLocators';

export type PartnerFee = {
  gatewayTransactionPartnerFeeId: number; organizationId: number; paymentId: number; gatewayTransactionId: number; partnerFeeId: number;
  customerEmail: string; transactionId: string; appliedFeeLabel: string; appliedFeeType: string; appliedFeeAmount: number;
  appliedPaymentMethodType: string; calculatedFeeAmount: number; reportedFeeAmount: number; transactionStatus: string; createdUtc: string;
};
export type ReportRow = { email: string; transactionId: string; feeLabel: string; paymentMethod: string; feeType: string; feeAmount: string; status: string; date: string };

// /reports/platform-fee-report
export class PlatformFeeReportPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already on a report page is a no-op (SPA state bleed), so leave
  // via Dashboard first. Returns the report rows the page loaded for its default range (today).

  async open(): Promise<PartnerFee[]> {
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const response = this.waitForReport();
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    const data = await this.reportData(await response);
    await this.waitForTime(500);
    return data;
  }

  waitForReport(): Promise<Response> {
    return this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.reportApi) && r.request().method() === 'GET', { timeout: this.timeout_large });
  }

  async reportData(response: Response): Promise<PartnerFee[]> {
    return (await response.json()).data as PartnerFee[];
  }

  // Answers every report GET with the given rows. Call before open().
  async mockReport(rows: PartnerFee[]) {
    await this.page.route(L.reportApiGlob, route => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ success: true, statusCode: 200, data: rows, error: null }),
    }));
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts();
    // Each non-first item starts with a chevron icon glyph; keep only the label text.
    return items.map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  // ── Date range ───────────────────────────────────────────────────────────

  quickRange(name: string): Locator {
    return this.page.locator(L.quickRangeGroup).getByRole('button', { name, exact: true });
  }

  // Removed from the page by 2026-12-04; kept so PSFR002 can check it stays gone.
  goButton(): Locator {
    return this.page.getByRole('button', { name: L.goButton, exact: true });
  }

  async getDates(): Promise<{ start: string; end: string }> {
    return { start: await this.page.locator(L.startDate).inputValue(), end: await this.page.locator(L.endDate).inputValue() };
  }

  async setDates(start: string, end: string) {
    await this.page.locator(L.startDate).fill(start);
    await this.page.locator(L.endDate).fill(end);
    await this.page.locator(L.endDate).blur();
  }

  // Clicks the quick range and returns the report request it made.
  async clickQuickRange(name: string): Promise<Response> {
    const response = this.waitForReport();
    await this.quickRange(name).click();
    return await response;
  }

  // Sets the dates (each change reloads the report by itself) and returns the response for the full range.
  // A change made while the report is loading is ignored (PSFR024 bug), and the page stays busy a little
  // after each response, so each date is re-entered until its reload happens.
  async loadRange(start: string, end: string): Promise<Response> {
    await this.enterDate(L.startDate, start, url => new URL(url).searchParams.get('FromUtc') === `${start}T00:00:00.000Z`);
    await this.waitForTime(500);
    const r = await this.enterDate(L.endDate, end, url => this.isRange(url, start, end));
    await this.waitForTime(500);
    return r;
  }

  // Fills a date field until the page makes a report request matching `wanted`. The field is cleared
  // first (no request: the date is required) so a retry is a real change even when an ignored attempt
  // already left the same value in the field.
  private async enterDate(selector: string, value: string, wanted: (url: string) => boolean): Promise<Response> {
    let r!: Response;
    await expect(async () => {
      const response = this.page.waitForResponse(x => new URL(x.url()).pathname.endsWith(L.reportApi) && wanted(x.url()), { timeout: 8000 });
      await this.page.locator(selector).fill('');
      await this.page.locator(selector).fill(value);
      r = await response;
    }).toPass({ timeout: this.timeout_large });
    return r;
  }

  // ToUtc is the local end of day in UTC today (PSFR007 bug); the UTC end of day is accepted too.
  isRange(url: string, start: string, end: string): boolean {
    const params = new URL(url).searchParams;
    const ends = [new Date(`${end}T23:59:59.999`).toISOString(), `${end}T23:59:59.999Z`];
    return params.get('FromUtc') === `${start}T00:00:00.000Z` && ends.includes(params.get('ToUtc') ?? '');
  }

  // Runs the action and returns the report requests made during it and the 2 seconds after.
  async reportRequestsDuring(action: () => Promise<void>): Promise<string[]> {
    const urls: string[] = [];
    const onRequest = (r: Request) => { if (new URL(r.url()).pathname.endsWith(L.reportApi)) urls.push(r.url()); };
    this.page.on('request', onRequest);
    await action();
    await this.waitForTime(2000);
    this.page.off('request', onRequest);
    return urls;
  }

  async getDateErrors(): Promise<string[]> {
    return (await this.page.locator(L.dateError).allInnerTexts()).map(t => t.trim()).filter(Boolean);
  }

  autoRefreshSelect(): Locator {
    return this.page.getByLabel(L.autoRefreshSelect);
  }

  // ── Summary cards ────────────────────────────────────────────────────────
  // Card values are label / value pairs on separate lines, so read them from the page text
  // between the card titles.

  private async cardLines(title: string, until: string): Promise<string[]> {
    const text = await this.page.locator('.page-wrapper').innerText();
    const start = text.indexOf(title);
    const end = text.indexOf(until, start + title.length);
    return text.slice(start + title.length, end).split('\n').map(t => t.trim()).filter(Boolean);
  }

  async getTotalCard(): Promise<Record<string, string>> {
    return pairs(await this.cardLines(L.totalCardTitle, L.totalCardNote));
  }

  async getAverageCard(): Promise<Record<string, string>> {
    return pairs(await this.cardLines(L.averageCardTitle, L.averageCardNote));
  }

  // ── Table ────────────────────────────────────────────────────────────────

  tableRows(): Locator {
    return this.page.locator('table tbody tr');
  }

  async getRows(): Promise<ReportRow[]> {
    const rows = await this.tableRows().evaluateAll(rs => rs.map(r => Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.trim())));
    return rows.filter(c => c.length >= 8).map(c => ({ email: c[0], transactionId: c[1], feeLabel: c[2], paymentMethod: c[3], feeType: c[4], feeAmount: c[5], status: c[6], date: c[7] }));
  }

  async getColumn(index: number): Promise<string[]> {
    return await this.tableRows().evaluateAll((rs, i) => rs.map(r => (r.querySelectorAll('td')[i] as HTMLElement)?.innerText.trim()), index);
  }

  async getHeaders(): Promise<string[]> {
    return (await this.page.locator('table thead th').allTextContents()).map(t => t.trim());
  }

  header(name: string): Locator {
    return this.page.locator('table thead th').filter({ hasText: name }).first();
  }

  async sortBy(name: string) {
    await this.header(name).click();
    await this.waitForTime(500);
  }

  async getSortIcon(name: string): Promise<string> {
    // Since 2026-11-18 the <svg> sits inside an empty <i> wrapper, so read the svg itself.
    const svg = this.header(name).locator('svg').first();
    return `${(await svg.getAttribute('class')) ?? ''} ${(await svg.getAttribute('data-icon')) ?? ''}`.trim();
  }

  resultsSummary(): Locator {
    return this.page.getByText(L.resultsSummary);
  }

  pageLink(label: string): Locator {
    return this.page.locator('ul.pagination').getByRole('link', { name: label, exact: true });
  }

  // The <li> around a pagination link; it carries the "disabled" / "active" class.
  pageItem(label: string): Locator {
    return this.page.locator('ul.pagination li').filter({ has: this.page.getByRole('link', { name: label, exact: true }) });
  }

  activePage(): Locator {
    return this.page.locator('ul.pagination li.page-item.active');
  }

  async search(text: string) {
    await this.page.getByLabel(L.searchInput).fill(text);
    await this.waitForTime(1000);
  }

  // ── Filter panel ─────────────────────────────────────────────────────────

  filterFieldSelect(): Locator {
    return this.page.locator('select').filter({ hasText: L.filterFieldPlaceholder });
  }

  filterValueSelect(): Locator {
    return this.page.locator('select').filter({ hasText: L.filterValuePlaceholder });
  }

  async openFilter() {
    // Once a filter is applied the button also shows a count badge ("Filter 1").
    await this.page.getByRole('button', { name: new RegExp(`^${L.filterButton}( \\d+)?$`) }).click();
    await this.filterFieldSelect().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async getOptions(select: Locator): Promise<string[]> {
    return (await select.locator('option').allTextContents()).map(t => t.trim());
  }

  async addFilter(field: string, value: string) {
    await this.filterFieldSelect().selectOption({ label: field });
    await this.filterValueSelect().selectOption({ label: value });
    await this.page.getByRole('button', { name: L.filterAddButton, exact: true }).click();
    await this.waitForTime(800);
  }

  filterChips(): Locator {
    return this.page.locator(L.filterChip);
  }

  // ── Show/Hide Columns ────────────────────────────────────────────────────

  async openColumns() {
    await this.page.getByRole('button', { name: L.showHideColumnsButton }).click();
    await this.page.locator(L.columnCheckbox).first().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  columnCheckbox(name: string): Locator {
    return this.page.getByRole('checkbox', { name, exact: true });
  }
}

// ["Credit Card", "$1.00", "Total $2.00", "Pending", "3"] -> { "Credit Card": "$1.00", "Total": "$2.00", "Pending": "3" }
function pairs(lines: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < lines.length; i++) {
    const inline = lines[i].match(/^(Total) (\$[\d,.]+)$/);
    if (inline) { result[inline[1]] = inline[2]; continue; }
    if (i + 1 < lines.length) { result[lines[i]] = lines[i + 1]; i++; }
  }
  return result;
}
