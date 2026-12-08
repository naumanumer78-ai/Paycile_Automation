import { Page, Locator, Request, expect } from '@playwright/test';
import { AccountSetupPage, ContainerAccount } from './AccountSetupPage';
import { AccountSetupLocators as Hub } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import { AccountInformationLocators as L } from '../../../locators/superadmin/account-setup/AccountInformationLocators';

// /account-setup/account-information
export class AccountInformationPage extends AccountSetupPage {

  constructor(page: Page) {
    super(page);
  }

  // Opens the sub-page and returns the containers plus the ids that have saved information.
  async openAccountInformation(): Promise<{ containers: ContainerAccount[]; savedIds: number[] }> {
    const idsResponse = this.page.waitForResponse(r => r.url().includes(L.accountIdsApi), { timeout: this.timeout_large });
    const tree = await this.captureTree(() => this.openCard(Hub.cards[1]));
    const savedIds = (await (await idsResponse).json()).data as number[];
    return { containers: AccountSetupPage.containerAccounts(tree), savedIds };
  }

  // Selects the account and returns its saved information (the GET the form was built from).
  async selectInfoAccount(account: ContainerAccount): Promise<Record<string, any> | null> {
    const response = this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.infoApi(account.accountId)) && r.request().method() === 'GET', { timeout: this.timeout_large });
    await this.pickFromDropdown(0, account.name);
    const json = await (await response).json().catch(() => ({ data: null }));
    await this.infoField('contactName').waitFor({ state: 'visible', timeout: this.timeout_large });
    await expect(this.accountTreeToggle(0)).toHaveText(account.name);
    await this.waitForTime(500);
    return json.data;
  }

  async copyInfoFrom(account: ContainerAccount) {
    const response = this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.infoApi(account.accountId)) && r.request().method() === 'GET', { timeout: this.timeout_large });
    await this.pickFromDropdown(1, account.name);
    await response;
    await this.waitForTime(500);
  }

  infoField(name: keyof typeof L.fields): Locator {
    return this.page.locator(L.fields[name]);
  }

  saveInfoButton(): Locator {
    return this.page.locator('.page-wrapper').getByRole('button', { name: L.saveButton, exact: true });
  }

  async getSectionHeadings(): Promise<string[]> {
    return (await this.page.locator('.page-wrapper form h6').allInnerTexts()).map(t => t.trim());
  }

  timeZoneButton(): Locator {
    return this.page.locator('.page-wrapper').getByRole('button', { name: L.timeZoneButton });
  }

  // Opens the Time zone picker, searches and clicks the first option whose label contains `search`
  // (labels read like "(UTC-06:00) Central Time (Chicago)").
  async pickTimeZone(search: string) {
    await this.timeZoneButton().click();
    await this.page.getByPlaceholder(L.timeZoneSearchPlaceholder).fill(search);
    // Items are buttons with padded text (" (UTC-06:00) Central Time (Chicago) "); the first is
    // the "-- Select time zone --" placeholder.
    await this.page.locator(L.timeZoneItem).filter({ hasText: /\(UTC/ }).filter({ hasText: search }).first().click();
    await expect(this.timeZoneButton()).toContainText(search);
  }

  // Fills the given text fields (state is a <select> of codes, e.g. 'TX').
  async fillInfo(values: Partial<Record<Exclude<keyof typeof L.fields, 'country'>, string>>) {
    for (const [name, value] of Object.entries(values) as [keyof typeof L.fields, string][]) {
      if (name === 'state') await this.infoField('state').selectOption(value);
      else await this.infoField(name).fill(value);
    }
  }

  // REAL save (cross-portal specs only): clicks Save and resolves with the PUT body once the API
  // accepted it and the "Account information saved." toast showed.
  async saveInfo(accountId: number): Promise<Record<string, any>> {
    const put = this.page.waitForResponse(r => r.request().method() === 'PUT' && new URL(r.url()).pathname.endsWith(L.infoApi(accountId)), { timeout: this.timeout_large });
    await this.saveInfoButton().click();
    const response = await put;
    if (!response.ok()) throw new Error(`PUT ${L.infoApi(accountId)} -> ${response.status()}: ${(await response.text()).slice(0, 500)}`);
    await this.verifyToastContains(L.savedToast);
    return response.request().postDataJSON();
  }

  // Mocks every non-GET call to /accounts/{id}/information.
  async interceptInfoWrites(): Promise<Request[]> {
    return this.interceptWrites(L.writeGlob);
  }
}
