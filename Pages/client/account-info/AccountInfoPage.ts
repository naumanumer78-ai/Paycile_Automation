import { Page, Locator } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { AccountInfoLocators } from '../../../locators/client/account-info/AccountInfoLocators';
import config from '../../../config';

export class AccountInfoPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  async navigateToAccountInfo() {
    await this.page.getByRole('complementary').getByRole('link', { name: AccountInfoLocators.sidebarLink }).click();
    await this.waitingForURL(`**${AccountInfoLocators.url}**`);
    await this.waitForHeading(AccountInfoLocators.heading);
    await this.waitForTime(2000);
  }

  async openAccountInfoByUrl() {
    await this.navigateTo(`${config.customerPortalUrl}${AccountInfoLocators.url}`);
    await this.waitForTime(4000);
  }

  root(): Locator {
    return this.page.locator(AccountInfoLocators.pageRoot);
  }

  accountName(): Locator {
    return this.root().getByRole('heading', { level: 2 });
  }

  statusPill(): Locator {
    return this.root().locator(AccountInfoLocators.statusPill);
  }

  field(label: string): Locator {
    return this.root().locator(AccountInfoLocators.infoItem)
      .filter({ has: this.page.locator(AccountInfoLocators.infoLabel, { hasText: label }) });
  }

  fieldValue(label: string): Locator {
    return this.field(label).locator(AccountInfoLocators.infoValue);
  }

  // textContent, not innerText: the labels are upper-cased with CSS ("PRIMARY CONTACT").
  async getFieldLabels(): Promise<string[]> {
    return (await this.root().locator(AccountInfoLocators.infoLabel).allTextContents()).map(t => t.trim());
  }

  async getFieldValue(label: string): Promise<string> {
    return (await this.fieldValue(label).innerText()).trim();
  }

  managingPanel(): Locator {
    return this.root().locator(AccountInfoLocators.managingPanel);
  }

  // "You are managing the account of <name>" + owner email
  async getManagingOwner(): Promise<{ name: string; email: string }> {
    return {
      name: (await this.managingPanel().locator(AccountInfoLocators.managingName).innerText()).trim(),
      email: (await this.managingPanel().locator(AccountInfoLocators.managingEmail).innerText()).trim(),
    };
  }

  async getHeaderOwnerEmail(): Promise<string> {
    return (await this.page.locator(AccountInfoLocators.headerOrgPill).locator(AccountInfoLocators.headerOrgSubtitle).innerText()).trim();
  }

  // The header link text is truncated with "..."; its title holds the full address.
  async getHeaderAddress(): Promise<string> {
    return ((await this.page.locator(AccountInfoLocators.headerAddressLink).getAttribute('title')) ?? '').trim();
  }

  async openMyAccount() {
    await this.page.getByRole('complementary').getByRole('link', { name: AccountInfoLocators.myAccountLink }).click();
    await this.waitingForURL(`**${AccountInfoLocators.myAccountUrl}**`);
    await this.waitForTime(3000);
  }

  // My Account "Added Accounts" table: Owner cell is "<name>\n<email>". Matched on an
  // exact line of the Account cell - a plain hasText
  // filter is case-insensitive and also hits owners such as "smoke testing".
  async getAddedAccountOwner(account: string): Promise<{ name: string; email: string }> {
    for (const row of await this.page.getByRole('row').filter({ has: this.page.getByRole('cell') }).all()) {
      const cells = row.getByRole('cell');
      // Lines are [icon ligature, name, "Added by you"], e.g. ["handshake", "Sub Residential", ...]
      if ((await cells.first().innerText()).split('\n').map(t => t.trim()).includes(account)) {
        const [name, email] = (await cells.nth(2).innerText()).split('\n').map(t => t.trim()).filter(Boolean);
        return { name, email };
      }
    }
    throw new Error(`Account "${account}" not found in Added Accounts`);
  }
}
