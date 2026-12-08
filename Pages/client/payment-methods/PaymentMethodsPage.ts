import { Page, Locator, FrameLocator, Route } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { PaymentMethodsLocators } from '../../../locators/client/payment-methods/PaymentMethodsLocators';
import config from '../../../config';

export type SavedPaymentMethod = {
  customerPaymentMethodId: number;
  isAch: boolean;
  last4: string;
  brand: string;
  expiry: string | null;
  isDefault: boolean;
};

export type PartnerFee = { feeLabel: string; feeType: 'Fixed' | 'Percentage'; feeAmount: number };

export class PaymentMethodsPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── List ─────────────────────────────────────────────────────────────────

  private waitForMethodsResponse() {
    return this.page.waitForResponse(r =>
      r.url().includes(PaymentMethodsLocators.paymentMethodsApi) && r.request().method() === 'GET');
  }

  // Returns the saved methods the page loaded from the API.
  async navigateToPaymentMethods(): Promise<SavedPaymentMethod[]> {
    const response = this.waitForMethodsResponse();
    await this.page.getByRole('complementary').getByRole('link', { name: PaymentMethodsLocators.sidebarLink }).click();
    await this.waitingForURL(`**${PaymentMethodsLocators.paymentMethodsUrl}**`);
    const methods = (await (await response).json()).data as SavedPaymentMethod[];
    await this.waitForTime(2000);
    return methods;
  }

  async reloadAndGetMethods(): Promise<SavedPaymentMethod[]> {
    const response = this.waitForMethodsResponse();
    await this.page.reload();
    const methods = (await (await response).json()).data as SavedPaymentMethod[];
    await this.waitForTime(2000);
    return methods;
  }

  async openPaymentMethodsByUrl() {
    await this.navigateTo(`${config.customerPortalUrl}${PaymentMethodsLocators.paymentMethodsUrl}`);
    await this.waitForTime(4000);
  }

  panel(): Locator {
    return this.page.locator(PaymentMethodsLocators.panel);
  }

  addButton(): Locator {
    return this.panel().getByRole('button', { name: PaymentMethodsLocators.addCardButton });
  }

  rows(): Locator {
    return this.panel().locator('tbody tr');
  }

  // "Mastercard •••• 6288" - matches the brand cell and the masked number cell
  row(method: Pick<SavedPaymentMethod, 'brand' | 'last4'> & { expiry?: string | null }): Locator {
    let row = this.rows()
      .filter({ has: this.page.getByRole('cell', { name: `${PaymentMethodsLocators.maskPrefix}${method.last4}`, exact: true }) })
      .filter({ hasText: method.brand });
    if (method.expiry) row = row.filter({ has: this.page.getByRole('cell', { name: method.expiry, exact: true }) });
    return row;
  }

  async getColumnHeaders(): Promise<string[]> {
    return (await this.panel().getByRole('columnheader').allInnerTexts()).map(t => t.trim());
  }

  // [payment type (without badge), number, expiry] per row
  async getRows(): Promise<string[][]> {
    const result: string[][] = [];
    for (const row of await this.rows().all()) {
      const cells = row.getByRole('cell');
      const type = (await cells.nth(0).locator('span span').first().innerText()).trim();
      result.push([type, (await cells.nth(1).innerText()).trim(), (await cells.nth(2).innerText()).trim()]);
    }
    return result;
  }

  defaultRows(): Locator {
    return this.rows().filter({ has: this.page.locator(PaymentMethodsLocators.defaultBadge, { hasText: PaymentMethodsLocators.defaultIndicator }) });
  }

  // Set Default has no confirmation and no toast; the badge moves once the list reloads.
  async setDefault(method: SavedPaymentMethod) {
    const patch = this.page.waitForResponse(r => r.request().method() === 'PATCH' && r.url().includes(`/payment-methods/${method.customerPaymentMethodId}/default`));
    await this.row(method).getByRole('button', { name: PaymentMethodsLocators.setDefaultButton }).click();
    await patch;
    await this.waitForTime(2000);
  }

  removeModal(): Locator {
    return this.page.getByRole('dialog');
  }

  async clickRemove(method: Pick<SavedPaymentMethod, 'brand' | 'last4'> & { expiry?: string | null }) {
    await this.row(method).getByRole('button', { name: PaymentMethodsLocators.removeCardButton }).click();
    await this.removeModal().waitFor();
  }

  async confirmRemove() {
    await this.removeModal().getByRole('button', { name: PaymentMethodsLocators.removeCardButton, exact: true }).click();
    await this.removeModal().waitFor({ state: 'detached' });
    await this.waitForTime(2000);
  }

  // Answers DELETEs with a mock so a saved method isn't really removed.
  // Returns the URLs of the DELETE requests sent.
  async interceptRemoves(): Promise<string[]> {
    const urls: string[] = [];
    await this.page.route(`**${PaymentMethodsLocators.paymentMethodsApi}/**`, async (route: Route) => {
      if (route.request().method() !== 'DELETE') return route.continue();
      urls.push(route.request().url());
      await route.fulfill({ status: 200, json: { success: true, statusCode: 200, data: true, error: null } });
    });
    return urls;
  }

  async stopInterceptingRemoves() {
    await this.page.unroute(`**${PaymentMethodsLocators.paymentMethodsApi}/**`);
  }

  // ── Add view ─────────────────────────────────────────────────────────────

  // Returns the platform fees the Add view loaded from the API.
  async clickAddCardButton(): Promise<PartnerFee[]> {
    const fees = this.page.waitForResponse(r => r.url().includes(PaymentMethodsLocators.partnerFeesApi));
    await this.addButton().click();
    const data = (await (await fees).json()).data as PartnerFee[];
    await this.page.getByRole('button', { name: PaymentMethodsLocators.backButton }).waitFor();
    await this.waitForTime(2000);
    return data;
  }

  async clickBack() {
    await this.page.getByRole('button', { name: PaymentMethodsLocators.backButton }).click();
    await this.addButton().waitFor();
  }

  // { label: amount } as shown in the Platform Fees panel
  async getFeeItems(): Promise<Record<string, string>> {
    const items: Record<string, string> = {};
    for (const item of await this.page.locator(PaymentMethodsLocators.feeItem).all()) {
      items[(await item.locator(PaymentMethodsLocators.feeItemLabel).innerText()).trim()] =
        (await item.locator(PaymentMethodsLocators.feeItemAmount).innerText()).trim();
    }
    return items;
  }

  // ── Deluxe hosted form (iframe) ──────────────────────────────────────────

  private getPaymentIframe(): FrameLocator {
    return this.page.frameLocator(PaymentMethodsLocators.hostedFormIframe);
  }

  async isHostedFormAvailable(): Promise<boolean> {
    return this.getPaymentIframe().locator(PaymentMethodsLocators.cardNumberInput)
      .waitFor({ state: 'visible', timeout: 30000 }).then(() => true, () => false);
  }

  async waitForEmbeddedFormToLoad() {
    await this.getPaymentIframe().locator(PaymentMethodsLocators.cardNumberInput).waitFor({ state: 'visible', timeout: 60000 });
    await this.waitForTime(2000);
  }

  async enterCardNumber(cardNumber: string) {
    await this.getPaymentIframe().locator(PaymentMethodsLocators.cardNumberInput).fill(cardNumber);
  }

  async enterExpiryDate(expiryDate: string) {
    await this.getPaymentIframe().locator(PaymentMethodsLocators.expiryDateInput).fill(expiryDate);
  }

  async enterCvv(cvv: string) {
    await this.getPaymentIframe().locator(PaymentMethodsLocators.cvvInput).fill(cvv);
  }

  async enterCard(cardNumber: string, expiryDate: string, cvv: string) {
    await this.enterCardNumber(cardNumber);
    await this.enterExpiryDate(expiryDate);
    await this.enterCvv(cvv);
  }

  async clickNext() {
    await this.getPaymentIframe().locator(PaymentMethodsLocators.nextButton).click();
    await this.waitForTime(3000);
  }

  hostedFormError(errorLocator: string): Locator {
    return this.getPaymentIframe().locator(errorLocator);
  }

  // The Card/US Bank Account tabs are driven by a custom widget whose click
  // handler doesn't respond to a real mouse click on the radio or its label
  // (the label sits under an overlapping element), so the toggle is done via
  // dispatchEvent instead of click()/check().
  async fillBankAccountForm(accountNumber: string, accountType: 'checking' | 'saving') {
    const iframe = this.getPaymentIframe();
    const bankTab = iframe.locator(PaymentMethodsLocators.bankTab);
    await bankTab.dispatchEvent('click');
    await bankTab.dispatchEvent('change');
    await iframe.locator(PaymentMethodsLocators.routingNumberInput).waitFor({ state: 'visible', timeout: 15000 });
    await iframe.locator(PaymentMethodsLocators.routingNumberInput).fill(config.bank.routingNumber);
    await iframe.locator(PaymentMethodsLocators.verifyRoutingNumberInput).fill(config.bank.routingNumber);
    await iframe.locator(PaymentMethodsLocators.accountNumberInput).fill(accountNumber);
    await iframe.locator(PaymentMethodsLocators.verifyAccountNumberInput).fill(accountNumber);
    const radio = accountType === 'checking'
      ? PaymentMethodsLocators.accountTypeCheckingRadio
      : PaymentMethodsLocators.accountTypeSavingRadio;
    await iframe.locator(radio).dispatchEvent('click');
    await iframe.locator(radio).dispatchEvent('change');
  }

  // ── Billing step after the hosted form ───────────────────────────────────

  async waitForBillingForm() {
    await this.page.locator(PaymentMethodsLocators.firstNameInput).waitFor({ state: 'visible', timeout: 30000 });
  }

  async fillAllRequiredAddressFields() {
    await this.page.locator(PaymentMethodsLocators.firstNameInput).fill(config.billing.firstName);
    await this.page.locator(PaymentMethodsLocators.lastNameInput).fill(config.billing.lastName);
    await this.page.locator(PaymentMethodsLocators.billingAddressInput).fill(config.billing.address);
    await this.page.locator(PaymentMethodsLocators.billingCityInput).fill(config.billing.city);
    await this.page.locator(PaymentMethodsLocators.billingStateSelect).selectOption(config.billing.state);
    await this.page.locator(PaymentMethodsLocators.billingZipInput).fill(config.billing.postalCode);
  }

  saveButton(): Locator {
    return this.page.locator(PaymentMethodsLocators.saveButton);
  }

  async clickCancelButton() {
    await this.page.locator(PaymentMethodsLocators.cancelButton).click();
    await this.waitForTime(2000);
  }

  // ── Helpers used by invoice.spec.ts (PCINV020/021) ───────────────────────

  async isCardSaved(cardNumber: string): Promise<boolean> {
    return (await this.rows().filter({ hasText: cardNumber.slice(-4) }).count()) > 0;
  }

  async addValidCard(cardNumber: string = config.card.validCardNumber) {
    await this.clickAddCardButton();
    await this.waitForEmbeddedFormToLoad();
    await this.enterCard(cardNumber, config.card.validExpiryDate, config.card.validCvv);
    await this.clickNext();
    await this.waitForBillingForm();
    await this.fillAllRequiredAddressFields();
    await this.saveBillingForm();
  }

  async verifyCardSavedSuccessfully(cardNumber: string = config.card.validCardNumber) {
    await this.rows().filter({ hasText: cardNumber.slice(-4) }).first().waitFor({ state: 'visible', timeout: 10000 });
  }

  async setCardAsDefault(cardNumber: string) {
    const button = this.rows().filter({ hasText: cardNumber.slice(-4) }).first()
      .getByRole('button', { name: PaymentMethodsLocators.setDefaultButton });
    if (await button.isVisible()) {
      await button.click();
      await this.waitForTime(2000);
    }
  }

  // Saves the billing step and returns the list the page reloads afterwards.
  // Clicks Continue and returns the reloaded list. Fails fast with the API's error when the save
  // is rejected (since 2026-11-18 dev answers 501 "No payment gateway adapter is registered for
  // provider code 'Deluxe QA'." and the page stays on the billing form).
  async saveBillingForm(): Promise<SavedPaymentMethod[]> {
    const save = this.page.waitForResponse(r =>
      r.url().includes(PaymentMethodsLocators.paymentMethodsApi) && r.request().method() === 'POST', { timeout: 60000 });
    const list = this.waitForMethodsResponse();
    await this.saveButton().click();
    const saved = await save;
    if (!saved.ok()) {
      const body = await saved.json().catch(() => ({}));
      list.catch(() => {});
      throw new Error(`Saving the payment method failed: ${saved.status()} ${body.error ?? ''}`.trim());
    }
    const methods = (await (await list).json()).data as SavedPaymentMethod[];
    await this.waitForTime(2000);
    return methods;
  }
}
