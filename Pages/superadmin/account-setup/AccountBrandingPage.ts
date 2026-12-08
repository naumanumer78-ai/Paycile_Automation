import { Page, Locator, Request, expect } from '@playwright/test';
import { AccountSetupPage, ContainerAccount } from './AccountSetupPage';
import { AccountSetupLocators as Hub } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import { AccountBrandingLocators as L } from '../../../locators/superadmin/account-setup/AccountBrandingLocators';

export type Branding = {
  brandingId: number; accountId: number; tenantDomain: string; font: string;
  primaryColor: string; secondaryColor: string; tertiaryColor: string; primaryTintColor: string;
  fromName: string | null; fromAddress: string | null; usePaycileBranding: boolean; useParentBranding: boolean;
};

// /account-setup/branding
export class AccountBrandingPage extends AccountSetupPage {

  constructor(page: Page) {
    super(page);
  }

  brandingSearch(): Locator {
    return this.page.getByPlaceholder(L.searchPlaceholder);
  }

  brandingAccountButtons(): Locator {
    return this.page.locator(L.accountButton);
  }

  // Opens the Branding sub-page and returns the account tree and saved brandings it loaded.
  async openBranding(): Promise<{ containers: ContainerAccount[]; brandings: Branding[] }> {
    const brandingsResponse = this.page.waitForResponse(r => L.listApiPattern.test(new URL(r.url()).pathname) && r.request().method() === 'GET', { timeout: this.timeout_large });
    const tree = await this.captureTree(() => this.openCard(Hub.cards[0]));
    const brandings = (await (await brandingsResponse).json()).data as Branding[];
    await this.brandingAccountButtons().first().waitFor({ state: 'visible', timeout: this.timeout_large });
    return { containers: AccountSetupPage.containerAccounts(tree), brandings };
  }

  brandingButtonFor(container: ContainerAccount): Locator {
    return this.page.locator(`${L.accountButton}[title="${container.path}"]`);
  }

  async selectBrandingContainer(container: ContainerAccount) {
    await this.brandingButtonFor(container).click();
    await expect(this.brandingPanelHeading()).toHaveText(container.name, { timeout: this.timeout_large });
    await this.page.locator(L.fields.domain).waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  brandingPanelHeading(): Locator {
    return this.page.locator('.page-wrapper h5').first();
  }

  async searchBranding(text: string) {
    await this.brandingSearch().fill(text);
    await this.waitForTime(800);
  }

  async getVisibleBrandingPaths(): Promise<string[]> {
    return await this.brandingAccountButtons().evaluateAll(bs => bs.map(b => b.getAttribute('title') || ''));
  }

  async getContainersWithSetBadge(): Promise<string[]> {
    return await this.brandingAccountButtons().evaluateAll((bs, badge) =>
      bs.filter(b => Array.from(b.querySelectorAll('.badge')).some(x => (x as HTMLElement).innerText.trim() === badge))
        .map(b => b.getAttribute('title') || ''), L.setBadge);
  }

  brandingToggle(): Locator {
    return this.page.locator(L.toggleInput);
  }

  async clickBrandingToggle() {
    await this.page.locator(L.toggleClickTarget).first().click();
    await this.waitForTime(1500);
  }

  async getBrandingToggleLabel(): Promise<string> {
    return (await this.page.locator(L.toggleLabel).first().innerText()).trim();
  }

  brandingField(name: keyof typeof L.fields): Locator {
    return this.page.locator(L.fields[name]);
  }

  saveBrandingButton(): Locator {
    return this.page.locator('.page-wrapper').getByRole('button', { name: L.saveButton });
  }

  async verifyBrandingFieldsDisabled(disabled: boolean) {
    for (const name of Object.keys(L.fields) as (keyof typeof L.fields)[]) {
      if (disabled) await expect(this.brandingField(name), name).toBeDisabled();
      else await expect(this.brandingField(name), name).toBeEnabled();
    }
  }

  async getTintResult(): Promise<string> {
    return (await this.page.locator(L.tintResult).innerText()).trim();
  }

  // Mocks every non-GET call to /tenants/brandings**. Turning "Use Parent Branding" ON saves
  // immediately with no confirm, so never click the toggle without this.
  async interceptBrandingWrites(): Promise<Request[]> {
    return this.interceptWrites(L.writeGlob);
  }

  // Branding writes are multipart/form-data; this turns the body into { field: value }.
  static parseMultipart(request: Request): Record<string, string> {
    const body = request.postData() || '';
    const fields: Record<string, string> = {};
    for (const m of body.matchAll(/name="([^"]+)"\r?\n\r?\n([\s\S]*?)\r?\n--/g)) fields[m[1]] = m[2];
    return fields;
  }
}
