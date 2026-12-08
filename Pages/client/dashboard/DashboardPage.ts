import { Page, Locator, expect, test } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { DashboardLocators } from '../../../locators/client/dashboard/DashboardLocators';
import config from '../../../config';

export class DashboardPage extends CommonSteps {
  constructor(page: Page) {
    super(page);
  }

  async waitForDashboardLoaded() {
    await this.waitForTime(3000);
  }

  async verifyDashboardVisible() {
    const currentUrl = this.page.url();
    expect(currentUrl).toContain('/dashboard');
  }

  async openDashboard() {
    await this.navigateTo(`${config.customerPortalUrl}${DashboardLocators.dashboardUrl}`);
    await this.waitForHeading(DashboardLocators.dashboardHeading);
    await this.waitForTime(2000);
  }

  // Since 2026-12-01 account-scoped pages (My Contracts, Account Ledger, Customer Information,
  // Payment Methods, Auto Payment) are guarded in All Accounts mode: opening their URL lands on
  // Home instead. Switches to All Accounts, opens `path` and returns the URL it ended on.
  async openUrlInAllAccountsMode(path: string): Promise<string> {
    await this.openDashboard();
    await this.selectAllAccounts();
    await this.navigateTo(`${config.customerPortalUrl}${path}`);
    await this.page.waitForURL(`**${DashboardLocators.dashboardUrl}**`, { timeout: this.timeout_large });
    await this.waitForHeading(DashboardLocators.dashboardHeading);
    return this.page.url();
  }

  // ── Header account switcher ─────────────────────────────────────────────

  private accountSwitcherToggle(): Locator {
    return this.page.locator(DashboardLocators.accountSwitcherToggle);
  }

  // Reads the label's title attribute: the visible text is truncated with "..." for long
  // account names (e.g. "child residential · TestCustomer@yopmail...").
  async getSelectedAccountLabel(): Promise<string> {
    return ((await this.page.locator(DashboardLocators.accountSwitcherLabel).getAttribute('title')) ?? '').trim();
  }

  async openAccountSwitcher() {
    await this.accountSwitcherToggle().click();
    await this.page.getByRole('searchbox', { name: DashboardLocators.accountSearchBox }).waitFor({ state: 'visible' });
  }

  // The selected account is sticky across page.goto() for the rest of the session (and
  // clicking Pay Now on an "All Accounts" row silently switches into that row's account),
  // so every test resets to "All Accounts" explicitly instead of trusting navigation.
  async selectAllAccounts() {
    if ((await this.getSelectedAccountLabel()) === DashboardLocators.allAccountsOption) {
      return;
    }
    await this.openAccountSwitcher();
    await this.page.locator(DashboardLocators.accountSwitcherItem)
      .filter({ hasText: DashboardLocators.allAccountsOption }).first().click();
    await expect(this.page.locator(DashboardLocators.accountSwitcherLabel)).toHaveAttribute('title', DashboardLocators.allAccountsOption);
    await this.waitForTime(2000);
  }

  // Matches on the item's full title attribute: visible names are truncated with "..."
  // and the same account name can appear more than once (e.g. "Nauman Umer Property"
  // owned by two different customers).
  // The first click occasionally doesn't take (seen 2026-10-26: label stayed "All Accounts"
  // and the account-scoped sidebar links never appeared), so confirm the label changed and
  // retry once before failing with a clear message.
  async selectAccount(accountTitle: string) {
    const label = this.page.locator(DashboardLocators.accountSwitcherLabel);
    for (let attempt = 1; attempt <= 2; attempt++) {
      await this.openAccountSwitcher();
      const item = this.page.locator(`${DashboardLocators.accountSwitcherItemName}[title="${accountTitle}"]`).first();
      await item.waitFor({ state: 'visible', timeout: 15000 });
      await item.click();
      try {
        await expect(label).toHaveAttribute('title', accountTitle, { timeout: 10000 });
        break;
      } catch (error) {
        if (attempt === 2) {
          throw new Error(`Account switcher did not switch to "${accountTitle}"`);
        }
        await this.page.keyboard.press('Escape');
      }
    }
    await this.waitForTime(3000);
  }

  async searchAccounts(text: string) {
    await this.openAccountSwitcher();
    await this.page.getByRole('searchbox', { name: DashboardLocators.accountSearchBox }).fill(text);
    await this.waitForTime(1000);
  }

