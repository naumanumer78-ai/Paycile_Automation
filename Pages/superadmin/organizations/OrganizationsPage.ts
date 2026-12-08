import { Page, Request, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { OrganizationsLocators } from '../../../locators/superadmin/organizations/OrganizationsLocators';
import config from '../../../config';

export class OrganizationsPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // Always enter through the sidebar link: a hard load of /tenants renders the page with an
  // empty heading and breadcrumb (they're only filled in by in-app navigation; PSOR034).
  // Hard gotos use domcontentloaded - "load" never fires within 30 s on this SPA.

  async openOrganizationsList() {
    await this.page.locator('aside').getByRole('link', { name: 'Organizations', exact: true }).click();
    await this.waitForListLoaded();
  }

  // Waits on the table, not the heading, so it also works after a hard load.
  async waitForListLoaded() {
    await this.page.getByPlaceholder(OrganizationsLocators.searchPlaceholder).waitFor({ state: 'visible', timeout: this.timeout_large });
    await this.rows().first().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async openAddOrganizationForm() {
    await this.openOrganizationsList();
    await this.clickOnButton(OrganizationsLocators.addOrganizationButton);
    await this.page.locator(OrganizationsLocators.orgNameInput).waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async openByUrl(path: string) {
    await this.page.goto(config.superadminPortalUrl + path, { waitUntil: 'domcontentloaded', timeout: this.timeout_large });
    await this.waitForTime(5000);
  }

  // ── List page ────────────────────────────────────────────────────────────

  rows() {
    return this.page.locator(OrganizationsLocators.tableRows);
  }

  rowFor(orgName: string) {
    return this.rows().filter({ has: this.page.locator('.fw-medium', { hasText: new RegExp(`^\\s*${escapeRegExp(orgName)}\\s*$`) }) });
  }

  async verifyListPageLayout() {
    await expect(this.page.getByRole('heading', { name: OrganizationsLocators.pageHeading, exact: true })).toBeVisible({ timeout: this.timeout_large });
    const breadcrumb = this.page.locator(OrganizationsLocators.breadcrumbNav);
    await expect(breadcrumb.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(breadcrumb).toContainText(OrganizationsLocators.pageHeading);
    await expect(this.page.getByText(OrganizationsLocators.totalOrganizationsLabel, { exact: true })).toBeVisible();
    await expect(this.page.getByText(OrganizationsLocators.activeOrganizationsLabel, { exact: true })).toBeVisible();
    await expect(this.page.getByPlaceholder(OrganizationsLocators.searchPlaceholder)).toBeVisible();
    await expect(this.page.getByRole('button', { name: OrganizationsLocators.exportButton })).toBeVisible();
    await expect(this.page.getByRole('button', { name: OrganizationsLocators.addOrganizationButton })).toBeVisible();
  }

  // Each stat card is <h4>{count}</h4><p>{label}</p>.
  async getStatCardValue(label: string): Promise<number> {
    const value = await this.page
      .locator(`xpath=//p[normalize-space(text())="${label}"]/preceding-sibling::h4`)
      .innerText();
    return parseInt(value.trim(), 10);
  }

  async getTableRowCount(): Promise<number> {
    return await this.rows().count();
  }

  async getEnabledRowCount(): Promise<number> {
    return await this.rows().filter({ has: this.page.locator('.badge', { hasText: OrganizationsLocators.activeStatus }) }).count();
  }

  async verifyTableColumnHeadersVisible() {
    for (const header of OrganizationsLocators.tableColumnHeaders) {
      await expect(this.page.getByRole('columnheader', { name: header, exact: true })).toBeVisible();
    }
  }

  async getRowDetails(orgName: string): Promise<{ avatar: string; name: string; idText: string; status: string }> {
    const row = this.rowFor(orgName);
    return {
      avatar: (await row.locator('.rounded-circle').innerText()).trim(),
      name: (await row.locator('.fw-medium').innerText()).trim(),
      idText: (await row.locator('small.text-muted').innerText()).trim(),
      status: (await row.locator('.badge').innerText()).trim(),
    };
  }

  async getOrganizationId(orgName: string): Promise<number> {
    const idText = (await this.rowFor(orgName).locator('small.text-muted').innerText()).trim();
    return parseInt(idText.replace(/\D/g, ''), 10);
  }

  async verifyRowActionsVisible(orgName: string) {
    const row = this.rowFor(orgName);
    for (const title of [OrganizationsLocators.editRowTitle, OrganizationsLocators.disableRowTitle, OrganizationsLocators.deleteRowTitle]) {
      await expect(row.getByTitle(title)).toBeVisible();
    }
  }

  async clickRowAction(orgName: string, title: string) {
    await this.rowFor(orgName).getByTitle(title).click();
    await this.waitForTime(2000);
  }

  async clickRow(orgName: string) {
    await this.rowFor(orgName).locator('.fw-medium').click();
    await this.page.getByRole('heading', { name: OrganizationsLocators.detailPageHeading }).waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  // ── Search ───────────────────────────────────────────────────────────────
  // The search box keeps its value across same-page navigation, so callers that need the
  // full list clear it explicitly instead of trusting navigation.

  async searchOrganizations(query: string) {
    await this.page.getByPlaceholder(OrganizationsLocators.searchPlaceholder).fill(query);
    await this.waitForTime(1000);
  }

  async clearSearch() {
    await this.searchOrganizations('');
  }

  async getVisibleOrgNames(): Promise<string[]> {
    const names = await this.rows().locator('.fw-medium').allInnerTexts();
    return names.map(n => n.trim());
  }

  async verifyNoResultsMessageVisible(query: string) {
    await this.waitForText(`No organizations found matching "${query}"`);
  }

  async clickExport() {
    await this.clickOnButton(OrganizationsLocators.exportButton);
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(OrganizationsLocators.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── Idempotent setup org ─────────────────────────────────────────────────
  // Organizations can't be cleaned up safely (Delete on a real org is irreversible), so the
  // automation org is created once and reused: if it already exists nothing is submitted.

  async ensureOrganizationExists(orgName: string, legalName: string): Promise<'created' | 'existing'> {
    await this.openOrganizationsList();
    await this.searchOrganizations(orgName);
    if (await this.rowFor(orgName).count()) {
      await this.clearSearch();
      return 'existing';
    }
    await this.clearSearch();
    await this.clickOnButton(OrganizationsLocators.addOrganizationButton);
    await this.page.locator(OrganizationsLocators.orgNameInput).waitFor({ state: 'visible', timeout: this.timeout_large });
    // Primary Email is required since 2026-12-01.
    await this.fillOrganizationForm({ name: orgName, legalName, industryType: OrganizationsLocators.defaultIndustryType, email: 'automation-qa-org@yopmail.com' });
    await this.clickCreateOrganization();
    await this.page.waitForURL(url => url.pathname.endsWith(OrganizationsLocators.pageUrl), { timeout: this.timeout_large });
    await this.waitForListLoaded();
    return 'created';
  }

  // ── Add / Edit form ──────────────────────────────────────────────────────

  async verifyAddFormLayout() {
    await expect(this.page.getByRole('heading', { name: OrganizationsLocators.addPageHeading, exact: true })).toBeVisible();
    for (const field of [OrganizationsLocators.orgNameInput, OrganizationsLocators.legalNameInput, OrganizationsLocators.industryTypeSelect,
      OrganizationsLocators.websiteUrlInput, OrganizationsLocators.primaryEmailInput, OrganizationsLocators.primaryPhoneInput]) {
      await expect(this.page.locator(field)).toBeVisible();
    }
    await expect(this.page.locator(OrganizationsLocators.organizationTypeSelect)).toBeVisible();
    expect(await this.getSelectedIndustryType()).toBe(OrganizationsLocators.defaultIndustryType);
    const options = (await this.page.locator(`${OrganizationsLocators.industryTypeSelect} option`).allInnerTexts()).map(o => o.trim());
    expect(options).toEqual(OrganizationsLocators.industryTypes);
    expect(await this.getSelectedOption(OrganizationsLocators.organizationTypeSelect)).toBe(OrganizationsLocators.defaultOrganizationType);
    const orgTypes = (await this.page.locator(`${OrganizationsLocators.organizationTypeSelect} option`).allInnerTexts()).map(o => o.trim());
    expect(orgTypes).toEqual(OrganizationsLocators.organizationTypes);
    await expect(this.page.getByRole('button', { name: OrganizationsLocators.cancelButton })).toBeVisible();
    await expect(this.page.getByRole('button', { name: OrganizationsLocators.backToOrganizationsButton })).toBeVisible();
  }

  // industryType / organizationType are the visible labels (e.g. "Energy & Fuel"), not the posted enum values.
  async fillOrganizationForm(data: { name?: string; legalName?: string; industryType?: string; organizationType?: string; websiteUrl?: string; email?: string; phone?: string }) {
    if (data.name !== undefined) await this.page.locator(OrganizationsLocators.orgNameInput).fill(data.name);
    if (data.legalName !== undefined) await this.page.locator(OrganizationsLocators.legalNameInput).fill(data.legalName);
    if (data.industryType !== undefined) await this.page.locator(OrganizationsLocators.industryTypeSelect).selectOption({ label: data.industryType });
    if (data.organizationType !== undefined) await this.page.locator(OrganizationsLocators.organizationTypeSelect).selectOption({ label: data.organizationType });
    if (data.websiteUrl !== undefined) await this.fillAndBlur(OrganizationsLocators.websiteUrlInput, data.websiteUrl);
    if (data.email !== undefined) await this.fillAndBlur(OrganizationsLocators.primaryEmailInput, data.email);
    if (data.phone !== undefined) await this.fillAndBlur(OrganizationsLocators.primaryPhoneInput, data.phone);
  }

  async fillAndBlur(selector: string, value: string) {
    const field = this.page.locator(selector);
    await field.fill(value);
    await field.blur();
    await this.waitForTime(300);
  }

  async getFieldValue(selector: string): Promise<string> {
    return await this.page.locator(selector).inputValue();
  }

  // The select uses Angular [ngValue], so its DOM value is "1: Property" - read the label instead.
  async getSelectedIndustryType(): Promise<string> {
    return this.getSelectedOption(OrganizationsLocators.industryTypeSelect);
  }

  async getSelectedOption(selector: string): Promise<string> {
    return await this.page.locator(selector).evaluate((s: HTMLSelectElement) => s.selectedOptions[0]?.text.trim() ?? '');
  }

  // ── Deactivate dialog (since 2026-12-01) ─────────────────────────────────

  deactivateDialog() {
    return this.page.getByRole('dialog').filter({ hasText: OrganizationsLocators.deactivateDialogTitle });
  }

  deactivateConfirmButton() {
    return this.deactivateDialog().getByRole('button', { name: OrganizationsLocators.deactivateButton, exact: true });
  }

  async fillDeactivateReason(reason: string) {
    await this.deactivateDialog().locator(OrganizationsLocators.deactivateReasonInput).fill(reason);
  }

  async getFieldErrors(): Promise<string[]> {
    return (await this.page.locator(OrganizationsLocators.fieldError).allInnerTexts()).map(t => t.trim()).filter(Boolean);
  }

  createButton() {
    return this.page.getByRole('button', { name: OrganizationsLocators.createOrganizationButton });
  }

  saveChangesButton() {
    return this.page.getByRole('button', { name: OrganizationsLocators.saveChangesButton });
  }

  async clickCreateOrganization() {
    await this.createButton().click();
  }

  async clickCancel() {
    await this.clickOnButton(OrganizationsLocators.cancelButton);
    await this.waitForTime(2000);
  }

  async clickBackToOrganizations() {
    await this.clickOnButton(OrganizationsLocators.backToOrganizationsButton);
    await this.waitForListLoaded();
  }

  // ── Detail page ──────────────────────────────────────────────────────────

  async getDetailValue(label: string): Promise<string> {
    // Read-only view renders "<label>" text followed by a <p> holding the value.
    const value = this.page.locator(`xpath=//*[normalize-space(text())="${label}"]/following-sibling::p[1]`).first();
    return (await value.innerText()).trim();
  }

  async verifyDetailActionsVisible() {
    for (const name of [OrganizationsLocators.editRowTitle, OrganizationsLocators.disableDetailButton, OrganizationsLocators.deleteRowTitle,
      OrganizationsLocators.organizationSetupButton, OrganizationsLocators.backToOrganizationsButton]) {
      await expect(this.page.getByRole('button', { name })).toBeVisible();
    }
  }

  // ── Delete dialog ────────────────────────────────────────────────────────

  deleteDialog() {
    return this.page.getByRole('dialog').filter({ hasText: OrganizationsLocators.deleteDialogHeading });
  }

  async cancelDeleteDialog() {
    await this.deleteDialog().getByRole('button', { name: OrganizationsLocators.cancelButton }).click();
    await expect(this.deleteDialog()).toBeHidden();
  }

  // ── Write interception ───────────────────────────────────────────────────
  // Records every non-GET call to the organizations/brandings API and answers it with a
  // fake success, so form tests can submit without touching real data.

  async interceptOrganizationWrites(): Promise<Request[]> {
    const writes: Request[] = [];
    const handler = async (route: any) => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      const data = /organizations$/.test(new URL(request.url()).pathname)
        ? { organizationId: 999999, organizationName: 'Mocked' }
        : null;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data, error: null }) });
    };
    await this.page.route('**/api/v1/tenants/organizations**', handler);
    await this.page.route(OrganizationsLocators.brandingsApi, handler);
    return writes;
  }

  async removeWriteInterception() {
    await this.page.unroute('**/api/v1/tenants/organizations**');
    await this.page.unroute(OrganizationsLocators.brandingsApi);
  }
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
