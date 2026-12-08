import { Page, Locator, Route } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { CustomerInfoLocators } from '../../../locators/client/customer-information/CustomerInfoLocators';
import config from '../../../config';

export type CustomerInformation = {
  emailAddress: string;
  phoneNumber: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  emergencyContacts: { name: string; phone: string; relationship: string }[];
  vehicles: { make: string; model: string; color: string; licenseNumber: string; year: string }[];
};

export class CustomerInfoPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // Returns the customer data the page loaded from the API.
  async navigateToCustomerInfo(): Promise<CustomerInformation> {
    const response = this.page.waitForResponse(r =>
      r.url().includes(CustomerInfoLocators.apiPath) && r.request().method() === 'GET');
    await this.page.getByRole('complementary').getByRole('link', { name: CustomerInfoLocators.sidebarLink }).click();
    await this.waitingForURL(`**${CustomerInfoLocators.url}**`);
    await this.waitForHeading(CustomerInfoLocators.heading);
    const data = (await (await response).json()).data as CustomerInformation;
    await this.waitForTime(2000);
    return data;
  }

  async openCustomerInfoByUrl() {
    await this.navigateTo(`${config.customerPortalUrl}${CustomerInfoLocators.url}`);
    await this.waitForTime(4000);
  }

  // Every save in the suite goes through here: the form edits the shared test
  // customer's real profile, so the PUT is answered by a mock and never reaches
  // the server. Returns the request bodies sent.
  async interceptSaves(response: 'success' | 'error' = 'success', delayMs = 0): Promise<CustomerInformation[]> {
    const bodies: CustomerInformation[] = [];
    await this.page.unroute(CustomerInfoLocators.saveApi);
    await this.page.route(CustomerInfoLocators.saveApi, async (route: Route) => {
      if (route.request().method() === 'GET') return route.continue();
      const body = route.request().postDataJSON() as CustomerInformation;
      bodies.push(body);
      if (delayMs) await new Promise(r => setTimeout(r, delayMs));
      // Same envelope as the real API: { success, statusCode, data, error }
      await route.fulfill(response === 'success'
        ? { status: 200, json: { success: true, statusCode: 200, data: body, error: null } }
        : { status: 400, json: { success: false, statusCode: 400, data: null, error: 'Mocked server error' } });
    });
    return bodies;
  }

  async stopInterceptingSaves() {
    await this.page.unroute(CustomerInfoLocators.saveApi);
  }

  root(): Locator {
    return this.page.locator(CustomerInfoLocators.pageRoot);
  }

  section(title: string): Locator {
    return this.root().getByRole('region', { name: title });
  }

  textbox(label: string): Locator {
    return this.root().getByRole('textbox', { name: label, exact: true });
  }

  customerPhone(): Locator {
    return this.root().locator(CustomerInfoLocators.customerPhone);
  }

  saveButton(): Locator {
    return this.root().getByRole('button', { name: /^(Save Changes|Saving\.\.\.)$/ });
  }

  async clickSave() {
    await this.saveButton().click();
    await this.waitForTime(1500);
  }

  fieldErrors(): Locator {
    return this.root().locator(CustomerInfoLocators.fieldError);
  }

  async getFieldErrors(): Promise<string[]> {
    return (await this.fieldErrors().allInnerTexts()).map(t => t.trim());
  }

  toast(): Locator {
    return this.page.locator(CustomerInfoLocators.toast).last();
  }

  async getSectionTitles(): Promise<string[]> {
    return (await this.root().getByRole('heading', { level: 2 }).allInnerTexts()).map(t => t.trim());
  }

  async getContextText(): Promise<string> {
    return (await this.root().locator(CustomerInfoLocators.pageContext).innerText()).trim();
  }

  async getSidebarFirstName(): Promise<string> {
    return (await this.page.locator(CustomerInfoLocators.sidebarFirstName).innerText()).trim();
  }

  // ── Phone country selector ─────────────────────────────────────────────
  phoneInput(): Locator {
    return this.root().locator(CustomerInfoLocators.phoneInput).first();
  }

  async searchPhoneCountry(text: string): Promise<Locator> {
    await this.phoneInput().locator(CustomerInfoLocators.countrySelector).click();
    await this.page.getByPlaceholder(CustomerInfoLocators.countrySearchPlaceholder).fill(text);
    await this.waitForTime(500);
    return this.phoneInput().locator(CustomerInfoLocators.countryOption);
  }

  async getPhoneDialCode(): Promise<string> {
    return (await this.phoneInput().locator(CustomerInfoLocators.countryDialCode).innerText()).trim();
  }

  // ── mat-select dropdowns ───────────────────────────────────────────────
  async getSelectOptions(combobox: Locator): Promise<string[]> {
    await combobox.click();
    const options = this.page.locator('mat-option');
    await options.first().waitFor();
    const texts = (await options.allInnerTexts()).map(t => t.trim());
    await this.page.keyboard.press('Escape');
    await options.first().waitFor({ state: 'detached' });
    return texts;
  }

  // ── Emergency contacts / vehicles ──────────────────────────────────────
  removeContactButtons(): Locator {
    return this.section('Emergency Contact').getByRole('button', { name: CustomerInfoLocators.removeContact });
  }

  removeVehicleButtons(): Locator {
    return this.section('Vehicle Information').getByRole('button', { name: CustomerInfoLocators.removeVehicle });
  }

  async getRepeatLabels(sectionTitle: string): Promise<string[]> {
    return (await this.section(sectionTitle).locator(CustomerInfoLocators.repeatLabel).allTextContents()).map(t => t.trim());
  }

  vehicleCard(index: number): Locator {
    return this.section('Vehicle Information').locator(CustomerInfoLocators.repeatCard).nth(index);
  }

  contactCard(index: number): Locator {
    return this.section('Emergency Contact').locator(CustomerInfoLocators.repeatCard).nth(index);
  }

  async getVehicle(index: number): Promise<string[]> {
    const card = this.vehicleCard(index);
    const values: string[] = [];
    for (const field of CustomerInfoLocators.vehicleFields) {
      values.push(await card.getByRole('textbox', { name: field, exact: true }).inputValue());
    }
    return values;
  }
}
