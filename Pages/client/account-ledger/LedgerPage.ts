import { Page, Locator, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { LedgerLocators } from '../../../locators/client/account-ledger/LedgerLocators';
import config from '../../../config';

export interface LedgerRow {
  date: Date;
  description: string;
  paidBy: string;
  paidDate: string;
  charge: number;
  payment: number;
  balance: number;
}

export class LedgerPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  async navigateToLedger() {
    await this.page.getByRole('complementary').getByRole('link', { name: LedgerLocators.ledgerHeading }).click();
    await this.waitingForURL(`**${LedgerLocators.ledgerUrl}**`);
    await this.waitForHeading(LedgerLocators.ledgerHeading);
    await this.waitForTime(3000);
    await this.openFilters();
  }

  async openLedgerByUrl() {
    await this.navigateTo(`${config.customerPortalUrl}${LedgerLocators.ledgerUrl}`);
    await this.waitForHeading(LedgerLocators.ledgerHeading);
    await this.waitForTime(3000);
    await this.openFilters();
  }

  // Since 2026-12-01 search, dates (and Paid By) sit in a row that the "Filters" toggle button
  // shows and hides; it starts hidden on every visit. Opens it if needed.
  async openFilters() {
    if (await this.searchBox().isVisible()) return;
    await this.page.getByRole('button', { name: LedgerLocators.filtersButton }).click();
    await this.searchBox().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  // Filter state is component state; reset explicitly per test.
  async resetLedgerFilters() {
    await this.openFilters();
    await this.searchLedger('');
    for (const name of [LedgerLocators.clearEndDateButton, LedgerLocators.clearStartDateButton]) {
      const clear = this.page.getByRole('button', { name });
      if (await clear.isVisible()) {
        await clear.click();
        await this.waitForTime(2000);
      }
    }
    if ((await this.paidByFilter().innerText()).trim() !== '') {
      await this.selectPaidBy(LedgerLocators.paidByAll);
    }
    await this.setPageSize('10');
  }

  searchBox(): Locator {
    return this.page.locator(LedgerLocators.searchBox);
  }

  // Search is server-side ("Loading ledger..." flashes), so allow time to settle.
  async searchLedger(text: string) {
    await this.openFilters();
    await this.searchBox().fill(text);
    await this.waitForTime(4000);
  }

  startDate(): Locator {
    return this.page.getByRole('textbox', { name: LedgerLocators.startDateInput });
  }

  endDate(): Locator {
    return this.page.getByRole('textbox', { name: LedgerLocators.endDateInput });
  }

  // index 0 = Start Date, 1 = End Date. Escape/backdrop clicks don't reliably close
  // this picker, so callers always finish by clicking a day (or use dayButton() and
  // then pick an enabled day).
  async openCalendar(index: 0 | 1, month: Date) {
    await this.openFilters();
    await this.page.getByRole('button', { name: LedgerLocators.openCalendarButton }).nth(index).click();
    const target = `${month.toLocaleString('en-US', { month: 'short' }).toUpperCase()} ${month.getFullYear()}`;
    const period = this.page.locator('.mat-calendar-period-button');
    for (let i = 0; i < 24 && (await period.innerText()).trim() !== target; i++) {
      const shown = new Date(`1 ${(await period.innerText()).trim()}`);
      await this.page.getByRole('button', { name: shown > month ? 'Previous month' : 'Next month' }).click();
    }
  }

  // Day buttons are labelled like "October 6, 2026"
  dayButton(date: Date): Locator {
    const label = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    return this.page.getByRole('button', { name: label, exact: true });
  }

  async pickDate(index: 0 | 1, date: Date) {
    await this.openCalendar(index, date);
    await this.dayButton(date).click();
    await this.waitForTime(3000);
  }

  async clearDate(name: string) {
    await this.openFilters();
    await this.page.getByRole('button', { name }).click();
    await this.waitForTime(3000);
  }

  paidByFilter(): Locator {
    return this.page.getByRole('combobox', { name: LedgerLocators.paidByFilter });
  }

  async getPaidByOptions(): Promise<string[]> {
    await this.openFilters();
    await this.paidByFilter().click();
    const options = (await this.page.getByRole('option').allInnerTexts()).map(t => t.trim());
    // Close the panel by re-selecting the current value
    await this.page.getByRole('option').first().click();
    await this.waitForTime(2000);
    return options;
  }

  async selectPaidBy(name: string) {
    await this.openFilters();
    await this.paidByFilter().click();
    await this.page.getByRole('option', { name, exact: true }).click();
    await this.waitForTime(3000);
  }

  async setPageSize(size: '5' | '10' | '20') {
    const select = this.page.locator(LedgerLocators.pageSizeSelect);
    // The page-size control is not rendered when the list is empty
    if (await select.isVisible()) {
      await select.selectOption({ label: size });
      await this.waitForTime(2000);
    }
  }

  ledgerRows(): Locator {
    return this.page.locator(LedgerLocators.ledgerRow);
  }

  // "1,000.00" / "-133.00" / "" (no payment) -> number
  parseAmount(text: string): number {
    const cleaned = text.replace(/[$,\s]/g, '');
    return cleaned === '' ? 0 : Number(cleaned);
  }

  async readRows(): Promise<LedgerRow[]> {
    const rows: LedgerRow[] = [];
    for (const row of await this.ledgerRows().all()) {
      const cells = (await row.locator('td').allInnerTexts()).map(t => t.trim());
      rows.push({
        date: new Date(cells[0]),
        description: cells[1],
        paidBy: cells[2],
        paidDate: cells[3],
        charge: this.parseAmount(cells[4]),
        payment: this.parseAmount(cells[5]),
        balance: this.parseAmount(cells[6]),
      });
    }
    return rows;
  }

  // Reads every page at 20 per page, then returns to page 1.
  async readAllRows(): Promise<LedgerRow[]> {
    await this.setPageSize('20');
    const rows = await this.readRows();
    const next = this.paginationButton(LedgerLocators.nextPageButton);
    while (await next.isVisible() && await next.isEnabled()) {
      await next.click();
      await this.waitForTime(2000);
      rows.push(...await this.readRows());
    }
    if (await this.paginationButton('First page').isVisible()) {
      await this.paginationButton('First page').click();
      await this.waitForTime(2000);
    }
    return rows;
  }

  private async readSummaryAmount(label: string): Promise<number> {
    await expect(this.page.getByText(label, { exact: true })).toBeVisible({ timeout: 15000 });
    const text = await this.page.locator('body').innerText();
    return this.parseAmount(text.match(new RegExp(`${label}\\s*\\n\\s*([-\\d,.]+)`))?.[1] ?? 'NaN');
  }

  async getStartingBalance(): Promise<number> {
    return this.readSummaryAmount(LedgerLocators.startingBalanceLabel);
  }

  async getClosingBalance(): Promise<number> {
    return this.readSummaryAmount(LedgerLocators.closingBalanceLabel);
  }

  async getShowingTotal(): Promise<number> {
    const text = await this.page.getByText(LedgerLocators.showingText).first().innerText({ timeout: 15000 });
    return Number(text.match(/of\s+(\d+)\s+transactions/)?.[1]);
  }

  async verifyColumns(columns: string[]) {
    for (const column of columns) {
      await expect(this.page.getByRole('columnheader', { name: column, exact: true })).toBeVisible();
    }
  }

  paginationButton(name: string): Locator {
    return this.page.getByRole('navigation', { name: LedgerLocators.paginationNav })
      .getByRole('button', { name, exact: true });
  }
}
