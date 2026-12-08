import { Page, expect } from '@playwright/test';
import { CommonSteps } from '../../common functions/CommonSteps';
import { SuperAdminLoginLocators } from '../../locators/superadmin/LoginLocators';
import config from '../../config';

export type SuperAdminAccount = { email: string; password: string };

type LoginScreen =
  | 'dashboard'      // already signed in (CIAM SSO bounced straight back)
  | 'msft-button'    // the app's own /login page
  | 'password'       // CIAM password prompt for THIS account
  | 'password-other' // CIAM password prompt for a DIFFERENT remembered account
  | 'picker'         // CIAM "Pick an account" with a tile for THIS account
  | 'picker-other'   // CIAM "Pick an account" without a tile for this account
  | 'email';         // CIAM plain email entry

export class SuperAdminLoginPage extends CommonSteps {
  private readonly account: SuperAdminAccount;

  // Defaults to the main superadmin so existing callers keep working.
  constructor(page: Page, account: SuperAdminAccount = config.superadminAccounts.superadmin) {
    super(page);
    this.account = account;
  }

  async navigateToPortal() {
    await this.navigateTo(config.superadminPortalUrl);
    await this.waitForTime(2000);
  }

  async clickSignInWithMicrosoft() {
    await this.waitForButton(SuperAdminLoginLocators.signInWithMicrosoftButton);
    await this.clickOnButton(SuperAdminLoginLocators.signInWithMicrosoftButton);
    // Wait for CIAM redirect to load
    await this.waitForTime(5000);
  }

  async enterEmail(email: string) {
    await this.waitForPlaceholder(SuperAdminLoginLocators.emailInputPlaceholder);
    await this.fillingPlaceholder(SuperAdminLoginLocators.emailInputPlaceholder, email);
  }

  async clickNextButton() {
    await this.waitForButton(SuperAdminLoginLocators.nextButton);
    await this.clickOnButton(SuperAdminLoginLocators.nextButton);
    await this.waitForTime(3000);
  }

  // Since 2026-12-01 Microsoft External ID may offer a phone (Authenticator) sign-in request first:
  // "We'll send a sign-in request to your phone" + "Send notification". Switch to the password.
  async usePasswordIfOffered() {
    const password = this.page.getByPlaceholder(SuperAdminLoginLocators.passwordInputPlaceholder);
    const usePassword = this.page.getByRole('link', { name: SuperAdminLoginLocators.usePasswordInsteadLink });
    await password.or(usePassword).first().waitFor({ state: 'visible', timeout: this.timeout_large });
    if (await usePassword.isVisible()) {
      await usePassword.click();
      await password.waitFor({ state: 'visible', timeout: this.timeout_large });
    }
  }

  async enterPassword(password: string) {
    await this.usePasswordIfOffered();
    await this.waitForPlaceholder(SuperAdminLoginLocators.passwordInputPlaceholder);
    await this.fillingPlaceholder(SuperAdminLoginLocators.passwordInputPlaceholder, password);
  }

  async clickLogin() {
    // exact:true — a "Sign in with another account" link can be present on this screen
    // and its accessible name contains "Sign in" as a substring, which collides with the
    // submit button under default (substring) role-name matching.
    await this.waitForButtonstrict(SuperAdminLoginLocators.loginSubmitButton);
    await this.clickOnButtonstrict(SuperAdminLoginLocators.loginSubmitButton);
    await this.waitForTime(4000);
  }

  // Answers "Yes": CIAM then keeps a persistent sign-in, so when the app's MSAL token expires
  // it can renew through SSO instead of asking for the password again. With "No" the saved
  // session hit the CIAM password page within hours (2026-10-29).
  async handleStaySignedIn() {
    const staySignedInButton = this.page.getByRole('button', { name: SuperAdminLoginLocators.staySignedInYes, exact: true });
    try {
      await staySignedInButton.waitFor({ state: 'visible', timeout: 8000 });
      await staySignedInButton.click();
      await this.waitForTime(2000);
    } catch {
      console.log('"Stay signed in" prompt did not appear — skipping');
    }
  }

