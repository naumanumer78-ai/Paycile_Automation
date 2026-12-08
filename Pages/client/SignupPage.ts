import { Page, expect } from '@playwright/test';
import { CommonSteps } from '../../common functions/CommonSteps';
import { SignupLocators } from '../../locators/client/SignupLocators';
import config from '../../config';

export class SignupPage extends CommonSteps {
  constructor(page: Page) {
    super(page);
  }

  async navigateToSignup() {
    await this.navigateTo(`${config.customerPortalUrl}/signup`);
  }

  async waitForSignupPageLoaded() {
    await this.waitForTime(2000);
  }

  async enterEmail(email: string) {
    await this.fillingLocator(SignupLocators.emailInput, email);
  }

  async selectProperty(propertyName: string) {
    await this.waitForLocator(SignupLocators.propertyDropdown);
    await this.page.locator(SignupLocators.propertyDropdown).first().click();
    await this.waitForTime(1000);
    await this.page.getByText(propertyName).first().click();
  }

  async enterPassword(password: string) {
    await this.fillingLocator(SignupLocators.passwordInput, password);
  }

  async enterConfirmPassword(password: string) {
    const isVisible = await this.page.locator(SignupLocators.confirmPasswordInput).isVisible();
    if (isVisible) {
      await this.fillingLocator(SignupLocators.confirmPasswordInput, password);
    }
  }

  async enterOtp(otp: string) {
    await this.fillingLocator(SignupLocators.otpInput, otp);
  }

  async clickSignUp() {
    const signUpVisible = await this.page.getByRole('button', { name: SignupLocators.signUpButton }).isVisible();
    if (signUpVisible) {
      await this.clickOnButton(SignupLocators.signUpButton);
    } else {
      await this.clickOnButton(SignupLocators.continueButton);
    }
  }

  async clickVerify() {
    const verifyVisible = await this.page.getByRole('button', { name: SignupLocators.verifyButton }).isVisible();
    if (verifyVisible) {
      await this.clickOnButton(SignupLocators.verifyButton);
    } else {
      await this.clickOnButton(SignupLocators.submitButton);
    }
  }

  async verifyErrorMessageVisible(errorText: string) {
    await this.waitForText(errorText);
  }

  async verifyRegistrationSuccess() {
    await this.waitForTime(3000);
    const currentUrl = this.page.url();
    expect(currentUrl).not.toContain('/signup');
  }

  async completeSignupFlow(email: string, propertyName: string, password: string, otp: string) {
    await this.navigateToSignup();
    await this.waitForSignupPageLoaded();
    await this.enterEmail(email);
    await this.selectProperty(propertyName);
    await this.enterPassword(password);
    await this.enterConfirmPassword(password);
    await this.clickSignUp();
    await this.waitForTime(2000);
    await this.enterOtp(otp);
    await this.clickVerify();
  }
}
