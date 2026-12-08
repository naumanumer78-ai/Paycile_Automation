import { Page, Locator, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { ContractsLocators } from '../../../locators/client/my-contracts/ContractsLocators';
import config from '../../../config';

export interface ContractRow {
  name: string;
  account: string;
  code: string;
  lines: number;
  total: number;
  status: string;
  from: Date;
  to: Date | null;   // null = "No end Date"
}

export class ContractsPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  async navigateToMyContracts() {
    await this.page.getByRole('complementary').getByRole('link', { name: ContractsLocators.contractsHeading }).click();
    await this.waitingForURL(`**${ContractsLocators.contractsUrl}**`);
    await this.waitForHeading(ContractsLocators.contractsHeading);
    await this.waitForTime(2000);
    await this.openFilters();
  }

  async openMyContractsByUrl(query = '') {
    await this.navigateTo(`${config.customerPortalUrl}${ContractsLocators.contractsUrl}${query}`);
    await this.waitForHeading(ContractsLocators.contractsHeading);
    await this.waitForTime(3000);
    await this.openFilters();
  }

  // Since 2026-12-01 search, dates (and Paid By) sit in a row that the "Filters" toggle button
  // shows and hides; it starts hidden on every visit. Opens it if needed.
  async openFilters() {
    if (await this.searchBox().isVisible()) return;
    await this.page.getByRole('button', { name: ContractsLocators.filtersButton }).click();
    await this.searchBox().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  tab(name: RegExp): Locator {
    return this.page.getByRole('tab', { name });
  }

  async getTabCount(tab: Locator): Promise<number> {
    return Number((await tab.innerText()).match(/(\d+)\s*$/)?.[1]);
  }

  async getAllTabCounts(): Promise<number[]> {
    const counts: number[] = [];
    for (const name of [ContractsLocators.allTab, ContractsLocators.activeTab, ContractsLocators.suspendedTab, ContractsLocators.terminatedTab]) {
      counts.push(await this.getTabCount(this.tab(name)));
    }
    return counts;
  }

  async openTab(name: RegExp) {
    await this.tab(name).click();
    await expect(this.tab(name)).toHaveClass(/active/);
    await this.waitForTime(1500);
  }

  // Tab/search/date/page-size state is component state; reset explicitly per test.
  async resetContractFilters() {
    await this.openTab(ContractsLocators.allTab);
    await this.searchContracts('');
    await this.setStartDate('');
    await this.setEndDate('');
    await this.setPageSize('10');
  }

  searchBox(): Locator {
    return this.page.locator(ContractsLocators.searchBox);
  }

  // Search is server-side ("Loading contracts..." flashes), so allow time to settle.
  async searchContracts(text: string) {
    await this.openFilters();
    await this.searchBox().fill(text);
    await this.waitForTime(2500);
  }

  startDate(): Locator {
    return this.page.getByRole('textbox', { name: ContractsLocators.startDateInput });
  }

  endDate(): Locator {
    return this.page.getByRole('textbox', { name: ContractsLocators.endDateInput });
  }

  // Callers pass MM/DD/YYYY ('' clears).
  // Since 2026-11-17 the date inputs are read-only Material datepickers: fill() waits forever
  // for an editable element, so a date is picked from the calendar (same pattern as LedgerPage).
  // Clearing an empty field is a no-op; a set one is cleared with its clear button.
  async setStartDate(date: string) {
    if (date === '') return this.clearDateInput(this.startDate(), /clear start date/i);
    await this.pickDate(this.startDate(), new Date(date));
  }

  async setEndDate(date: string) {
    if (date === '') return this.clearDateInput(this.endDate(), /clear end date/i);
    await this.pickDate(this.endDate(), new Date(date));
  }

  // Opens the input's own calendar, pages to the month, and clicks the day
  // (day buttons are labelled like "October 6, 2026"). Clicking a day also closes the picker.
  async openStartCalendar() {
    await this.openCalendar(this.startDate());
  }

  private async openCalendar(input: Locator) {
    await this.openFilters();
    await this.page.locator('mat-form-field', { has: input })
      .getByRole('button', { name: /open calendar/i }).click();
    await this.page.locator('.mat-calendar-period-button').waitFor();
  }

  private async pickDate(input: Locator, date: Date) {
    await this.openCalendar(input);
    const target = `${date.toLocaleString('en-US', { month: 'short' }).toUpperCase()} ${date.getFullYear()}`;
    const period = this.page.locator('.mat-calendar-period-button');
    // Short timeouts: a disabled (out-of-range) month/day button would otherwise eat the whole test timeout.
    for (let i = 0; i < 36 && (await period.innerText()).trim() !== target; i++) {
      const shown = new Date(`1 ${(await period.innerText()).trim()}`);
      await this.page.getByRole('button', { name: shown > date ? 'Previous month' : 'Next month' }).click({ timeout: 10000 });
    }
    const label = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    await this.page.getByRole('button', { name: label, exact: true }).click({ timeout: 10000 });
    await this.waitForTime(2500);
  }

  private async clearDateInput(input: Locator, clearButton: RegExp) {
    await this.openFilters();
    if (!(await input.inputValue())) return;
    await this.page.getByRole('button', { name: clearButton }).click({ timeout: 10000 });
    await this.waitForTime(2500);
  }

  async setPageSize(size: '5' | '10' | '20') {
    const select = this.page.locator(ContractsLocators.pageSizeSelect);
    // The page-size control is not rendered when the list is empty
    if (await select.isVisible()) {
      await select.selectOption({ label: size });
      await this.waitForTime(1500);
    }
  }

  contractRows(): Locator {
    return this.page.locator(ContractsLocators.contractRow);
  }

  // " 10/5/2026 –  10/6/2026 " or "10/5/2026 – No end Date"
  private parseEffective(text: string): { from: Date; to: Date | null } {
    const [from, to] = text.split('–').map(t => t.trim());
    return { from: new Date(from), to: to === ContractsLocators.noEndDateText ? null : new Date(to) };
  }

  parseAmount(text: string): number {
    return Number(text.replace(/[$,\s]/g, ''));
  }

  async readRow(row: Locator): Promise<ContractRow> {
    const cells = (await row.locator('> td').allInnerTexts()).map(t => t.trim());
    return {
      name: cells[1],
      account: cells[2],
      code: cells[3],
      lines: Number(cells[6]),
      total: this.parseAmount(cells[7]),
      status: cells[8],
      ...this.parseEffective(cells[9]),
    };
  }

  async readRows(): Promise<ContractRow[]> {
    const rows: ContractRow[] = [];
    for (const row of await this.contractRows().all()) {
      rows.push(await this.readRow(row));
    }
    return rows;
  }

  async getShowingTotal(): Promise<number> {
    const text = await this.page.getByText(ContractsLocators.showingText).first().innerText({ timeout: 15000 });
    return Number(text.match(/(\d+)\s+contracts/)?.[1]);
  }

  async verifyColumns(columns: string[]) {
    for (const column of columns) {
      await expect(this.page.getByRole('columnheader', { name: column, exact: true }).first()).toBeVisible();
    }
  }

  expandButton(row: Locator): Locator {
    return row.locator(ContractsLocators.expandRowButton);
  }

  async expandRow(row: Locator): Promise<Locator> {
    await this.expandButton(row).click();
    const detail = row.locator(ContractsLocators.linesRow);
    await expect(detail.getByText(ContractsLocators.linesTitle)).toBeVisible();
    return detail;
  }

  linesRows(): Locator {
    return this.page.locator('tr.lines-row');
  }

  // Each line: [Service, Description, UOM, Qty, Unit Price, Total, Status]
  async readLines(detail: Locator): Promise<string[][]> {
    const lines: string[][] = [];
    for (const line of await detail.locator('table.lines-table tbody tr').all()) {
      lines.push((await line.locator('td').allInnerTexts()).map(t => t.trim()));
    }
    return lines;
  }

  paginationButton(name: string): Locator {
    return this.page.getByRole('navigation', { name: ContractsLocators.paginationNav })
      .getByRole('button', { name, exact: true });
  }
}