  // Figures out which screen is currently showing so login can branch correctly.
  // Password is checked before picker because the password screen also displays the
  // remembered email as a label, which would otherwise be mistaken for a picker tile.
  // When CIAM remembers other accounts it may show their tile or their password prompt
  // instead of ours - those come back as 'picker-other' / 'password-other'.
  private async resolveLoginScreen(email: string): Promise<LoginScreen> {
    const msftButton = this.page.getByRole('button', { name: SuperAdminLoginLocators.signInWithMicrosoftButton });
    const passwordInput = this.page.getByPlaceholder(SuperAdminLoginLocators.passwordInputPlaceholder);
    const accountTile = this.page.getByText(email, { exact: false }).first();
    const emailInput = this.page.getByPlaceholder(SuperAdminLoginLocators.emailInputPlaceholder);
    const useAnother = this.page.getByText(SuperAdminLoginLocators.useAnotherAccount, { exact: true }).first();

    await Promise.race([
      msftButton.waitFor({ state: 'visible', timeout: this.timeout_large }),
      passwordInput.waitFor({ state: 'visible', timeout: this.timeout_large }),
      accountTile.waitFor({ state: 'visible', timeout: this.timeout_large }),
      emailInput.waitFor({ state: 'visible', timeout: this.timeout_large }),
      useAnother.waitFor({ state: 'visible', timeout: this.timeout_large }),
      this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large }),
    ]);
    // Let the CIAM page finish rendering its account label / tiles before deciding.
    await this.waitForTime(1000);

    if (this.page.url().includes('/dashboard')) return 'dashboard';
    if (await msftButton.isVisible()) return 'msft-button';
    if (await passwordInput.isVisible()) return (await accountTile.isVisible()) ? 'password' : 'password-other';
    if (await accountTile.isVisible()) return 'picker';
    if (await useAnother.isVisible()) return 'picker-other';
    return 'email';
  }

  // Drives the login through to /dashboard from whatever screen is currently showing.
  async completeLoginFromCurrentScreen(email: string = this.account.email, password: string = this.account.password) {
    const screen = await this.resolveLoginScreen(email);

    if (screen === 'dashboard') {
      if (await this.isDashboardStable()) {
        console.log('SSO session still valid — landed on dashboard without credentials');
        return;
      }
      await this.completeLoginFromCurrentScreen(email, password);
      return;
    }

    if (screen === 'msft-button') {
      console.log('App login page detected — clicking "Sign in with Microsoft"');
      await this.clickSignInWithMicrosoft();
      await this.completeLoginFromCurrentScreen(email, password);
      return;
    }

    if (screen === 'picker-other') {
      console.log(`Account picker has no tile for ${email} — choosing "${SuperAdminLoginLocators.useAnotherAccount}"`);
      await this.page.getByText(SuperAdminLoginLocators.useAnotherAccount, { exact: true }).first().click();
      await this.waitForTime(3000);
      await this.completeLoginFromCurrentScreen(email, password);
      return;
    }

    if (screen === 'password-other') {
      console.log(`Password prompt is for a different account — choosing "${SuperAdminLoginLocators.signInWithAnotherAccount}"`);
      await this.page.getByText(SuperAdminLoginLocators.signInWithAnotherAccount, { exact: true }).first().click();
      await this.waitForTime(3000);
      await this.completeLoginFromCurrentScreen(email, password);
      return;
    }

    if (screen === 'password') {
      console.log('Password prompt detected directly — entering password');
    } else if (screen === 'picker') {
      console.log(`Account picker detected — selecting saved account tile for ${email}`);
      await this.page.getByText(email, { exact: false }).first().click();
      await this.waitForTime(3000);
      // Selecting a tile can SSO straight in, or land on a password screen.
      const next = await this.resolveLoginScreen(email);
      if (next !== 'password') {
        await this.completeLoginFromCurrentScreen(email, password);
        return;
      }
    } else {
      console.log('Email entry screen detected — typing email');
      await this.enterEmail(email);
      await this.clickNextButton();
    }

    await this.enterPassword(password);
    await this.clickLogin();
    await this.handleStaySignedIn();
  }

  // After "Sign in with Microsoft", CIAM either shows the email-entry form
  // (fresh session) or, if the browser already recognizes the account,
  // a "Pick an account" screen with a tile for the account — selecting the
  // tile skips straight to the password prompt with no email step.
  async handleMicrosoftSignIn(email: string, password: string) {
    await this.clickSignInWithMicrosoft();
    await this.completeLoginFromCurrentScreen(email, password);
  }

  async verifyLoginSuccess() {
    await this.waitingForURL('**/dashboard**');
  }

  async verifyStillOnLoginPage() {
    const currentUrl = this.page.url();
    expect(currentUrl).not.toContain('/dashboard');
  }

  async verifyErrorMessage(errorText: string) {
    await this.waitForText(errorText);
  }

  async loginWithValidCredentials() {
    await this.navigateToPortal();
    await this.handleMicrosoftSignIn(
      config.superadminCredentials.validEmail,
      config.superadminCredentials.validPassword
    );
  }

  // With an expired MSAL token the app still renders /dashboard for a few seconds, then its
  // silent renewal fails (block_iframe_reload / timed_out) and it redirects to CIAM. Seen
  // 2026-10-29. Only trust the dashboard if it's still there, with the sidebar, after that window.
  private async isDashboardStable(): Promise<boolean> {
    if (!this.page.url().includes('/dashboard')) return false;
    await this.page.waitForTimeout(10000);
    if (!this.page.url().includes('/dashboard')) return false;
    await this.chooseOrganizationIfPrompted();
    return await this.page.locator('aside').getByRole('link', { name: 'Dashboard', exact: true }).isVisible();
  }

  // Since 2026-11-27 a user with access to several orgs gets a blocking "Select an organization"
  // dialog on the dashboard after sign-in (Continue is disabled until one is chosen). Pick the
  // read-only org; specs that need another org still switch via the header org switcher.
  async chooseOrganizationIfPrompted(orgName: string = config.superadminOrgs.readOnlyOrg) {
    const heading = this.page.getByRole('heading', { name: 'Select an organization' });
    if (!(await heading.isVisible())) return;
    console.log(`"Select an organization" dialog shown — choosing ${orgName}`);
    await this.page.getByRole('button', { name: 'Organization' }).click();
    const search = this.page.getByPlaceholder(/search/i);
    if (await search.first().isVisible().catch(() => false)) await search.first().fill(orgName);
    await this.page.getByText(orgName, { exact: true }).last().click();
    await this.page.getByRole('button', { name: 'Continue' }).click();
    await heading.waitFor({ state: 'hidden', timeout: this.timeout_large });
    await this.page.locator('aside').getByRole('link', { name: 'Dashboard', exact: true }).waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  // Reads the signed-in email from the header avatar menu (display name + email).
  async getSignedInEmail(): Promise<string> {
    await this.page.getByRole('button', { name: SuperAdminLoginLocators.userMenuButton }).click();
    const menu = this.page.locator('.dropdown-menu.show').first();
    await menu.waitFor({ state: 'visible', timeout: this.timeout_large });
    const text = await menu.innerText();
    await this.page.keyboard.press('Escape');
    const match = text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
    return match ? match[0].toLowerCase() : '';
  }

  // Reuses the saved session when it's valid and belongs to this account, so no password is
  // entered. Only logs in when the session has really expired, or belongs to someone else.
  async loginIfNotAlreadyAuthenticated() {
    await this.navigateToPortal();

    // A valid session reaches /dashboard via "/" after 4-6 s, so a single
    // check at a fixed time misreads it as expired. Wait for whichever comes
    // first: the dashboard URL or the app's "Sign in with Microsoft" button.
    // 20 s was too short on 2026-10-29: a valid session reached /dashboard just after it and
    // the fallback login then waited 75 s for a sign-in screen that never came.
    // An expired MSAL session can also skip the app's button and go straight to the CIAM
    // password page, so that counts as "expired" too.
    await Promise.race([
      this.page.waitForURL('**/dashboard**', { timeout: 60000 }),
      this.page.waitForURL(/ciamlogin\.com/, { timeout: 60000 }),
      this.page.getByRole('button', { name: SuperAdminLoginLocators.signInWithMicrosoftButton })
        .waitFor({ state: 'visible', timeout: 60000 }),
    ]).catch(() => {});

    if (await this.isDashboardStable()) {
      // Only a positively different email forces a re-login; if the menu can't be read,
      // trust the session rather than throwing a good one away on every run.
      const signedInAs = await this.getSignedInEmail().catch(() => '');
      if (!signedInAs || signedInAs === this.account.email.toLowerCase()) {
        console.log(`Session still valid for ${signedInAs || this.account.email} — skipping login`);
        return;
      }
      // Saved session belongs to someone else: drop it so CIAM offers the account
      // picker / email screen for this account instead of signing straight back in.
      console.log(`Saved session is for ${signedInAs}, not ${this.account.email} — signing in again`);
      await this.page.context().clearCookies();
      await this.page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await this.navigateToPortal();
    }

    console.log(`Session expired — performing login for ${this.account.email} (auto-detecting current screen)`);
    await this.completeLoginFromCurrentScreen();
  }

}
