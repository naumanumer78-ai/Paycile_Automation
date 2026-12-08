import { Page, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { OrganizationSetupLocators } from '../../../locators/superadmin/organization-setup/OrganizationSetupLocators';
import config from '../../../config';

export class OrganizationSetupPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  private card(ariaLabel: string) {
    return this.page.locator(`[role="button"][aria-label="${ariaLabel}"]`);
  }

  async verifyOrgHeadingVisible(orgName: string) {
    await this.waitForHeading(orgName + OrganizationSetupLocators.headingSuffix);
  }

  async verifySubtitleVisible() {
    await this.waitForText(OrganizationSetupLocators.subtitleText);
  }

  async verifyBreadcrumbVisible() {
    const breadcrumb = this.page.getByRole('navigation', { name: 'breadcrumb' });
    await expect(breadcrumb.getByRole('link', { name: OrganizationSetupLocators.breadcrumbHome })).toBeVisible({ timeout: this.timeout_large });
    await expect(breadcrumb).toContainText(OrganizationSetupLocators.sidebarLinkText);
  }

  async verifyAllSetupCardsVisible() {
    for (const card of OrganizationSetupLocators.setupCards) {
      const cardLocator = this.card(card.ariaLabel);
      await cardLocator.waitFor({ state: 'visible', timeout: this.timeout_large });
      await expect(cardLocator.getByRole('heading', { name: card.title, exact: true })).toBeVisible();
      await expect(cardLocator).toContainText(card.description);
    }
  }

  async getSetupCardAriaLabels(): Promise<string[]> {
    await this.card(OrganizationSetupLocators.setupCards[0].ariaLabel).waitFor({ state: 'visible', timeout: this.timeout_large });
    return this.page.locator('[role="button"][aria-label^="Navigate to"]').evaluateAll(
      els => els.map(e => e.getAttribute('aria-label') ?? ''));
  }

  async verifyCardHasConfigureLinkAndBadge(ariaLabel: string) {
    const card = this.card(ariaLabel);
    await card.getByText(OrganizationSetupLocators.configureLinkText, { exact: true })
      .waitFor({ state: 'visible', timeout: this.timeout_large });
    await card.getByText(OrganizationSetupLocators.setupBadgeText, { exact: true })
      .waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async clickSetupCard(ariaLabel: string) {
    const card = this.card(ariaLabel);
    await card.waitFor({ state: 'visible', timeout: this.timeout_large });
    await card.click();
    await this.waitForTime(2000);
  }

  async verifyOnSubPage(urlFragment: string) {
    await expect(this.page).toHaveURL(new RegExp(urlFragment + '$'), { timeout: this.timeout_large });
  }

  async clickBreadcrumbOrgSetupLink() {
    await this.page.getByRole('navigation', { name: 'breadcrumb' })
      .getByRole('link', { name: OrganizationSetupLocators.breadcrumbOrgSetupLink }).click();
    await this.waitForTime(2000);
  }

  async navigateToSubRouteByUrl(subRoute: string) {
    await this.navigateTo(config.superadminPortalUrl + subRoute);
    await this.waitForTime(3000);
  }
}
