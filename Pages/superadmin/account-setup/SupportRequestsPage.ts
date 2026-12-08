import { Page, Locator, Request, expect } from '@playwright/test';
import { AccountSetupPage } from './AccountSetupPage';
import { AccountSetupLocators as Hub } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import { SupportRequestsLocators as L } from '../../../locators/superadmin/account-setup/SupportRequestsLocators';

export type SupportRequest = {
  supportRequestId: number; customerDisplayName: string; customerPrimaryEmail: string; customerCode: string;
  accountName: string; status: string; description: string; createdUtc: string; lastActivityUtc: string;
};

// /account-setup/support-requests
export class SupportRequestsPage extends AccountSetupPage {

  constructor(page: Page) {
    super(page);
  }

  // Since 2026-12-01 the Account and Status filters are ngbDropdown buttons (not <select>s):
  // .filter-field > label + [ngbDropdown] > button.dropdown-toggle (.filter-select-label shows the
  // current value) + .dropdown-menu > button.dropdown-item per option.
  supportFilter(label: 'Account' | 'Status'): Locator {
    return this.page.locator('.filter-field').filter({ has: this.page.locator('label', { hasText: new RegExp(`^\\s*${label}\\s*$`) }) });
  }

  private filterToggle(label: 'Account' | 'Status'): Locator {
    return this.supportFilter(label).locator('button.dropdown-toggle');
  }

  async getFilterSelected(label: 'Account' | 'Status'): Promise<string> {
    return (await this.filterToggle(label).innerText()).trim();
  }

  async getFilterOptions(label: 'Account' | 'Status'): Promise<string[]> {
    await this.filterToggle(label).click();
    const items = this.supportFilter(label).locator('.dropdown-menu.show .dropdown-item');
    await items.first().waitFor({ timeout: this.timeout_large });
    const options = (await items.allInnerTexts()).map(t => t.trim());
    await this.filterToggle(label).click();   // close it again
    await expect(this.supportFilter(label).locator('.dropdown-menu.show')).toHaveCount(0);
    return options;
  }

