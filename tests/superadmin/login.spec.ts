import { test, expect } from '@playwright/test';
import { SuperAdminLoginPage } from '../../Pages/superadmin/LoginPage';
import config from '../../config';

test('PSAL001 - Verify that the superadmin should be able to login with valid credentials', { tag: ['@smoke', '@regression'] }, async ({ page }) => {
  const loginPage = new SuperAdminLoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.handleMicrosoftSignIn(config.superadminCredentials.validEmail, config.superadminCredentials.validPassword);
  await loginPage.verifyLoginSuccess();
});

test('PSAL002 - Verify that the system should not allow login with an invalid email', { tag: ['@sanity', '@regression'] }, async ({ page }) => {
  const loginPage = new SuperAdminLoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickSignInWithMicrosoft();
  await loginPage.enterEmail(config.superadminCredentials.invalidEmail);
  await loginPage.clickNextButton();
  await loginPage.verifyStillOnLoginPage();
});

test('PSAL003 - Verify that the system should not allow login with an invalid password', { tag: ['@sanity', '@regression'] }, async ({ page }) => {
  const loginPage = new SuperAdminLoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickSignInWithMicrosoft();
  await loginPage.enterEmail(config.superadminCredentials.validEmail);
  await loginPage.clickNextButton();
  await loginPage.enterPassword(config.superadminCredentials.invalidPassword);
  await loginPage.clickLogin();
  await loginPage.verifyStillOnLoginPage();
});

test('PSAL004 - Verify that the system should display an error message when an invalid email is entered', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new SuperAdminLoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickSignInWithMicrosoft();
  await loginPage.enterEmail(config.superadminCredentials.invalidEmail);
  await loginPage.clickNextButton();
  await loginPage.verifyErrorMessage("We couldn't find an account");
});

test('PSAL005 - Verify that the system should not allow login with an empty email field', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new SuperAdminLoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickSignInWithMicrosoft();
  await loginPage.clickNextButton();
  await loginPage.verifyStillOnLoginPage();
});

test('PSAL006 - Verify that the system should not allow login with an empty password field', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new SuperAdminLoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickSignInWithMicrosoft();
  await loginPage.enterEmail(config.superadminCredentials.validEmail);
  await loginPage.clickNextButton();
  await loginPage.usePasswordIfOffered();
  await loginPage.clickLogin();
  await loginPage.verifyStillOnLoginPage();
});

test('PSAL007 - Verify that the system should not allow login with both email and password fields empty', { tag: ['@regression'] }, async ({ page }) => {
  const loginPage = new SuperAdminLoginPage(page);
  await loginPage.navigateToPortal();
  await loginPage.clickSignInWithMicrosoft();
  await loginPage.clickNextButton();
  await loginPage.verifyStillOnLoginPage();
});
