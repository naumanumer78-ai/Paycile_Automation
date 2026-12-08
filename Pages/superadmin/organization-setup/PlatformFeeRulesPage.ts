import { Page, Request, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { PlatformFeeRulesLocators as L } from '../../../locators/superadmin/organization-setup/PlatformFeeRulesLocators';
import config from '../../../config';

export type FeeRuleRow = {
  feeLabel: string; paymentMethod: string; account: string; feeType: string;
  feeAmount: string; effectiveDate: string; expirationDate: string; status: string;
};

export class PlatformFeeRulesPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── List ───────────────────────────────────────────────────────────────

  async navigateByUrl() {
    await this.navigateTo(config.superadminPortalUrl + L.pageUrl);
    await this.waitForTime(3000);
  }

  async verifyPageHeadingVisible() {
    // exact: the empty state renders "No Platform Fee Rules Found" as a heading too
    await this.page.getByRole('heading', { name: L.pageHeading, exact: true }).first()
      .waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async verifyTableColumnHeadersVisible() {
    for (const header of L.tableColumnHeaders) {
      await this.page.getByRole('columnheader', { name: header, exact: true })
        .waitFor({ state: 'visible', timeout: this.timeout_large });
    }
  }

  rows() {
    return this.page.locator('table tbody tr');
  }

  async waitForRows() {
    await this.rows().first().getByTitle(L.editRuleActionTitle, { exact: true })
      .waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async getRowSummary(index = 0): Promise<FeeRuleRow> {
    const cells = this.rows().nth(index).locator('td');
    // textContent, not innerText: Status is CSS-uppercased, so innerText reads "ACTIVE"
    const text = async (i: number) => ((await cells.nth(i).textContent()) ?? '').replace(/\s+/g, ' ').trim();
    return {
      feeLabel: await text(L.col.feeLabel),
      paymentMethod: await text(L.col.paymentMethod),
      account: await text(L.col.account),
      feeType: await text(L.col.feeType),
      feeAmount: await text(L.col.feeAmount),
      effectiveDate: await text(L.col.effectiveDate),
      expirationDate: await text(L.col.expirationDate),
      status: await text(L.col.status),
    };
  }

  async verifyRowActionIconsVisible(index = 0) {
    const row = this.rows().nth(index);
    for (const title of [L.editRuleActionTitle, L.disableRuleActionTitle, L.deleteRuleActionTitle]) {
      await row.getByTitle(title, { exact: true }).waitFor({ state: 'visible', timeout: this.timeout_large });
    }
  }

  async clickRowAction(title: string, index = 0) {
    await this.rows().nth(index).getByTitle(title, { exact: true }).click();
    await this.waitForTime(1500);
  }

  // ── Add page ───────────────────────────────────────────────────────────

  async clickAddRuleButton() {
    await this.page.getByRole('button', { name: L.addRuleButton }).click();
    await this.page.waitForURL('**' + L.addPageUrl, { timeout: this.timeout_large });
    await this.page.locator(L.paymentMethodSelect).waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async verifyAddPageVisible() {
    await expect(this.page.getByRole('heading', { name: L.addRuleHeading }).first()).toBeVisible({ timeout: this.timeout_large });
    await expect(this.page.getByRole('navigation', { name: 'breadcrumb' }).getByRole('link', { name: L.pageHeading })).toBeVisible();
  }

  async verifyAddFormFieldsVisible() {
    for (const field of [L.applyToSelect, L.paymentMethodSelect, L.feeLabelField, L.isActiveCheckbox,
      L.feeTypeSelect, L.feeAmountField, L.effectiveDateField, L.expirationDateField]) {
      await expect(this.page.locator(field)).toBeVisible();
    }
    await expect(this.page.locator(L.applyToSelect).locator('option:checked')).toHaveText(L.applyToDefault);
    await expect(this.page.locator(L.isActiveCheckbox)).toBeChecked();
    await expect(this.page.getByText(L.orgWideNote)).toBeVisible();
    for (const button of [L.createRuleButton, L.cancelButton, L.backToListButton]) {
      await expect(this.page.getByRole('button', { name: button })).toBeVisible();
    }
  }

  async getOptionTexts(selector: string): Promise<string[]> {
    return this.page.locator(selector).locator('option').allInnerTexts();
  }

  // Index 1 = first real option (0 is the "Select ..." placeholder)
  async selectPaymentMethodByIndex(index = 1) {
    await this.page.locator(L.paymentMethodSelect).selectOption({ index });
  }

  async fillFeeLabel(value: string) {
    await this.page.locator(L.feeLabelField).fill(value);
  }

  async selectFeeType(label: string) {
    await this.page.locator(L.feeTypeSelect).selectOption({ label });
  }

  async fillFeeAmount(value: string) {
    await this.page.locator(L.feeAmountField).fill(value);
  }

  async fillEffectiveDate(isoDate: string) {
    await this.page.locator(L.effectiveDateField).fill(isoDate);
  }

  async fillExpirationDate(isoDate: string) {
    await this.page.locator(L.expirationDateField).fill(isoDate);
  }

  async fillValidRule(feeLabel: string) {
    await this.selectPaymentMethodByIndex();
    await this.fillFeeLabel(feeLabel);
    await this.selectFeeType(L.feeTypeFixed);
    await this.fillFeeAmount('1');
    await this.fillEffectiveDate('2026-12-01');
  }

  // The "$" / "%" prefix next to Fee Amount
  feeAmountPrefix() {
    return this.page.locator(L.feeAmountField).locator('xpath=preceding-sibling::*[1]');
  }

  createButton() {
    return this.page.getByRole('button', { name: L.createRuleButton });
  }

  async clickCreate() {
    await this.createButton().click();
    await this.waitForTime(1500);
  }

  async clickCancel() {
    await this.page.getByRole('button', { name: L.cancelButton, exact: true }).click();
    await this.waitForTime(1500);
  }

  async clickBackToList() {
    await this.page.getByRole('button', { name: L.backToListButton }).click();
    await this.waitForTime(1500);
  }

  // ── Detail / edit page ─────────────────────────────────────────────────

  async verifyEditFormPrefilled(row: FeeRuleRow) {
    await this.page.waitForURL(/\/platform-fee-rules\/\d+\?edit=true/, { timeout: this.timeout_large });
    // exact: the form card's "Platform Fee Rule Details" heading also matches
    await expect(this.page.getByRole('heading', { name: L.detailPageHeading, exact: true })).toBeVisible({ timeout: this.timeout_large });
    await expect(this.page.locator(L.feeLabelField)).toHaveValue(row.feeLabel, { timeout: this.timeout_large });
    await expect(this.page.locator(L.paymentMethodSelect).locator('option:checked')).toHaveText(row.paymentMethod);
    await expect(this.page.locator(L.feeTypeSelect).locator('option:checked')).toHaveText(new RegExp(row.feeType));
    // table shows "$10.00" / "100%", the input holds the raw number
    const amount = await this.page.locator(L.feeAmountField).inputValue();
    expect(parseFloat(amount)).toBe(parseFloat(row.feeAmount.replace(/[^0-9.]/g, '')));
    const [m, d, y] = row.effectiveDate.split('/');
    await expect(this.page.locator(L.effectiveDateField)).toHaveValue(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`);
  }

  async clickSaveChanges() {
    await this.page.getByRole('button', { name: L.saveChangesButton }).click();
    await this.waitForTime(1500);
  }

  async clickDetailAction(name: string) {
    await this.page.getByRole('button', { name }).click();
    await this.waitForTime(1500);
  }

  // ── Delete confirm dialog ──────────────────────────────────────────────

  deleteDialog() {
    return this.page.getByRole('dialog').filter({ hasText: L.deleteConfirmHeading });
  }

  async verifyDeleteDialog(feeLabel: string) {
    await expect(this.deleteDialog()).toBeVisible({ timeout: this.timeout_large });
    await expect(this.deleteDialog()).toContainText(L.deleteConfirmMessage(feeLabel));
  }

  async confirmDelete() {
    await this.deleteDialog().getByRole('button', { name: L.deleteConfirmButton, exact: true }).click();
    await this.waitForTime(1500);
  }

  async cancelDelete() {
    await this.deleteDialog().getByRole('button', { name: L.cancelButton, exact: true }).click();
    await this.waitForTime(1000);
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── API mocking ────────────────────────────────────────────────────────
  // Records every non-GET partner-fees call and answers it with a fake success, so no
  // real rule is created, changed or deleted. POST echoes the body back with an id.

  async interceptFeeWrites(): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(L.feesApiGlob, async route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      const data = request.method() === 'POST' ? { ...request.postDataJSON(), id: 999999 } : null;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data, error: null }) });
    });
    return writes;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }
}
