import { Page, expect } from '@playwright/test';
import { CommonSteps } from '../../common functions/CommonSteps';
import { LoginLocators } from '../../locators/client/LoginLocators';
import config from '../../config';

export class LoginPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  async navigateToPortal() {
    await this.navigateTo(config.customerPortalUrl);
    await this.waitForTime(2000);
  }

  async clickLoginButtonOnLandingPage() {
    await this.waitForButton(LoginLocators.landingPageLoginButton);
    await this.clickOnButton(LoginLocators.landingPageLoginButton);
    await this.waitForTime(2000);
  }

  async clickContinueButton() {
    await this.waitForButton(LoginLocators.continueButton);
    await this.clickOnButton(LoginLocators.continueButton);
    await this.waitForTime(3000);
  }

  async enterEmail(email: string) {
    await this.waitForPlaceholder(LoginLocators.emailInputPlaceholder);
    await this.fillingPlaceholder(LoginLocators.emailInputPlaceholder, email);
  }

  async clickNextButton() {
    await this.waitForButton(LoginLocators.nextButton);
    await this.clickOnButton(LoginLocators.nextButton);
    await this.waitForTime(3000);
  }

  async enterPassword(password: string) {
    await this.waitForPlaceholder(LoginLocators.passwordInputPlaceholder);
    await this.fillingPlaceholder(LoginLocators.passwordInputPlaceholder, password);
  }

  async clickLogin() {
    await this.waitForButton(LoginLocators.loginSubmitButton);
    await this.clickOnButton(LoginLocators.loginSubmitButton);
    await this.waitForTime(4000);
  }

  async handleStaySignedIn() {
    await this.waitForButton(LoginLocators.staySignedInNo);
    await this.clickOnButton(LoginLocators.staySignedInNo);
    await this.waitForTime(2000);
  }

  async clickForgotPassword() {
    await this.waitForText(LoginLocators.forgotPasswordButton);
    await this.page.getByText(LoginLocators.forgotPasswordButton).first().click();
    await this.waitForTime(2000);
  }

  async verifyLoginSuccess() {
    // After login the app moves to the tenant portal domain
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
    await this.clickLoginButtonOnLandingPage();
    await this.clickContinueButton();
    await this.enterEmail(config.credentials.validEmail);
    await this.clickNextButton();
    await this.enterPassword(config.credentials.validPassword);
    await this.clickLogin();
    await this.handleStaySignedIn();
  }

  async loginIfNotAlreadyAuthenticated() {
    await this.navigateToPortal();

    // Portal auto-redirects to dashboard when saved cookies are still valid. The redirect can take
    // well over 4s when another portal logs in alongside (cross-portal fixture, 2026-11-23), so
    // wait for whichever comes first: the dashboard or the landing page's Login button.
    await Promise.race([
      this.page.waitForURL('**/dashboard**', { timeout: 30000 }),
      this.page.getByRole('button', { name: 'Login' }).waitFor({ state: 'visible', timeout: 30000 }),
    ]).catch(() => {});
    if (this.page.url().includes('/dashboard')) {
      console.log('Session still valid — skipping login');
      return;
    }

    // Cookies expired or missing — full login required
    console.log('Session expired — performing full login');
    await this.clickLoginButtonOnLandingPage();
    await this.clickContinueButton();
    await this.enterEmail(config.credentials.validEmail);
    await this.clickNextButton();
    await this.enterPassword(config.credentials.validPassword);
    await this.clickLogin();
    await this.handleStaySignedIn();
  }

}