  async getAccountSwitcherItemTitles(): Promise<string[]> {
    return this.page.locator(`${DashboardLocators.accountSwitcherList} ${DashboardLocators.accountSwitcherItemName}`)
      .evaluateAll(els => els.map(e => e.getAttribute('title') ?? ''));
  }

  // Every account in the header switcher except "All Accounts" (full titles), so specs can pick
  // their account at run time instead of hard-coding one customer's data. Leaves the list closed.
  async getAccountTitles(): Promise<string[]> {
    await this.openAccountSwitcher();
    const titles = await this.getAccountSwitcherItemTitles();
    await this.accountSwitcherToggle().click();
    await this.waitForTime(500);
    // Unique: the same title can be listed twice (e.g. two "Commercial · TestCustomer@..." accounts).
    return [...new Set(titles.map(t => t.trim()).filter(t => t && t !== DashboardLocators.allAccountsOption))];
  }

  // Runs `probe` once per account in the switcher (up to `max`) and returns its results, so a
  // spec can classify the logged-in customer's accounts (has data / empty / linked ...) at run
  // time. Specs cache the returned promise per worker so the scan runs once.
  // A probe takes ~15-40s per account (slower with parallel workers), so the test that runs the
  // scan gets 45s more per account (TestCustomer has 7 accounts; 30s was too little on 2026-11-18).
  async scanAccounts<T>(probe: (title: string) => Promise<T>, max = 10): Promise<T[]> {
    await this.openDashboard();
    await this.selectAllAccounts();
    const titles = (await this.getAccountTitles()).slice(0, max);
    test.info().setTimeout(test.info().timeout + titles.length * 45_000);
    const results: T[] = [];
    for (const title of titles) {
      results.push(await probe(title));
    }
    return results;
  }

  async verifyNoAccountsMatch(text: string) {
    await expect(this.page.getByText(`${DashboardLocators.noAccountsMatchText} "${text}"`)).toBeVisible();
  }

  async verifyAccountAddressLinkVisible() {
    const link = this.page.getByRole('banner').locator(DashboardLocators.accountAddressMapsLink);
    await expect(link).toBeVisible();
  }

  // ── Sidebar ─────────────────────────────────────────────────────────────

  async verifySidebarGreeting(email: string) {
    const sidebar = this.page.getByRole('complementary');
    await expect(sidebar.getByText(DashboardLocators.sidebarGreeting, { exact: true })).toBeVisible();
    await expect(sidebar.getByText(email, { exact: false })).toBeVisible();
  }

  async getSidebarLinkNames(): Promise<string[]> {
    const names = await this.page.getByRole('complementary').getByRole('link').allInnerTexts();
    // Strip the icon-font glyphs that prefix each link's text
    return names.map(n => n.replace(/[^\x20-\x7E]/g, '').trim()).filter(n => n.length > 0);
  }

  async navigateToMyAccount() {
    await this.clickOnLinkButton(DashboardLocators.myAccountNavLink);
    await this.waitingForURL(`**${DashboardLocators.myAccountUrl}**`);
  }

  async collapseSidebar() {
    await this.clickOnLinkButtonstrict(DashboardLocators.collapseSidebarLink);
    await this.waitForLinkButtonstrict(DashboardLocators.expandSidebarLink);
  }

  async expandSidebar() {
    await this.clickOnLinkButtonstrict(DashboardLocators.expandSidebarLink);
    await this.waitForLinkButtonstrict(DashboardLocators.collapseSidebarLink);
  }

  async navigateToInvoices() {
    await this.clickOnLinkButton(DashboardLocators.myInvoicesNavLink);
  }

  async navigateToPaymentMethods() {
    await this.clickOnLinkButton(DashboardLocators.paymentMethodsNavLink);
  }

  async navigateToChangePassword() {
    await this.clickOnLinkButton(DashboardLocators.changePasswordNavLink);
  }

  async navigateToMyUnits() {
    await this.clickOnLinkButton(DashboardLocators.myUnitsNavLink);
  }

  async navigateToPaymentDeduction() {
    await this.clickOnLinkButton(DashboardLocators.paymentDeductionNavLink);
  }

  // ── Header date ─────────────────────────────────────────────────────────

  async verifyTodaysDateVisible() {
    const today = new Date().toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    await this.waitForTextStrict(today);
  }

  // ── Announcements ───────────────────────────────────────────────────────

  announcementAlerts(): Locator {
    return this.page.getByRole('alert');
  }

