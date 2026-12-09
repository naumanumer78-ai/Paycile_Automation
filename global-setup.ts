import { chromium } from '@playwright/test';
import config, { activeTestSuite } from './config';

// Only the client projects need .auth/client.json (and fixtures/client/auth.ts logs in on its
// own anyway). Skip this login when the run names projects and none of them is a client one,
// so e.g. a superadmin-only run doesn't fail when the customer portal is slow (2026-10-29).
function runsClientProject(): boolean {
  const projects = process.argv
    .flatMap((arg, i, all) => arg.startsWith('--project=') ? [arg.slice(10)] : arg === '--project' ? [all[i + 1]] : [])
    .filter(Boolean);
  return projects.length === 0 || projects.some(p => p.startsWith('client') || p === 'cross-portal');
}

async function globalSetup() {
  console.log(`Test suite: ${activeTestSuite().toUpperCase()}`);
  if (!runsClientProject()) {
    console.log('Global setup: no client project in this run — skipping customer-portal login');
    return;
  }
  const browser = await chromium.launch({
    headless: true,
    args: process.env.PW_DISABLE_HTTP2 === '0' ? [] : ['--disable-http2'], // see playwright.config.ts
  });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(config.customerPortalUrl, { timeout: 60000 });
    await page.getByRole('button', { name: 'Login' }).waitFor({ state: 'visible', timeout: 30000 });
    await page.getByRole('button', { name: 'Login' }).click();
    await page.getByRole('button', { name: 'Continue' }).waitFor({ state: 'visible', timeout: 30000 });
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByPlaceholder('Email address').waitFor({ state: 'visible', timeout: 30000 });
    await page.getByPlaceholder('Email address').fill(config.credentials.validEmail);
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByPlaceholder('Password').waitFor({ state: 'visible', timeout: 30000 });
    await page.getByPlaceholder('Password').fill(config.credentials.validPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('button', { name: 'No' }).waitFor({ state: 'visible', timeout: 30000 });
    await page.getByRole('button', { name: 'No' }).click();
    await page.waitForURL('**/dashboard**', { timeout: 60000 });
    await context.storageState({ path: '.auth/client.json' });
    console.log('Login session saved to .auth/client.json');
  } catch (error) {
    // Non-fatal (2026-11-17): the headless CIAM redirect can stall and would abort the whole run
    // before any test starts. The client fixture logs in on its own, so just warn and carry on.
    console.warn('Global setup: customer-portal login failed — continuing; client tests will log in via their fixture:', error);
  } finally {
    await browser.close();
  }
}

export default globalSetup;
