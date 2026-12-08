import { Page, FrameLocator, Locator, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { InvoiceLocators } from '../../../locators/client/my-invoices/InvoiceLocators';
import { PaymentMethodsLocators } from '../../../locators/client/payment-methods/PaymentMethodsLocators';
import config from '../../../config';

export class InvoicePage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Redesigned My Invoices list (/accounts/invoices) ────────────────────

  async navigateToMyInvoices() {
    await this.page.getByRole('complementary').getByRole('link', { name: InvoiceLocators.invoicesHeading }).click();
    await this.waitingForURL(`**${InvoiceLocators.myInvoicesUrl}**`);
    await this.waitForHeading(InvoiceLocators.invoicesHeading);
    await this.waitForTime(2000);
  }

  unpaidTab(): Locator {
    return this.page.getByRole('tab', { name: InvoiceLocators.unpaidTab });
  }

  paidTab(): Locator {
    return this.page.getByRole('tab', { name: InvoiceLocators.paidTab });
  }

  async getTabCount(tab: Locator): Promise<number> {
    return Number((await tab.innerText()).match(/(\d+)\s*$/)?.[1]);
  }

  async openUnpaidTab() {
    await this.unpaidTab().click();
    await expect(this.unpaidTab()).toHaveClass(/active/);
    await this.waitForTime(1500);
  }

  async openPaidTab() {
    await this.paidTab().click();
    await expect(this.paidTab()).toHaveClass(/active/);
    await this.waitForTime(1500);
  }

  // Tab/search/date/page-size state is component state, so it normally resets on
  // navigation - but each test resets explicitly rather than relying on that.
  async resetInvoiceFilters() {
    await this.openUnpaidTab();
    await this.searchInvoices('');
    await this.setStartDate('');
    await this.setEndDate('');
    await this.setPageSize('10');
  }

  invoiceSearchBox(): Locator {
    return this.page.getByRole('textbox', { name: InvoiceLocators.searchBox });
  }

  async searchInvoices(text: string) {
    await this.invoiceSearchBox().fill(text);
    await this.waitForTime(2000);
  }

  async getSearchPlaceholder(): Promise<string | null> {
    return this.invoiceSearchBox().getAttribute('placeholder');
  }

  // invoiceType=current -> Unpaid tab, invoiceType=past -> Paid tab
  async openMyInvoicesByUrl(invoiceType: string) {
    await this.navigateTo(`${config.customerPortalUrl}${InvoiceLocators.myInvoicesUrl}?invoiceType=${invoiceType}`);
    await this.waitForHeading(InvoiceLocators.invoicesHeading);
    await this.waitForTime(2000);
  }

  // Opens the Start Date picker, steps back/forward to the target month and clicks the
  // day. Day buttons are labelled like "October 12, 2026"; the period button "OCT 2026".
  async pickStartDateFromCalendar(date: Date) {
    await this.page.getByRole('button', { name: 'Open calendar' }).first().click();
    const target = `${date.toLocaleString('en-US', { month: 'short' }).toUpperCase()} ${date.getFullYear()}`;
    const period = this.page.locator('.mat-calendar-period-button');
    for (let i = 0; i < 24 && (await period.innerText()).trim() !== target; i++) {
      const shown = new Date(`1 ${(await period.innerText()).trim()}`);
      await this.page.getByRole('button', { name: shown > date ? 'Previous month' : 'Next month' }).click();
    }
    const label = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    await this.page.getByRole('button', { name: label, exact: true }).click();
    await this.waitForTime(2000);
  }

  async getStartDateValue(): Promise<string> {
    return this.page.getByRole('textbox', { name: InvoiceLocators.startDateInput }).inputValue();
  }

  // 1-based column of the invoice rows, e.g. 3 = Invoice Date, 5 = Subtotal, 6 = Balance/Paid
  async getColumnTexts(column: number): Promise<string[]> {
    return (await this.invoiceRows().locator(`td:nth-child(${column})`).allInnerTexts()).map(t => t.trim());
  }

  parseAmount(text: string): number {
    return Number(text.replace(/[$,\s]/g, ''));
  }

  invoiceChargesRows(): Locator {
    return this.page.locator('tbody > tr').filter({ hasText: InvoiceLocators.invoiceChargesTitle });
  }

  startDateInput(): Locator {
    return this.page.getByRole('textbox', { name: InvoiceLocators.startDateInput });
  }

  endDateInput(): Locator {
    return this.page.getByRole('textbox', { name: InvoiceLocators.endDateInput });
  }

  // Callers pass MM/DD/YYYY ('' clears).
  // Since 2026-11-17 the date inputs are read-only Material datepickers: fill() waits forever
  // for an editable element, so a date is picked from the calendar. Clearing an empty field
  // is a no-op (the usual case - the page is freshly opened); a set one uses its clear button.
  async setStartDate(date: string) {
    if (date === '') return this.clearDateInput(this.startDateInput(), /clear start date/i);
    await this.pickDate(this.startDateInput(), new Date(date));
  }

  async setEndDate(date: string) {
    if (date === '') return this.clearDateInput(this.endDateInput(), /clear end date/i);
    await this.pickDate(this.endDateInput(), new Date(date));
  }

  async openCalendar(input: Locator) {
    await this.page.locator('mat-form-field', { has: input })
      .getByRole('button', { name: /open calendar/i }).click();
    await this.page.locator('.mat-calendar-period-button').waitFor();
  }

  // Pages the open calendar to the month and clicks the day (which also closes the picker).
  private async pickDate(input: Locator, date: Date) {
    await this.openCalendar(input);
    const target = `${date.toLocaleString('en-US', { month: 'short' }).toUpperCase()} ${date.getFullYear()}`;
    const period = this.page.locator('.mat-calendar-period-button');
    for (let i = 0; i < 36 && (await period.innerText()).trim() !== target; i++) {
      const shown = new Date(`1 ${(await period.innerText()).trim()}`);
      await this.page.getByRole('button', { name: shown > date ? 'Previous month' : 'Next month' }).click({ timeout: 10000 });
    }
    const label = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    await this.page.getByRole('button', { name: label, exact: true }).click({ timeout: 10000 });
    await this.waitForTime(2000);
  }

  private async clearDateInput(input: Locator, clearButton: RegExp) {
    if (!(await input.inputValue())) return;
    await this.page.getByRole('button', { name: clearButton }).click({ timeout: 10000 });
    await this.waitForTime(2000);
  }

  // The list shows "Loading invoices..." (no rows, no page-size control) while it fetches.
  // Reading rows or the page size during that window silently sees an empty list.
  async waitForInvoicesLoaded() {
    await this.page.getByText(InvoiceLocators.loadingText).waitFor({ state: 'hidden', timeout: this.timeout_large });
  }

  async setPageSize(size: '5' | '10' | '20') {
    await this.waitForInvoicesLoaded();
    const select = this.page.locator(InvoiceLocators.pageSizeSelect);
    // The page-size control is not rendered when the list is empty
    if (await select.isVisible()) {
      await select.selectOption({ label: size });
      await this.waitForTime(1500);
    }
  }

  // Invoice rows only - expanded "Invoice Charges" detail rows have no PDF button.
  invoiceRows(): Locator {
    return this.page.locator('tbody > tr')
      .filter({ has: this.page.getByRole('button', { name: InvoiceLocators.pdfButton }) });
  }

  // "# 000020\nSmoke testing" -> "000020"
  async getInvoiceNumber(row: Locator): Promise<string> {
    const text = await row.locator('td').nth(1).innerText();
    return text.match(/#\s*(\d+)/)?.[1] ?? '';
  }

  async getInvoiceNumbers(): Promise<string[]> {
    const numbers: string[] = [];
    for (const row of await this.invoiceRows().all()) {
      numbers.push(await this.getInvoiceNumber(row));
    }
    return numbers;
  }

  async getInvoiceDates(): Promise<Date[]> {
    const texts = await this.invoiceRows().locator('td:nth-child(3)').allInnerTexts();
    return texts.map(t => new Date(t.trim()));
  }

  async getShowingTotal(): Promise<number> {
    const text = await this.page.getByText(InvoiceLocators.showingText).first().innerText({ timeout: 15000 });
    return Number(text.match(/of\s+(\d+)\s+invoices/)?.[1]);
  }

  async verifyColumns(columns: string[]) {
    for (const column of columns) {
      await expect(this.page.getByRole('columnheader', { name: column, exact: true })).toBeVisible();
    }
  }

  async expandRow(row: Locator): Promise<Locator> {
    await row.locator(InvoiceLocators.expandRowButton).click();
    // The detail row is rendered as the next sibling <tr>
    const detail = row.locator('xpath=following-sibling::tr[1]');
    await expect(detail.getByText(InvoiceLocators.invoiceChargesTitle)).toBeVisible();
    return detail;
  }

  paginationButton(name: string): Locator {
    return this.page.getByRole('navigation', { name: InvoiceLocators.paginationNav })
      .getByRole('button', { name, exact: true });
  }

  // Invoice detail page's "Property & Unit" card: each field is a `div.label` /
  // `div.value` pair, confirmed live 2026-08-03 (rent-summary component).
  private detailFieldValue(label: string) {
    return this.page.getByText(label, { exact: true }).locator('xpath=following-sibling::div[contains(@class,"value")][1]');
  }

  async getPropertyValue(): Promise<string> {
    return (await this.detailFieldValue('Property').innerText()).trim();
  }

  // "Interfaces 1 Test Property (paycile1)" -> "paycile1"
  async getPropertyCode(): Promise<string> {
    const text = await this.getPropertyValue();
    return text.match(/\(([^)]+)\)\s*$/)?.[1] ?? text;
  }

  // "207 (2 Bedroom 2 Batch)" -> "207"
  async getUnitCode(): Promise<string> {
    const text = (await this.detailFieldValue('Unit').innerText()).trim();
    return text.split('(')[0].trim();
  }

  // The "Current Due" total row's `.t-balance` cell holds the amount owed, e.g. " $100.00 ".
  async getCurrentDueAmount(): Promise<string> {
    const row = this.page.locator('div.total-row').filter({ has: this.page.getByText('Current Due', { exact: true }) });
    return (await row.locator('div.t-balance').innerText()).trim();
  }

  private getPaymentIframe(): FrameLocator {
    return this.page.frameLocator('iframe').first();
  }

  async isCurrentInvoicesFilterActive(): Promise<boolean> {
    return await this.page.locator(InvoiceLocators.currentInvoicesFilter).isVisible();
  }

  async hasViewButton(): Promise<boolean> {
    return await this.page.locator(InvoiceLocators.viewButton).first().isVisible();
  }

  async clickViewOnFirstInvoice() {
    await this.page.locator(InvoiceLocators.viewButton).first().waitFor({ state: 'visible', timeout: this.timeout_large });
    await this.page.locator(InvoiceLocators.viewButton).first().click();
    // Wait for the invoice detail page payment section to render before any further checks
    await this.waitForLocator(InvoiceLocators.paymentFormHeading);
    await this.waitForTime(1000);
  }

  async hasUnpaidInvoice(): Promise<boolean> {
    return await this.page.locator(InvoiceLocators.unpaidInvoiceIndicator).isVisible();
  }

  async hasPayNowButton(): Promise<boolean> {
    try {
      await this.page.locator(InvoiceLocators.payNowDetailButton).first().waitFor({ state: 'visible', timeout: 8000 });
      return true;
    } catch {
      return false;
    }
  }

  // Returns the button's own text (e.g. "Pay $103.50 Now") captured right before the
  // click - the only reliable source for the actual charged total (rent + platform fee),
  // since that fee isn't known until this final step renders.
  async clickPayNowButton(): Promise<string> {
    const button = this.page.locator(InvoiceLocators.payNowDetailButton).first();
    await button.waitFor({ state: 'visible', timeout: this.timeout_large });
    const buttonText = (await button.innerText()).trim();
    await button.click();
    await this.waitForTime(3000);
    return buttonText;
  }

  async clickPayNowOnFirstUnpaidInvoice() {
    await this.page.getByRole('button', { name: InvoiceLocators.payNowButtonRole }).first().waitFor({ state: 'visible', timeout: this.timeout_large });
    await this.page.getByRole('button', { name: InvoiceLocators.payNowButtonRole }).first().click();
    await this.waitForTime(2000);
  }

  async waitForPaymentFormToLoad() {
    await this.waitForLocator(InvoiceLocators.paymentFormHeading);
    // Wait for the embedded payment iframe to finish loading
    const iframe = this.getPaymentIframe();
    await iframe.locator(PaymentMethodsLocators.cardNumberInput).waitFor({ state: 'visible', timeout: 60000 });
  }

  async enterCardNumber(cardNumber: string) {
    await this.waitForPaymentFormToLoad();
    const iframe = this.getPaymentIframe();
    await iframe.locator(PaymentMethodsLocators.cardNumberInput).waitFor({ state: 'visible', timeout: 60000 });
    await iframe.locator(PaymentMethodsLocators.cardNumberInput).click();
    await iframe.locator(PaymentMethodsLocators.cardNumberInput).fill(cardNumber);
  }

  async enterExpiryDate(expiryDate: string) {
    const iframe = this.getPaymentIframe();
    await iframe.locator(PaymentMethodsLocators.expiryDateInput).waitFor({ state: 'visible', timeout: 30000 });
    await iframe.locator(PaymentMethodsLocators.expiryDateInput).click();
    await iframe.locator(PaymentMethodsLocators.expiryDateInput).fill(expiryDate);
  }

  async enterCvv(cvv: string) {
    const iframe = this.getPaymentIframe();
    await iframe.locator(PaymentMethodsLocators.cvvInput).waitFor({ state: 'visible', timeout: 30000 });
    await iframe.locator(PaymentMethodsLocators.cvvInput).click();
    await iframe.locator(PaymentMethodsLocators.cvvInput).fill(cvv);
  }

  async clickNext() {
    const iframe = this.getPaymentIframe();
    await iframe.locator(PaymentMethodsLocators.nextButton).waitFor({ state: 'visible', timeout: 30000 });
    await iframe.locator(PaymentMethodsLocators.nextButton).click();
    await this.waitForTime(3000);
  }

  // When the account already has a default saved card, submitting the card iframe
  // (clickNext) doesn't charge directly - it inserts an extra billing-address
  // confirmation step on the main page (not the iframe) before the final "Pay $X.XX Now"
  // button appears. Confirmed live 2026-08-03. Returns false (no-op) when this step
  // doesn't appear, e.g. for accounts without a saved default card.
  async fillBillingAddressIfPresent(): Promise<boolean> {
    const firstName = this.page.locator(PaymentMethodsLocators.firstNameInput);
    const visible = await firstName.isVisible({ timeout: 10000 }).catch(() => false);
    if (!visible) {
      return false;
    }

    await firstName.fill(config.billing.firstName);
    await this.page.locator(PaymentMethodsLocators.lastNameInput).fill(config.billing.lastName);
    await this.page.locator(PaymentMethodsLocators.billingAddressInput).fill(config.billing.address);
    await this.page.locator(PaymentMethodsLocators.billingCityInput).fill(config.billing.city);
    await this.page.locator(PaymentMethodsLocators.billingStateSelect).selectOption(config.billing.state);
    await this.page.locator(PaymentMethodsLocators.billingZipInput).fill(config.billing.postalCode);
    await this.page.getByRole('button', { name: 'Continue', exact: true }).click();
    await this.waitForTime(2000);
    return true;
  }

  // Returns the final button's own text (e.g. "Pay $103.50 Now"), same reasoning as
  // clickPayNowButton() above.
  async confirmPayment(): Promise<string> {
    await this.fillBillingAddressIfPresent();
    // Final button text is dynamic - "Pay $103.50 Now" (invoice amount + platform fee),
    // not a static "Confirm"/"Submit Payment" label. payNowDetailButton's
    // contains(.,"Pay") and contains(.,"Now") matches this regardless of the amount.
    const button = this.page.locator(InvoiceLocators.payNowDetailButton).first();
    await button.waitFor({ state: 'visible', timeout: this.timeout_large });
    const buttonText = (await button.innerText()).trim();
    await button.click();
    await this.waitForTime(3000);
    return buttonText;
  }

  async verifyPaymentSuccess() {
    // The success toast ("Submitted" / "Your rent payment has been submitted.")
    // appears briefly then the page redirects to the Past Invoices list.
    // Try to catch the toast first; fall back to verifying the paid status on the list.
    try {
      await this.page.locator(InvoiceLocators.paymentSuccessMessage)
        .waitFor({ state: 'visible', timeout: 8000 });
    } catch {
      // Toast may have already disappeared — confirm the invoice now shows Paid on the list
      await this.page.locator(InvoiceLocators.paidStatusBadge)
        .first()
        .waitFor({ state: 'visible', timeout: this.timeout_large });
    }
  }

  // Returns the charged total, same reasoning as clickPayNowButton()/confirmPayment().
  async makePayment(): Promise<string> {
    await this.enterCardNumber(config.card.validCardNumber);
    await this.enterExpiryDate(config.card.validExpiryDate);
    await this.enterCvv(config.card.validCvv);
    await this.clickNext();
    const buttonText = await this.confirmPayment();
    await this.verifyPaymentSuccess();
    return buttonText;
  }

  async verifyPaymentFailure() {
    // A declined/expired card must not produce the success toast, and the
    // invoice must not flip to Paid.
    let succeeded = true;
    try {
      await this.page.locator(InvoiceLocators.paymentSuccessMessage).waitFor({ state: 'visible', timeout: 8000 });
    } catch {
      succeeded = false;
    }
    expect(succeeded, 'Payment succeeded unexpectedly for a declined/expired card').toBeFalsy();

    const showsPaid = await this.page.locator(InvoiceLocators.paidStatusBadge).first().isVisible().catch(() => false);
    expect(showsPaid, 'Invoice shows as Paid after a declined card payment attempt').toBeFalsy();
  }

}
