// import { test, expect } from '@playwright/test';
// import { CommonSteps } from '../../common functions/CommonSteps';
// import config from '../../config';

// const BASE_URL = config.customerPortalUrl;

// test('PCC001 - Verify that the user should be able to sign up on Customer Portal with a valid email retrieved from Admin Portal', async ({ page }) => {
//   const common = new CommonSteps(page);
//   await common.navigateTo(`${BASE_URL}/signup`);
//   await common.waitForTime(2000);
//   await common.fillingPlaceholder('Email', config.credentials.validEmail);
//   await common.waitForTime(1000);
//   expect(page.url()).toContain('customerportal.dev.paycile.com');
// });

// test('PCC002 - Verify that the user should be able to select a valid property during signup', async ({ page }) => {
//   const common = new CommonSteps(page);
//   await common.navigateTo(`${BASE_URL}/signup`);
//   await common.waitForTime(2000);
//   await common.fillingPlaceholder('Email', config.credentials.validEmail);
//   await common.waitForTime(1000);
//   await common.waitForLocator('//*[@role="combobox" or @role="listbox" or local-name()="select"]');
//   expect(page.url()).toContain('customerportal.dev.paycile.com');
// });

// test('PCC003 - Verify that the system should allow signup when valid password is entered', async ({ page }) => {
//   const common = new CommonSteps(page);
//   await common.navigateTo(`${BASE_URL}/signup`);
//   await common.waitForTime(2000);
//   await common.fillingPlaceholder('Email', config.credentials.validEmail);
//   await common.waitForTime(1000);
//   await common.fillingPlaceholder('Password', config.credentials.validPassword);
//   expect(page.url()).toContain('customerportal.dev.paycile.com');
// });

// test('PCC004 - Verify that the system should accept valid verification code (e.g., 111111) during signup', async ({ page }) => {
//   const common = new CommonSteps(page);
//   await common.navigateTo(`${BASE_URL}/signup`);
//   await common.waitForTime(2000);
//   await common.fillingPlaceholder('Email', config.credentials.validEmail);
//   await common.waitForTime(1000);
//   await common.fillingPlaceholder('Password', config.credentials.validPassword);
//   await common.clickOnButton('Sign Up');
//   await common.waitForTime(2000);
//   await common.fillingLocator('//input[@maxlength="6" or contains(@placeholder,"code") or contains(@placeholder,"OTP") or contains(@placeholder,"verification")]', config.credentials.validOtp);
//   expect(page.url()).toContain('customerportal.dev.paycile.com');
// });

// test('PCC005 - Verify that the user should be successfully registered on Customer Portal after providing valid details', async ({ page }) => {
//   const common = new CommonSteps(page);
//   await common.navigateTo(`${BASE_URL}/signup`);
//   await common.waitForTime(2000);
//   await common.fillingPlaceholder('Email', config.credentials.validEmail);
//   await common.waitForTime(1000);
//   await common.fillingPlaceholder('Password', config.credentials.validPassword);
//   await common.clickOnButton('Sign Up');
//   await common.waitForTime(2000);
//   await common.fillingLocator('//input[@maxlength="6" or contains(@placeholder,"code") or contains(@placeholder,"OTP") or contains(@placeholder,"verification")]', config.credentials.validOtp);
//   await common.clickOnButton('Verify');
//   await common.waitForTime(3000);
//   expect(page.url()).not.toContain('/signup');
// });

// test('PCC006 - Verify that the system should not allow signup with an email that does not exist in Admin Portal', async ({ page }) => {
//   const common = new CommonSteps(page);
//   await common.navigateTo(`${BASE_URL}/signup`);
//   await common.waitForTime(2000);
//   await common.fillingPlaceholder('Email', config.credentials.invalidEmail);
//   await common.waitForTime(1000);
//   await common.fillingPlaceholder('Password', config.credentials.validPassword);
//   await common.clickOnButton('Sign Up');
//   await common.waitForTime(2000);
//   expect(page.url()).toContain('/signup');
// });

// test('PCC007 - Verify that the system should display an error message for invalid verification code', async ({ page }) => {
//   const common = new CommonSteps(page);
//   await common.navigateTo(`${BASE_URL}/signup`);
//   await common.waitForTime(2000);
//   await common.fillingPlaceholder('Email', config.credentials.validEmail);
//   await common.waitForTime(1000);
//   await common.fillingPlaceholder('Password', config.credentials.validPassword);
//   await common.clickOnButton('Sign Up');
//   await common.waitForTime(2000);
//   await common.fillingLocator('//input[@maxlength="6" or contains(@placeholder,"code") or contains(@placeholder,"OTP") or contains(@placeholder,"verification")]', config.credentials.invalidOtp);
//   await common.clickOnButton('Verify');
//   await common.waitForTime(2000);
//   await common.waitForText('Invalid');
// });

// test('PCC008 - Verify that the system should not allow signup with empty required fields', async ({ page }) => {
//   const common = new CommonSteps(page);
//   await common.navigateTo(`${BASE_URL}/signup`);
//   await common.waitForTime(2000);
//   await common.clickOnButton('Sign Up');
//   await common.waitForTime(2000);
//   expect(page.url()).toContain('/signup');
// });
