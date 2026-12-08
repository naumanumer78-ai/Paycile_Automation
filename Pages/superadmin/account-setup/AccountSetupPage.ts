import { Page, Locator, Request, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { AccountSetupLocators as L } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import config from '../../../config';

export type SetupCard = (typeof L.cards)[number];

type TreeNode = { accountId: number; name: string; accountType: string; children: TreeNode[] };
export type ContainerAccount = { accountId: number; name: string; path: string };

// The Account Setup hub plus the helpers its four sub-pages share. Each sub-page has its own
// page object in this folder that extends this class.
export class AccountSetupPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already under /account-setup is a no-op (same SPA state-bleed
  // pattern as the report pages), so leave via Dashboard first to get a fresh hub.

  async openHub() {
    // A modal left open by the previous test (shared page) puts a backdrop over the sidebar.
    const openModal = this.page.locator('.modal.show');
    if (await openModal.count()) {
      await this.page.keyboard.press('Escape');
      await openModal.first().waitFor({ state: 'hidden', timeout: 10000 }).catch(async () => {
        await openModal.last().getByRole('button', { name: /cancel|close/i }).first().click();
      });
      await expect(this.page.locator('.modal.show')).toHaveCount(0, { timeout: this.timeout_large });
    }
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname.startsWith(L.pageUrl)) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.card(L.cards[0].name).waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  async openByUrl(path: string) {
    await this.page.goto(config.superadminPortalUrl + path, { waitUntil: 'domcontentloaded', timeout: this.timeout_large });
  }

  card(name: string): Locator {
    return this.page.getByRole('button', { name: L.cardAriaLabelFor(name), exact: true });
  }

  async openCard(card: SetupCard) {
    await this.card(card.name).click();
    await this.page.waitForURL(`**${card.url}`, { timeout: this.timeout_large });
    await expect(this.page.locator(L.pageTitle)).toHaveText(card.pageTitle, { timeout: this.timeout_large });
  }

  // ── Hub layout ───────────────────────────────────────────────────────────

  async verifyHubLayout(org: string) {
    await expect(this.page.locator(L.pageTitle)).toHaveText(L.heading);
    await this.verifyBreadcrumb([L.breadcrumbHome, L.heading]);
    await expect(this.page.locator(L.bannerHeading)).toHaveText(L.bannerTitleFor(org));
    await expect(this.page.getByText(L.bannerSubtitle)).toBeVisible();
  }

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts();
    // Each non-first item starts with a chevron icon glyph; keep only the label text.
    return items.map(t => t.replace(/[^\x20-\x7E›]/g, '').trim());
  }

  async verifyBreadcrumb(expected: string[]) {
    await expect.poll(() => this.getBreadcrumbItems(), { timeout: this.timeout_large }).toEqual(expected);
  }

  // Since 2026-12-01 the Support Requests heading also holds an unread-count badge ("Support Requests\n3");
  // keep only the title.
  private static cardTitle(text: string): string {
    return text.split('\n')[0].trim();
  }

  async getCardDetails(name: string): Promise<{ heading: string; description: string; configure: string; badge: string }> {
    const card = this.card(name);
    return {
      heading: AccountSetupPage.cardTitle(await card.locator('h5').innerText()),
      description: (await card.locator('p.card-text').innerText()).trim(),
      configure: (await card.locator('small').innerText()).trim(),
      badge: (await card.locator('.badge').innerText()).trim(),
    };
  }

  async getCardNames(): Promise<string[]> {
    return (await this.page.locator(`${L.setupCard} h5`).allInnerTexts()).map(t => AccountSetupPage.cardTitle(t));
  }

  // ── Account tree (for sub-page expectations) ─────────────────────────────

  // Triggers the navigation passed in and returns the /accounts/tree response it caused.
  async captureTree(navigate: () => Promise<void>): Promise<TreeNode[]> {
    const response = this.page.waitForResponse(r => r.url().includes(L.treeApi) && r.request().method() === 'GET', { timeout: this.timeout_large });
    await navigate();
    return (await (await response).json()).data as TreeNode[];
  }

  static containerAccounts(tree: TreeNode[]): ContainerAccount[] {
    const result: ContainerAccount[] = [];
    const walk = (nodes: TreeNode[], ancestors: string[]) => {
      for (const n of nodes) {
        const path = [...ancestors, n.name];
        if (n.accountType === 'Container') result.push({ accountId: n.accountId, name: n.name, path: path.join(' › ') });
        walk(n.children || [], path);
      }
    };
    walk(tree, []);
    return result;
  }

  // ── Account dropdown (Account Information + Announcements) ───────────────

  accountTreeToggle(index: 0 | 1): Locator {
    return this.page.locator(L.accountTreeToggle).nth(index);
  }

  async getDropdownOptions(index: 0 | 1): Promise<string[]> {
    await this.accountTreeToggle(index).click();
    const items = this.page.locator(L.openDropdownItem);
    await items.first().waitFor({ state: 'visible', timeout: this.timeout_large });
    const texts = (await items.allInnerTexts()).map(t => t.trim());
    await this.page.keyboard.press('Escape');
    return texts;
  }

  protected async pickFromDropdown(index: 0 | 1, name: string) {
    await this.accountTreeToggle(index).click();
    await this.page.locator(L.openDropdownItem, { hasText: new RegExp(`^\\s*${escapeRegExp(name)}\\s*$`) }).first().click();
  }

  // ── Shared helpers ───────────────────────────────────────────────────────

  async verifyToastContains(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // textContent, not innerText: the headers are upper-cased by CSS.
  async getTableHeaders(): Promise<string[]> {
    return (await this.page.locator('table thead th').allTextContents()).map(t => t.trim());
  }

  // Records every non-GET call matching the glob and answers it with a fake success.
  protected async interceptWrites(glob: string): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(glob, async route => {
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

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
