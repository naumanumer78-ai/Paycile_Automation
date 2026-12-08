import { test, expect } from '@playwright/test';
import { LoginPage } from '../../Pages/client/LoginPage';
import config from '../../config';

test('PCL001 - Verify that the user should be able to login with a valid registered email and password', { tag: ['@smoke', '@regression'] }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickLoginButtonOnLandingPage();
  await loginPage.clickContinueButton();
  await loginPage.enterEmail(config.credentials.validEmail);
  await loginPage.clickNextButton();
  await loginPage.enterPassword(config.credentials.validPassword);
  await loginPage.clickLogin();
  await loginPage.handleStaySignedIn();
  await loginPage.verifyLoginSuccess();
});

test('PCL002 - Verify that the system should not allow login with an invalid email', { tag: ['@sanity', '@regression'] }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickLoginButtonOnLandingPage();
  await loginPage.clickContinueButton();
  await loginPage.enterEmail(config.credentials.invalidEmail);
  await loginPage.clickNextButton();
  await loginPage.verifyStillOnLoginPage();
});

test('PCL003 - Verify that the system should not allow login with an invalid password', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickLoginButtonOnLandingPage();
  await loginPage.clickContinueButton();
  await loginPage.enterEmail(config.credentials.validEmail);
  await loginPage.clickNextButton();
  await loginPage.enterPassword(config.credentials.invalidPassword);
  await loginPage.clickLogin();
  await loginPage.verifyStillOnLoginPage();
});

test('PCL004 - Verify that the system should display an error message when invalid credentials are entered', { tag: ['@sanity', '@regression'] }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickLoginButtonOnLandingPage();
  await loginPage.clickContinueButton();
  await loginPage.enterEmail(config.credentials.invalidEmail);
  await loginPage.clickNextButton();
  await loginPage.verifyErrorMessage("We couldn't find an account");
});

test('PCL005 - Verify that the system should not allow login with an empty email field', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickLoginButtonOnLandingPage();
  await loginPage.clickContinueButton();
  await loginPage.clickNextButton();
  await loginPage.verifyStillOnLoginPage();
});

test('PCL006 - Verify that the system should not allow login with an empty password field', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickLoginButtonOnLandingPage();
  await loginPage.clickContinueButton();
  await loginPage.enterEmail(config.credentials.validEmail);
  await loginPage.clickNextButton();
  await loginPage.clickLogin();
  await loginPage.verifyStillOnLoginPage();
});

test('PCL007 - Verify that the system should not allow login with both email and password fields empty', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickLoginButtonOnLandingPage();
  await loginPage.clickContinueButton();
  await loginPage.clickNextButton();
  await loginPage.verifyStillOnLoginPage();
});

test('PCL008 - Verify that clicking Forgot Password should open the password reset flow', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickLoginButtonOnLandingPage();
  await loginPage.clickContinueButton();
  await loginPage.enterEmail(config.credentials.validEmail);
  await loginPage.clickNextButton();
  await loginPage.clickForgotPassword();
  // Recovery happens on the CIAM login host (2026-11-18): an account-recovery step offering
  // an email code. The code button is not clicked - it would send a real email.
  await expect(page).toHaveURL(/acma_recovery=1/);
  await expect(page.getByText('Verify your identity')).toBeVisible();
  await expect(page.getByText(new RegExp(`Email code to\\s*${config.credentials.validEmail}`, 'i'))).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
});
