import { Page, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { OrganizationConfigurationLocators } from '../../../locators/superadmin/organization-setup/OrganizationConfigurationLocators';
import config from '../../../config';

export class OrganizationConfigurationPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  async navigateByUrl() {
    await this.navigateTo(config.superadminPortalUrl + OrganizationConfigurationLocators.pageUrl);
    await this.waitForTime(3000);
  }

  // The heading appears twice: the breadcrumb page title and the card title (since 2026-12-15).
  async verifyPageHeadingVisible() {
    for (const area of ['app-breadcrumb', 'app-yardi-tenant-configuration']) {
      await expect(this.page.locator(area).getByRole('heading', { name: OrganizationConfigurationLocators.pageHeading }), area)
        .toBeVisible({ timeout: this.timeout_large });
    }
  }

  async verifyTableColumnHeadersVisible() {
    for (const header of OrganizationConfigurationLocators.tableColumnHeaders) {
      await this.page.locator('th').filter({ hasText: header }).first().waitFor({ state: 'visible', timeout: this.timeout_large });
    }
  }

  async verifyFirstRowTokenMaskedWithToggle() {
    const firstRow = this.page.locator('table tbody tr').first();
    await firstRow.getByTitle(OrganizationConfigurationLocators.toggleVisibilityTitle, { exact: true }).waitFor({ state: 'visible', timeout: this.timeout_large });
    const rowText = await firstRow.innerText();
    expect(rowText).toMatch(/•{2,}/);
  }

  // ── "Add Organization Configuration" modal ────────────────────────────

  async clickAddConfigButton() {
    await this.waitForButton(OrganizationConfigurationLocators.addConfigButton);
    await this.clickOnButton(OrganizationConfigurationLocators.addConfigButton);
    await this.waitForTime(1200);
  }

  async verifyAddModalVisible() {
    await this.waitForHeading(OrganizationConfigurationLocators.addConfigModalHeading);
  }

  async verifyAddModalFieldsVisible() {
    await this.page.locator(OrganizationConfigurationLocators.apiBaseAddressField).waitFor({ state: 'visible', timeout: this.timeout_large });
    await this.page.locator(OrganizationConfigurationLocators.apiTokenField).waitFor({ state: 'visible', timeout: this.timeout_large });
    await this.page.getByRole('button', { name: OrganizationConfigurationLocators.modalCancelButton }).waitFor({ state: 'visible', timeout: this.timeout_large });
    await this.page.getByRole('button', { name: OrganizationConfigurationLocators.modalCreateButton }).waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async clickCreateInModal() {
    await this.clickOnButton(OrganizationConfigurationLocators.modalCreateButton);
    await this.waitForTime(1200);
  }

  // Confirmed live 2026-07-29: unlike Platform Fee Rules' "Save Rule" (PSPF005), this
  // "Create" button is NOT disabled client-side for empty required fields — it's always
  // clickable. Actual submit-time validation behavior isn't verified: this page has no
  // Delete action (see verifyFirstRowHasOnlyEditAction/PSOC006), so clicking Create with
  // empty/invalid values risks leaving a junk row with no UI-driven way to remove it.
  async verifyCreateButtonEnabledRegardlessOfFields() {
    await expect(this.page.getByRole('button', { name: OrganizationConfigurationLocators.modalCreateButton })).toBeEnabled();
  }

  async clickCancelInModal() {
    await this.clickOnButton(OrganizationConfigurationLocators.modalCancelButton);
    await this.waitForTime(1000);
  }

  async closeModalWithX() {
    await this.page.getByRole('button', { name: OrganizationConfigurationLocators.modalCloseButton, exact: true }).click();
    await this.waitForTime(1000);
  }

  async verifyModalStillOpen() {
    await this.waitForHeading(OrganizationConfigurationLocators.addConfigModalHeading);
  }

  async verifyModalClosed() {
    await expect(this.page.getByRole('heading', { name: OrganizationConfigurationLocators.addConfigModalHeading })).toHaveCount(0);
  }

  // ── Row actions ────────────────────────────────────────────────────────

  async verifyFirstRowHasOnlyEditAction() {
    const firstRow = this.page.locator('table tbody tr').first();
    await firstRow.getByTitle(OrganizationConfigurationLocators.editActionTitle, { exact: true }).waitFor({ state: 'visible', timeout: this.timeout_large });
    const deleteIcon = firstRow.getByTitle('Delete', { exact: false });
    await expect(deleteIcon).toHaveCount(0);
  }

  async getFirstRowApiBaseAddress(): Promise<string> {
    const firstRow = this.page.locator('table tbody tr').first();
    return (await firstRow.locator('td').nth(0).innerText()).trim();
  }

  async clickEditOnFirstRow() {
    const firstRow = this.page.locator('table tbody tr').first();
    await firstRow.getByTitle(OrganizationConfigurationLocators.editActionTitle, { exact: true }).click();
    await this.waitForTime(1200);
  }

  async verifyEditModalPrefilledWithApiBaseAddress(apiBaseAddress: string) {
    await expect(this.page.locator(OrganizationConfigurationLocators.apiBaseAddressField)).toHaveValue(apiBaseAddress);
  }
}
