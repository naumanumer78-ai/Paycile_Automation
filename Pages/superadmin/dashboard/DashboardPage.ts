import { Page, Locator, Response, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { SuperAdminDashboardLocators as L } from '../../../locators/superadmin/dashboard/DashboardLocators';
import config from '../../../config';

export interface DashboardMetrics {
  accountId: number;
  accountName: string;
  isOrganizationRoot: boolean;
  totalCustomers: number;
  newCustomers: number;
  activeContracts: number;
  revenue: number;
  settlementRatePercent: number | null;
  overdueInvoiceCount: number;
  overdueInvoiceAmount: number;
  overdueInvoiceAging: { label: string; count: number; amount: number }[];
  failedPaymentRatePercent: number | null;
  paymentTrend: { date: string; amount: number; count: number }[];
  recentPayments: { paymentId: number; paymentDateUtc: string; customerName: string; amount: number; status: string }[];
  topAccountsByRevenue: { accountId: number; accountName: string; amount: number }[];
  [key: string]: unknown;
}

export interface TreeAccount { accountId: number; name: string; depth: number; accountType: string }

export class SuperAdminDashboardPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Org context (used by every superadmin spec) ────────────────────────────────────────

  async switchToOrganization(orgName: string) {
    // Org context is sticky across navigation for the rest of the session, so if a
    // previous test already switched into this org, the header trigger already shows it.
    // Wait for the header to render first: isVisible() doesn't wait, so straight after a
    // fresh page load (e.g. right after the login fixture) the check returned false (2026-10-29).
    const currentOrgTrigger = this.page.locator(L.orgSwitcherTenantName).first();
    const alreadyInOrgContext = await currentOrgTrigger.waitFor({ state: 'visible', timeout: 30000 }).then(() => true, () => false);
    if (alreadyInOrgContext) {
      const currentOrgName = (await currentOrgTrigger.textContent())?.trim();
      if (currentOrgName === orgName) {
        return;
      }
    }

    // The "Switch Organization" header dropdown only renders when 2+ orgs are available; with
    // one org the header collapses to a static span (project memory
    // "org-switcher-single-tenant-collapse"), so fall back to the legacy dashboard card then.
    const orgSwitcherTrigger = this.page.locator(L.orgSwitcherTrigger);
    const dropdownAvailable = await orgSwitcherTrigger.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);

    if (dropdownAvailable) {
      await orgSwitcherTrigger.click();
      const orgOption = this.page.locator(L.orgSwitcherDropdownItem, { hasText: orgName });
      await orgOption.waitFor({ state: 'visible', timeout: this.timeout_large });
      await orgOption.click();
    } else {
      await this.navigateTo(config.superadminPortalUrl + L.pageUrl);
      const card = this.page.locator(L.tenantCard).filter({ hasText: orgName });
      await card.waitFor({ state: 'visible', timeout: this.timeout_large });
      await card.getByRole('button', { name: L.tenantCardViewButton }).click();
    }
    await this.waitForTime(3000);
  }

  // Scoped to a.sidebar-link: on the page the breadcrumb renders its own "Organization Setup" link.
  async navigateToOrganizationSetup() {
    const sidebarLink = this.page.locator('a.sidebar-link').filter({ hasText: L.organizationSetupLink });
    await sidebarLink.waitFor({ state: 'visible', timeout: this.timeout_large });
    await sidebarLink.click();
    await this.waitForTime(2000);
  }

  // ── Dashboard (metrics) ────────────────────────────────────────────────────────────────

  // Loads /dashboard in the current org context and returns the metrics it was rendered from.
  async open(): Promise<DashboardMetrics> {
    const response = this.waitForMetrics();
    await this.page.goto(config.superadminPortalUrl + L.pageUrl, { waitUntil: 'domcontentloaded', timeout: this.timeout_large });
    const metrics = await this.metricsOf(await response);
    await expect(this.metricCards()).toHaveCount(4, { timeout: this.timeout_large });
    await this.waitForTime(1000);
    return metrics;
  }

  waitForMetrics(): Promise<Response> {
    return this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.metricsApi) && r.request().method() === 'GET', { timeout: this.timeout_large });
  }

  async metricsOf(response: Response): Promise<DashboardMetrics> {
    return (await response.json()).data as DashboardMetrics;
  }

  // Answers the metrics call with `edit(liveMetrics)` (live response fetched, then changed).
  async mockMetrics(edit: (m: DashboardMetrics) => DashboardMetrics) {
    await this.page.route(`**${L.metricsApi}**`, async route => {
      const live = await route.fetch();
      const body = await live.json();
      body.data = edit(body.data);
      await route.fulfill({ response: live, json: body });
    });
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  headerCard(): Locator {
    return this.page.locator(L.orgHeaderCard);
  }

  accountSelect(): Locator {
    return this.headerCard().locator('select').nth(0);
  }

  lookbackSelect(): Locator {
    return this.headerCard().locator('select').nth(1);
  }

  async getOptionTexts(select: Locator): Promise<string[]> {
    return (await select.locator('option').allTextContents()).map(t => t.replace(/\s+$/g, '').replace(/^\s+/, ''));
  }

  async getSelectedOptionText(select: Locator): Promise<string> {
    return (await select.locator('option:checked').textContent())?.trim() ?? '';
  }

  // Picks an option and returns the metrics call it triggers.
  async selectAndWait(select: Locator, option: { label?: string; index?: number }): Promise<{ url: URL; metrics: DashboardMetrics }> {
    const response = this.waitForMetrics();
    await select.selectOption(option);
    const r = await response;
    const metrics = await this.metricsOf(r);
    await this.waitForTime(1500);
    return { url: new URL(r.url()), metrics };
  }

  dateInputs(): Locator {
    return this.headerCard().locator('input[type="date"]');
  }

  applyButton(): Locator {
    return this.headerCard().getByRole('button', { name: L.applyButton });
  }

  metricCards(): Locator {
    return this.page.locator(L.metricCard);
  }

  // Each metric card as its non-empty lines: [label, value, caption?]
  async getMetricCards(): Promise<string[][]> {
    const texts = await this.metricCards().allInnerTexts();
    return texts.map(t => t.split('\n').map(s => s.trim()).filter(Boolean));
  }

  async getAlertCards(): Promise<string[][]> {
    const texts = await this.page.locator(L.alertCard).allInnerTexts();
    return texts.map(t => t.split('\n').map(s => s.trim()).filter(Boolean));
  }

  // The card whose header title starts with `title`.
  card(title: string): Locator {
    return this.page.locator('.card').filter({ has: this.page.locator(L.cardTitle, { hasText: title }) }).last();
  }

  async getCardTitles(): Promise<string[]> {
    return (await this.page.locator(L.cardTitle).allInnerTexts()).map(t => t.trim());
  }

  // Body lines of a card (title excluded).
  async getCardLines(title: string): Promise<string[]> {
    const body = this.card(title).locator('.card-body').first();
    return (await body.innerText()).split('\n').map(s => s.trim()).filter(Boolean);
  }

  async getRecentPaymentRows(): Promise<string[][]> {
    const rows = this.card(L.recentPaymentsTitle).locator('tbody tr');
    const result: string[][] = [];
    for (const row of await rows.all()) {
      result.push((await row.locator('td').allInnerTexts()).map(t => t.trim()));
    }
    return result;
  }
}
