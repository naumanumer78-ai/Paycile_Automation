import { Page, Locator, Response, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { DashboardPage } from './DashboardPage';
import { DashboardLocators } from '../../../locators/client/dashboard/DashboardLocators';
import { SupportRequestLocators as L } from '../../../locators/client/dashboard/SupportRequestLocators';

export type CustomerSupportRow = { description: string; status: string; account: string; submitted: string };

// The dashboard's "Support Request" card: create a request and list "My Support Requests".
// Navigation (openDashboard / selectAllAccounts / selectAccount) stays in DashboardPage.
export class SupportRequestPage extends CommonSteps {
  private readonly dashboard: DashboardPage;

  constructor(page: Page) {
    super(page);
    this.dashboard = new DashboardPage(page);
  }

  // Same button as DashboardPage.supportRequestButton().
  supportRequestButton(): Locator {
    return this.dashboard.supportRequestButton();
  }

  // The card's own "View" button (scoped: other cards can have a View button too).
  viewButton(): Locator {
    return this.dashboard.section(DashboardLocators.supportRequestSection).getByRole('button', { name: L.viewButton, exact: true });
  }

  card(): Locator {
    return this.dashboard.section(DashboardLocators.supportRequestSection);
  }

  dialog(): Locator {
    return this.page.locator(L.dialog).last();
  }

  descriptionInput(): Locator {
    return this.dialog().locator(L.descriptionInput);
  }

  submitButton(): Locator {
    return this.dialog().getByRole('button', { name: L.submitButton });
  }

  async openCreateDialog() {
    await this.supportRequestButton().click();
    await expect(this.dialog().getByRole('heading', { name: L.createTitle })).toBeVisible({ timeout: this.timeout_large });
  }

  // REAL write: types the description, submits, and resolves with the POST response.
  async submitRequest(description: string): Promise<Response> {
    await this.descriptionInput().fill(description);
    const posted = this.page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith(L.api), { timeout: this.timeout_large });
    await this.submitButton().click();
    const response = await posted;
    if (!response.ok()) throw new Error(`POST ${L.api} -> ${response.status()}: ${(await response.text()).slice(0, 500)}`);
    await expect(this.page.locator(L.dialog)).toHaveCount(0, { timeout: this.timeout_large });
    return response;
  }

  // Opens "My Support Requests" and resolves with its rows once the list API answered.
  async openMyRequests(): Promise<CustomerSupportRow[]> {
    const listed = this.page.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname.endsWith(L.api), { timeout: this.timeout_large });
    await this.viewButton().click();
    await expect(this.dialog().getByRole('heading', { name: L.listTitle })).toBeVisible({ timeout: this.timeout_large });
    await listed;
    await this.waitForTime(500);
    return this.getMyRequestRows();
  }

  async getMyRequestRows(): Promise<CustomerSupportRow[]> {
    const rows: CustomerSupportRow[] = [];
    for (const row of await this.dialog().locator('tbody tr').all()) {
      const c = (await row.locator('td').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim());
      if (c.length >= 4) rows.push({ description: c[0], status: c[1], account: c[2], submitted: c[3] });
    }
    return rows;
  }

  async closeDialog() {
    // Two buttons are named "Close" (the X icon has aria-label "Close"); use the text button.
    await this.dialog().locator('button.btn-outline', { hasText: L.closeButton }).click();
    await expect(this.page.locator(L.dialog)).toHaveCount(0, { timeout: this.timeout_large });
  }
}
