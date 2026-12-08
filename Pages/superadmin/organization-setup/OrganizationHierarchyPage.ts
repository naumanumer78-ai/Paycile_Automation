import { Locator, Page, Request, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { OrganizationHierarchyLocators as L } from '../../../locators/superadmin/organization-setup/OrganizationHierarchyLocators';
import config from '../../../config';

export class OrganizationHierarchyPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  async navigateByUrl() {
    await this.navigateTo(config.superadminPortalUrl + L.pageUrl);
    await this.page.getByRole('button', { name: L.moreActionsButton }).first()
      .waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async verifyPageLoaded() {
    await expect(this.page.getByRole('heading', { name: L.pageHeading }).first()).toBeVisible({ timeout: this.timeout_large });
    await expect(this.page.getByText(L.description)).toBeVisible();
    const viewMode = this.page.getByRole('group', { name: L.viewModeGroup });
    await expect(viewMode.getByRole('button', { name: L.listViewButton })).toBeVisible();
    await expect(viewMode.getByRole('button', { name: L.chartViewButton })).toBeVisible();
    await expect(this.page.getByPlaceholder(L.searchPlaceholder)).toBeVisible();
  }

  // ── Tree nodes ─────────────────────────────────────────────────────────

  // Innermost element holding both the node's name and its "More actions" button.
  node(name: string): Locator {
    return this.page.locator('div')
      .filter({ has: this.page.locator(L.nodeName).getByText(name, { exact: true }) })
      .filter({ has: this.page.getByRole('button', { name: L.moreActionsButton }) })
      .last();
  }

  nodeName(name: string): Locator {
    return this.page.locator(L.nodeName).getByText(name, { exact: true });
  }

  async verifyNodeBadge(name: string, badge: string) {
    await expect(this.node(name)).toContainText(badge);
  }

  // The first button on a container row is its unnamed expand/collapse chevron.
  async toggleNode(name: string) {
    await this.node(name).locator('button').first().click();
    await this.waitForTime(800);
  }

  visibleMoreActionsButtons(): Locator {
    return this.page.getByRole('button', { name: L.moreActionsButton });
  }

  async search(term: string) {
    await this.page.getByPlaceholder(L.searchPlaceholder).fill(term);
    await this.waitForTime(1000);
  }

  async clearSearch() {
    await this.page.getByRole('button', { name: L.clearSearchButton }).click();
    await this.waitForTime(1000);
  }

  async switchView(view: string) {
    await this.page.getByRole('group', { name: L.viewModeGroup }).getByRole('button', { name: view }).click();
    await this.waitForTime(1000);
  }

  // ── More actions menu ──────────────────────────────────────────────────

  async openMenu(name: string) {
    await this.node(name).getByRole('button', { name: L.moreActionsButton }).click();
    await this.page.locator(L.menuItem).first().waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async getMenuItems(): Promise<{ text: string; disabled: boolean }[]> {
    return this.page.locator(L.menuItem).evaluateAll(els => els.map(e => ({
      text: (e.textContent ?? '').trim(),
      disabled: (e as HTMLButtonElement).disabled || e.classList.contains('disabled'),
    })));
  }

  async chooseMenuItem(name: string, item: string) {
    await this.openMenu(name);
    await this.page.locator(L.menuItem).getByText(item, { exact: true }).click();
    await this.waitForTime(1000);
  }

  // ── Modals ─────────────────────────────────────────────────────────────

  dialog(): Locator {
    return this.page.getByRole('dialog');
  }

  async openAddModal(parent: string) {
    await this.node(parent).getByRole('button', { name: L.addChildButton }).click();
    await expect(this.dialog().getByRole('heading', { name: L.addModalHeading(parent) })).toBeVisible({ timeout: this.timeout_large });
  }

  async selectAccountType(type: string) {
    await this.dialog().getByText(type, { exact: true }).click();
  }

  async fillAccountForm(values: { name?: string; code?: string; levelName?: string }) {
    if (values.name !== undefined) await this.dialog().locator(L.nameField).fill(values.name);
    if (values.code !== undefined) await this.dialog().locator(L.codeField).fill(values.code);
    if (values.levelName !== undefined) await this.dialog().locator(L.levelLabelField).fill(values.levelName);
  }

  async clickDialogButton(name: string) {
    await this.dialog().getByRole('button', { name, exact: true }).click();
    await this.waitForTime(1500);
  }

  async verifyDialogClosed() {
    await expect(this.dialog()).toHaveCount(0, { timeout: this.timeout_large });
  }

  async getMoveParentOptions(): Promise<string[]> {
    return (await this.dialog().locator('select option').allInnerTexts()).map(o => o.trim());
  }

  async selectMoveParent(label: string) {
    await this.dialog().locator('select').selectOption({ label });
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── API mocking ────────────────────────────────────────────────────────
  // Records every non-GET /accounts call and answers it with a fake success, so no real
  // account is created, edited, moved, re-statused or deleted. Set status fires its PATCH
  // with no confirmation, so it must never be clicked without this.

  async interceptAccountWrites(): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(L.accountsApiGlob, async route => {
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
