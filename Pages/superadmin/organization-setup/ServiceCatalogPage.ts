import { Locator, Page, Request, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { ServiceCatalogLocators as L } from '../../../locators/superadmin/organization-setup/ServiceCatalogLocators';
import config from '../../../config';

export type ServiceRow = { code: string; name: string; billingType: string; unitOfMeasure: string; status: string };

export class ServiceCatalogPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  async navigateByUrl() {
    await this.navigateTo(config.superadminPortalUrl + L.pageUrl);
    await this.rows().first().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async verifyPageLoaded() {
    await expect(this.page.getByRole('heading', { name: L.cardHeading })).toBeVisible({ timeout: this.timeout_large });
    await expect(this.page.getByText(L.descriptionStart)).toBeVisible();
    await expect(this.page.getByPlaceholder(L.searchPlaceholder)).toBeVisible();
    await expect(this.page.getByRole('button', { name: L.addFromCatalogButton })).toBeVisible();
    await expect(this.page.getByRole('button', { name: L.addServiceButton, exact: true })).toBeVisible();
    for (const header of L.tableColumnHeaders) {
      await expect(this.page.getByRole('columnheader', { name: header, exact: true })).toBeVisible();
    }
  }

  // ── Table ──────────────────────────────────────────────────────────────

  rows(): Locator {
    return this.page.locator('table tbody tr');
  }

  row(code: string): Locator {
    return this.rows().filter({ has: this.page.getByRole('cell', { name: code, exact: true }) });
  }

  async getRowSummary(row: Locator): Promise<ServiceRow> {
    const cells = row.locator('td');
    const text = async (i: number) => ((await cells.nth(i).textContent()) ?? '').replace(/\s+/g, ' ').trim();
    return {
      code: await text(L.col.code),
      name: await text(L.col.name),
      billingType: await text(L.col.billingType),
      unitOfMeasure: await text(L.col.unitOfMeasure),
      status: await text(L.col.status),
    };
  }

  async getAllCodes(): Promise<string[]> {
    return this.rows().evaluateAll(rs => rs.map(r => (r.querySelector('td')?.textContent ?? '').trim()));
  }

  async search(term: string) {
    await this.page.getByPlaceholder(L.searchPlaceholder).fill(term);
    await this.waitForTime(1000);
  }

  async openRowMenu(row: Locator) {
    await row.getByRole('button', { name: L.moreActionsButton }).click();
    await this.page.locator(L.menuItem).first().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async getMenuItems(): Promise<string[]> {
    return (await this.page.locator(L.menuItem).allInnerTexts()).map(t => t.trim());
  }

  async chooseRowAction(row: Locator, item: string) {
    await this.openRowMenu(row);
    await this.page.locator(L.menuItem).getByText(item, { exact: true }).click();
    await this.waitForTime(1000);
  }

  // ── Modals ─────────────────────────────────────────────────────────────

  dialog(): Locator {
    return this.page.getByRole('dialog');
  }

  async openAddServiceModal() {
    await this.page.getByRole('button', { name: L.addServiceButton, exact: true }).click();
    await expect(this.dialog().getByRole('heading', { name: L.addModalHeading, exact: true })).toBeVisible({ timeout: this.timeout_large });
  }

  async fillServiceForm(values: { code?: string; name?: string; description?: string; billingType?: string; unitOfMeasure?: string }) {
    const d = this.dialog();
    if (values.code !== undefined) await d.locator(L.codeField).fill(values.code);
    if (values.name !== undefined) await d.locator(L.nameField).fill(values.name);
    if (values.description !== undefined) await d.locator(L.descriptionField).fill(values.description);
    if (values.billingType !== undefined) await d.locator(L.billingTypeSelect).selectOption({ label: values.billingType });
    if (values.unitOfMeasure !== undefined) await d.locator(L.unitOfMeasureField).fill(values.unitOfMeasure);
  }

  async clickDialogButton(name: string | RegExp) {
    await this.dialog().getByRole('button', { name, exact: typeof name === 'string' }).click();
    await this.waitForTime(1500);
  }

  async verifyDialogClosed() {
    await expect(this.dialog()).toHaveCount(0, { timeout: this.timeout_large });
  }

  async openCatalogModal() {
    await this.page.getByRole('button', { name: L.addFromCatalogButton }).click();
    await expect(this.dialog().getByRole('heading', { name: L.catalogModalHeading })).toBeVisible({ timeout: this.timeout_large });
    await this.dialog().getByRole('checkbox').first().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  catalogCheckboxes(): Locator {
    return this.dialog().getByRole('checkbox');
  }

  catalogAddButton(): Locator {
    return this.dialog().getByRole('button', { name: L.catalogAddButton });
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── API mocking ────────────────────────────────────────────────────────
  // Records every non-GET /service-definitions call and answers it with a fake success,
  // so no real service is created, edited, deactivated or deleted. Deactivate fires its
  // PUT with no confirmation, so it must never be clicked without this.

  async interceptServiceWrites(): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(L.servicesApiGlob, async route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: null, error: null }) });
    });
    return writes;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }
}
