import { test, expect } from '../../../fixtures/superadmin/auth';
import { HangfireDashboardPage } from '../../../Pages/superadmin/hangfire-dashboard/HangfireDashboardPage';
import { HangfireDashboardLocators as L } from '../../../locators/superadmin/hangfire-dashboard/HangfireDashboardLocators';
import { ScheduledJobsPage } from '../../../Pages/superadmin/scheduled-jobs/ScheduledJobsPage';

// Hangfire Dashboard (/hangfire-dashboard). Written 2026-11-13.
// READ-ONLY: the embedded Hangfire UI controls the platform's real recurring jobs. Tests only
// navigate its pages; they never click "Trigger now" or "Delete". Failures are mocked on the
// access grant only.

test.afterEach(async ({ sharedPage }) => {
  await new HangfireDashboardPage(sharedPage).removeMocks();
});

// Since 2026-12-01 dev answers POST /hangfire-access with 503 "The Hangfire dashboard is not
// configured for this environment." - an environment setting, not a UI bug. Tests that need the
// real dashboard check once (per worker) and skip while that is so.
let hangfireConfigured: boolean | undefined;
async function requireHangfire(sharedPage: any) {
  if (hangfireConfigured === undefined) {
    const access = sharedPage.waitForResponse((r: any) => new URL(r.url()).pathname === L.api.access, { timeout: 60000 });
    await new HangfireDashboardPage(sharedPage).open();
    hangfireConfigured = (await access).status() !== 503;
  }
  test.skip(!hangfireConfigured, 'Hangfire dashboard is not configured on this environment (POST /hangfire-access returns 503)');
}

test('PSHD001 - Verify that the page shows its title, breadcrumb and the Hangfire iframe', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  await requireHangfire(sharedPage);
  const page = new HangfireDashboardPage(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
  await expect(page.iframe()).toBeVisible({ timeout: 30000 });
  await expect(page.iframe()).toHaveAttribute('title', L.iframeTitle);
  // Served by the API host (same origin as the access grant), not the portal.
  const src = new URL((await page.iframe().getAttribute('src'))!);
  expect(src.pathname).toBe(L.iframePath);
  expect(src.origin).not.toBe(new URL(sharedPage.url()).origin);
});

test('PSHD002 - Verify that the page requests access (POST /hangfire-access) before loading the iframe', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await requireHangfire(sharedPage);
  const page = new HangfireDashboardPage(sharedPage);
  const order: string[] = [];
  const onRequest = (r: any) => {
    const path = new URL(r.url()).pathname;
    if (path === L.api.access) order.push(`${r.method()} access`);
    else if (path === L.iframePath) order.push(`${r.method()} hangfire`);
  };
  sharedPage.on('request', onRequest);
  const access = sharedPage.waitForResponse(r => new URL(r.url()).pathname === L.api.access);
  await page.open();
  expect((await access).status()).toBe(200);
  await page.waitForFrameLoaded();
  sharedPage.off('request', onRequest);
  expect(order.slice(0, 2)).toEqual(['POST access', 'GET hangfire']);
});

test('PSHD003 - Verify that a loading message shows, without the iframe, until access is granted', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await requireHangfire(sharedPage);
  const page = new HangfireDashboardPage(sharedPage);
  const release = await page.holdAccess();
  await page.open();
  await expect(sharedPage.locator(L.root).getByText(L.loadingText)).toBeVisible();
  await expect(page.iframe()).toHaveCount(0);
  release();
  await expect(page.iframe()).toBeVisible({ timeout: 30000 });
  await expect(sharedPage.locator(L.root).getByText(L.loadingText)).toHaveCount(0);
});

test('PSHD004 - Verify that the iframe shows Hangfire\'s navigation (Jobs, Retries, Recurring Jobs, Servers) and the Overview', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  await requireHangfire(sharedPage);
  const page = new HangfireDashboardPage(sharedPage);
  await page.open();
  await page.waitForFrameLoaded();
  for (const name of L.frame.nav) await expect(page.navLink(name), name).toBeVisible();
  await expect(page.frame().locator('h1.page-header')).toHaveText(L.frame.overviewHeading);
});

test('PSHD005 - Verify that Hangfire\'s Recurring Jobs list the same jobs and UTC crons as the Scheduled Jobs API', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await requireHangfire(sharedPage);
  // The job list comes from the Scheduled Jobs page's own GET (read-only).
  const jobs = await new ScheduledJobsPage(sharedPage).open();
  const page = new HangfireDashboardPage(sharedPage);
  await page.open();
  await page.waitForFrameLoaded();
  await page.openFramePage(L.frame.recurringHeading);
  expect(await page.getRecurringHeaders()).toEqual(L.frame.recurringHeaders);
  const recurring = await page.getRecurringJobs();
  expect(recurring.map(r => r.id).sort()).toEqual(jobs.map(j => j.jobId).sort());
  for (const job of jobs) {
    expect(recurring.find(r => r.id === job.jobId), job.jobId).toEqual({ id: job.jobId, cron: job.cron, timeZone: 'UTC' });
  }
});

test('PSHD006 - Verify that navigating inside Hangfire stays in the iframe (the portal URL does not change)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await requireHangfire(sharedPage);
  const page = new HangfireDashboardPage(sharedPage);
  await page.open();
  await page.waitForFrameLoaded();
  await page.openFramePage('Servers');
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
});

test('PSHD007 - Verify that a denied access request shows the "Could not load" error with Retry and no iframe (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new HangfireDashboardPage(sharedPage);
  await page.mockAccessDenied();
  await page.open();
  const error = sharedPage.locator(L.error);
  await expect(error).toBeVisible({ timeout: 30000 });
  await expect(error).toContainText(L.errorText);
  await expect(error.getByRole('button', { name: L.retryButton })).toBeEnabled();
  await expect(page.iframe()).toHaveCount(0);
});

test('PSHD008 - Verify that Retry after a failure requests access again and loads the dashboard', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await requireHangfire(sharedPage);
  const page = new HangfireDashboardPage(sharedPage);
  await page.mockAccessDenied(500);
  await page.open();
  await expect(sharedPage.locator(L.error)).toBeVisible({ timeout: 30000 });
  await page.removeMocks();
  const access = sharedPage.waitForResponse(r => new URL(r.url()).pathname === L.api.access && r.request().method() === 'POST');
  await sharedPage.locator(L.error).getByRole('button', { name: L.retryButton }).click();
  expect((await access).status()).toBe(200);
  await page.waitForFrameLoaded();
  await expect(sharedPage.locator(L.error)).toHaveCount(0);
});
