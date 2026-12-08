import { Page, Locator, Route } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { PaymentDeductionLocators } from '../../../locators/client/auto-payment/PaymentDeductionLocators';
import config from '../../../config';

export type PaymentSchedule = {
  accountId: number;
  customerId: number;
  startDate: string;
  endDate: string | null;
  isEnable: boolean;
};

export class PaymentDeductionPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // Every test goes through here. Saving turns on real automatic payments
  // (which the UI currently can't turn off), so the POST is always answered
  // by a mock. `existing` fakes the saved schedule the page loads; null keeps
  // the real GET. Returns the bodies of the saves sent.
  async mockSchedule(options: { existing?: PaymentSchedule | null; save?: 'success' | 'error' } = {}): Promise<PaymentSchedule[]> {
    const saves: PaymentSchedule[] = [];
    await this.page.unroute(PaymentDeductionLocators.scheduleApi);
    await this.page.route(PaymentDeductionLocators.scheduleApi, async (route: Route) => {
      const request = route.request();
      if (request.method() === 'GET') {
        if (!options.existing) return route.continue();
        return route.fulfill({ status: 200, json: { success: true, statusCode: 200, data: options.existing, error: null } });
      }
      const body = request.postDataJSON() as PaymentSchedule;
      saves.push(body);
      // Same envelope as the real API: { success, statusCode, data, error }
      await route.fulfill(options.save === 'error'
        ? { status: 400, json: { success: false, statusCode: 400, data: null, error: 'Mocked server error' } }
        : { status: 200, json: { success: true, statusCode: 200, data: body, error: null } });
    });
    return saves;
  }

  async stopMockingSchedule() {
    await this.page.unroute(PaymentDeductionLocators.scheduleApi);
  }

  // Returns the schedule GET's status (404 when the account has none) and the
  // account/customer ids it was called with.
  async navigateToAutoPayment(): Promise<{ status: number; accountId: number; customerId: number }> {
    const response = this.page.waitForResponse(r => r.url().includes(PaymentDeductionLocators.scheduleGetPath));
    await this.page.getByRole('complementary').getByRole('link', { name: PaymentDeductionLocators.sidebarLink }).click();
    await this.waitingForURL(`**${PaymentDeductionLocators.paymentDeductionUrl}**`);
    const res = await response;
    const params = new URL(res.url()).searchParams;
    await this.waitForTime(2000);
    return { status: res.status(), accountId: Number(params.get('accountId')), customerId: Number(params.get('customerId')) };
  }

  async openAutoPaymentByUrl() {
    await this.navigateTo(`${config.customerPortalUrl}${PaymentDeductionLocators.paymentDeductionUrl}`);
    await this.waitForTime(4000);
  }

  root(): Locator {
    return this.page.locator(PaymentDeductionLocators.pageRoot);
  }

  toggle(): Locator {
    return this.root().locator(PaymentDeductionLocators.autoPaymentToggle);
  }

  toggleLabel(): Locator {
    return this.root().locator(PaymentDeductionLocators.toggleLabel);
  }

  startDate(): Locator {
    return this.root().getByRole('textbox', { name: PaymentDeductionLocators.startDateLabel });
  }

  endDate(): Locator {
    return this.root().getByRole('textbox', { name: PaymentDeductionLocators.endDateLabel });
  }

  saveButton(): Locator {
    return this.root().getByRole('button', { name: PaymentDeductionLocators.saveButton });
  }

  async enableAutoPayment() {
    await this.toggle().check();
    await this.waitForTime(500);
  }

  // Dates are typed as M/D/YYYY, the format the field shows.
  async enterStartDate(date: string) {
    await this.startDate().fill(date);
    await this.startDate().blur();
  }

  async enterEndDate(date: string) {
    await this.endDate().fill(date);
    await this.endDate().blur();
  }

  async clickSave() {
    await this.saveButton().click();
    await this.waitForTime(2000);
  }

  toast(): Locator {
    return this.page.locator(PaymentDeductionLocators.toast).last();
  }

  async clearToasts() {
    await this.page.locator(PaymentDeductionLocators.toast).evaluateAll(els => els.forEach(e => e.remove()));
  }

  async openStartCalendar(): Promise<Locator> {
    await this.root().getByRole('button', { name: PaymentDeductionLocators.openCalendar }).first().click();
    const calendar = this.page.locator(PaymentDeductionLocators.calendar);
    await calendar.waitFor();
    return calendar;
  }

  // The dashboard's autopay card (Start/End Date + Disable Autopay)
  dashboardAutopayCard(): Locator {
    return this.page.getByRole('button', { name: PaymentDeductionLocators.dashboardDisableAutopay })
      .locator('xpath=ancestor::*[contains(@class,"card")][1]');
  }
}