  async chooseFilter(label: 'Account' | 'Status', option: string) {
    await this.filterToggle(label).click();
    await this.supportFilter(label).locator('.dropdown-menu.show .dropdown-item').filter({ hasText: new RegExp(`^\\s*${option.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).click();
  }

  // Opens the sub-page and returns the requests the table first showed (newest status).
  async openSupportRequests(): Promise<SupportRequest[]> {
    const listed = this.page.waitForResponse(r => r.url().includes(L.supportRequestsApi) && /[?&]pageSize=10/.test(r.url()) && r.request().method() === 'GET', { timeout: this.timeout_large });
    await this.openCard(Hub.cards[3]);
    return (await (await listed).json()).data.items as SupportRequest[];
  }

  // Changes the Status filter and returns the request URL and items it loaded.
  async filterSupportStatus(label: string): Promise<{ url: string; items: SupportRequest[]; totalCount: number }> {
    const response = this.page.waitForResponse(r => r.url().includes(L.supportRequestsApi) && /[?&]pageSize=10/.test(r.url()) && r.request().method() === 'GET', { timeout: this.timeout_large });
    await this.chooseFilter('Status', label);
    const r = await response;
    const data = (await r.json()).data;
    await this.waitForTime(800);
    return { url: r.url(), items: data.items, totalCount: data.totalCount };
  }

  supportRows(): Locator {
    return this.page.locator('.page-wrapper table tbody tr');
  }

  async getSupportRows(): Promise<{ customer: string; account: string; description: string; status: string; created: string; lastActivity: string }[]> {
    const rows = this.supportRows();
    const result = [];
    for (let i = 0; i < await rows.count(); i++) {
      // The customer cell can also hold an unread-chat dot and count badge (on this page since
      // 2026-12-01, e.g. "Nauman 1 email"); read each cell without them.
      // Join the cell's text pieces with spaces (name and email sit in separate elements).
      // Only the customer (first) cell's badge is the unread count; Status is a .badge too, so keep it.
      const c = (await rows.nth(i).locator('td').evaluateAll(tds => tds.map((td, index) => {
        const parts: string[] = [];
        const walker = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (index !== 0 || !(n.parentElement?.closest('.badge, .unread-dot'))) parts.push(n.textContent ?? '');
        }
        return parts.join(' ');
      }))).map(t => t.replace(/\s+/g, ' ').trim());
      if (c.length < 6) continue;
      result.push({ customer: c[0], account: c[1], description: c[2], status: c[3], created: c[4], lastActivity: c[5] });
    }
    return result;
  }

  supportRowFor(description: string): Locator {
    // Whole cell, not a substring: "test" would also match the TestCustomer email in another row.
    const exact = new RegExp(`^\\s*${description.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}\\s*$`);
    return this.supportRows().filter({ has: this.page.locator('td', { hasText: exact }) }).first();
  }

  async openSupportRowMenu(description: string): Promise<string[]> {
    // Not by accessible name: on a new (unviewed) ticket the button holds a dot labelled
    // "New ticket", which becomes its name instead of "More actions" (found 2026-11-23).
    await this.supportRowFor(description).locator(L.rowActionsButton).click();
    const items = this.page.locator('.dropdown-menu.show .dropdown-item');
    await items.first().waitFor({ state: 'visible', timeout: this.timeout_large });
    return (await items.allInnerTexts()).map(t => t.trim());
  }

  async clickSupportAction(description: string, action: string) {
    await this.openSupportRowMenu(description);
    await this.page.locator('.dropdown-menu.show .dropdown-item', { hasText: action }).first().click();
  }

  supportModal(): Locator {
    return this.page.locator('.modal.show').last();
  }

  async verifySupportModalTitle(title: string) {
    await expect(this.supportModal().locator('.modal-title')).toHaveText(title, { timeout: this.timeout_large });
  }

  // ── Real writes (cross-portal specs only) ────────────────────────────────

  // Manage › pick the status › Save. Resolves once the PUT succeeded and the toast showed.
  async changeStatus(description: string, statusLabel: string) {
    await this.clickSupportAction(description, 'Manage');
    await this.verifySupportModalTitle(L.manageModalTitle);
    await this.supportModal().locator('select').selectOption({ label: statusLabel });
    await this.expectWrite('PUT', /\/support-requests\/\d+$/, () => this.supportModal().getByRole('button', { name: 'Save', exact: true }).click());
    await this.verifyToastContains(L.updatedToast);
    await expect(this.page.locator('.modal.show')).toHaveCount(0, { timeout: this.timeout_large });
  }

  // Row menu › Assign to System Admin (posts straight away, no confirm).
  async assignToSystemAdmin(description: string) {
    await this.expectWrite('POST', /\/assign-to-system-admin$/, () => this.clickSupportAction(description, 'Assign to System Admin'));
    await this.verifyToastContains(L.assignedToSystemAdminToast);
  }

  // Runs `action` and fails with the server's error unless the matching write succeeded.
  protected async expectWrite(method: string, path: RegExp, action: () => Promise<void>) {
    const write = this.page.waitForResponse(r => r.request().method() === method && path.test(new URL(r.url()).pathname), { timeout: this.timeout_large });
    await action();
    const response = await write;
    if (!response.ok()) throw new Error(`${method} ${new URL(response.url()).pathname} -> ${response.status()}: ${(await response.text()).slice(0, 500)}`);
  }

  // Mocks every non-GET call under /support-requests/**. Opening Manage/Chat already POSTs
  // "viewed" / "chats/read", and Assign to System Admin posts with no confirm, so every
  // support test must run with this.
  async interceptSupportWrites(): Promise<Request[]> {
    return this.interceptWrites(L.writeGlob);
  }

  async getSelectOptions(select: Locator): Promise<string[]> {
    return (await select.locator('option').allInnerTexts()).map(t => t.trim());
  }

  async getSelectedOption(select: Locator): Promise<string> {
    return (await select.locator('option:checked').innerText()).trim();
  }
}