  async closeFirstAnnouncement() {
    await this.announcementAlerts().first().getByRole('button', { name: DashboardLocators.closeButton }).click();
    await this.waitForTime(1000);
  }

  // DOM nesting around announcement boxes varies (confirmed live: sibling structure differs
  // between environments), so instead of matching a specific container this checks the
  // message renders above the "Make a Payment" section — i.e. in the top banner area.
  async isAnnouncementBannerVisible(message: string): Promise<boolean> {
    const messageLocator = this.page.getByText(message, { exact: false }).first();
    if (!(await messageLocator.isVisible().catch(() => false))) {
      return false;
    }
    const makePaymentLocator = this.page.getByText(DashboardLocators.makePaymentSection, { exact: false }).first();
    const [messageBox, makePaymentBox] = await Promise.all([
      messageLocator.boundingBox(),
      makePaymentLocator.boundingBox(),
    ]);
    if (!messageBox || !makePaymentBox) {
      return false;
    }
    return messageBox.y < makePaymentBox.y;
  }

  // ── Sections ────────────────────────────────────────────────────────────

  // Each dashboard card is the nearest ancestor of its h3 that also holds the card body
  // (a table or a button).
  section(heading: string): Locator {
    return this.page.locator(
      `xpath=//h3[normalize-space()="${heading}"]/ancestor::div[.//table or .//button][1]`);
  }

  async verifyTableColumns(sectionHeading: string, columns: string[]) {
    const section = this.section(sectionHeading);
    for (const column of columns) {
      await expect(section.getByRole('columnheader', { name: column, exact: true })).toBeVisible();
    }
  }

  makePaymentRows(): Locator {
    return this.section(DashboardLocators.makePaymentSection)
      .getByRole('row').filter({ has: this.page.getByRole('button', { name: DashboardLocators.payNowButton }) });
  }

  async getMakePaymentRowAccounts(): Promise<string[]> {
    return (await this.makePaymentRows().locator('td:first-child').allInnerTexts()).map(t => t.trim());
  }

  // [invoice number, amount due] per row, e.g. ["000020", "$150.00"]
  async getMakePaymentInvoices(): Promise<[string, string][]> {
    const result: [string, string][] = [];
    for (const row of await this.makePaymentRows().all()) {
      const number = (await row.locator('td').nth(1).innerText()).match(/#\s*(\d+)/)?.[1] ?? '';
      const amount = (await row.locator('td').nth(3).innerText()).trim();
      result.push([number, amount]);
    }
    return result;
  }

  async verifyMakePaymentEmptyState() {
    await expect(this.section(DashboardLocators.makePaymentSection)
      .getByText(DashboardLocators.noOutstandingPaymentsText)).toBeVisible();
  }

  async clickPayNow() {
    await this.waitForButton(DashboardLocators.payNowButton);
    await this.page.getByRole('button', { name: DashboardLocators.payNowButton }).first().click();
  }

  async verifyAutopaySelectAccountMessage() {
    await this.waitForText(DashboardLocators.selectAccountForAutopayText);
  }

  async clickSetUpAutopay() {
    await this.waitForButton(DashboardLocators.setUpAutopayButton);
    await this.clickOnButton(DashboardLocators.setUpAutopayButton);
  }

  async openInsuranceLearnMore() {
    await this.clickOnButton(DashboardLocators.learnMoreButton);
    await expect(this.page.getByRole('dialog', { name: DashboardLocators.insuranceDialogTitle })).toBeVisible();
  }

  async closeInsuranceDialog() {
    await this.clickOnButton(DashboardLocators.insuranceDialogGotItButton);
    await expect(this.page.getByRole('dialog', { name: DashboardLocators.insuranceDialogTitle })).toBeHidden();
  }

  supportRequestButton(): Locator {
    return this.page.getByRole('button', { name: DashboardLocators.supportRequestButton, exact: true });
  }

  purchaseInsuranceButton(): Locator {
    return this.page.getByRole('button', { name: DashboardLocators.purchaseInsuranceButton, exact: true });
  }

  async verifyPropertyInfoVisible() {
    await this.waitForText(DashboardLocators.propertyAddressLink);
  }

  async verifyMakePaymentSectionVisible() {
    await this.waitForText(DashboardLocators.makePaymentSection);
  }

  async verifyNavigationVisible() {
    await this.waitForLocator('//nav | //*[@role="navigation"]');
  }
}
