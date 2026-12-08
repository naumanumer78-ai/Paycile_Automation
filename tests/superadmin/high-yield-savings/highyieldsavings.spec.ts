import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { HighYieldSavingsPage } from '../../../Pages/superadmin/high-yield-savings/HighYieldSavingsPage';
import { HighYieldSavingsLocators as L } from '../../../locators/superadmin/high-yield-savings/HighYieldSavingsLocators';
import config from '../../../config';

// Automated 2026-11-06. The page embeds FinOpti's banking app for the signed-in user. Inside the
// iframe is a LIVE bank account (Transfer Funds, Auto Transfers, Open Account, Send Email), so the
// tests only read it and never click in it. Error paths mock POST /finopti/embed-token or block
// the SDK; the token response is never logged.

test.afterEach(async ({ sharedPage }) => {
  await new HighYieldSavingsPage(sharedPage).removeMocks();
});

// Since 2026-12-01 dev answers POST /finopti/embed-token with 503 "The FinOpti High Yield Savings
// embed is not configured." - an environment setting, not a UI bug. Tests that need a real embed
// skip while that is so (they run again once the environment is configured).
async function skipIfEmbedNotConfigured(token: { status(): number }) {
  test.skip(token.status() === 503, 'FinOpti embed is not configured on this environment (embed-token returns 503)');
}

async function openPage(sharedPage: any, opts: { reload?: boolean } = {}) {
  const page = new HighYieldSavingsPage(sharedPage);
  if (opts.reload) await page.reloadPortal();
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  return page;
}

test('PSHY001 - Verify that the High Yield Account sidebar link opens the page with its title and breadcrumb', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
});

test('PSHY002 - Verify that the page gets an embed token, loads the FinOpti SDK and mounts one sandboxed iframe for this portal', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage, { reload: true });
  // .catch: if the test skips (embed not configured) this wait is never awaited, and its timeout
  // would otherwise be reported against the next test.
  const sdk = sharedPage.waitForResponse(L.sdkUrl, { timeout: 30000 }).catch(() => null);
  const token = await page.open();
  await skipIfEmbedNotConfigured(token);

  expect(token.request().method()).toBe('POST');
  expect(token.status()).toBe(200);
  const data = (await token.json()).data;
  expect(typeof data.accessToken).toBe('string');
  expect(data.tokenType).toBe('Bearer');
  expect((await sdk)?.status()).toBe(200);

  await expect(page.iframe()).toHaveCount(1, { timeout: 30000 });
  const src = new URL((await page.iframe().getAttribute('src'))!);
  expect(src.origin + src.pathname).toBe(L.iframeOrigin + L.iframePath);
  expect(src.searchParams.get('parentOrigin')).toBe(new URL(config.superadminPortalUrl).origin);
  await expect(page.iframe()).toHaveAttribute('sandbox', L.iframeSandbox);
  await expect(page.iframe()).toHaveAttribute('referrerpolicy', 'no-referrer');
  await expect(page.embedContainer()).not.toHaveClass(/d-none/);
  await expect(page.errorAlert()).toHaveCount(0);
});

test('PSHY003 - Verify that the embedded app loads the user\'s savings dashboard and the loading spinner goes away (read-only)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await skipIfEmbedNotConfigured(await page.open());
  for (const label of L.embeddedLabels) {
    // The embedded app keeps hidden copies of its labels (other layouts), so match the visible one.
    await expect(page.frame().getByText(label, { exact: true }).locator('visible=true').first(), label).toBeVisible({ timeout: 60000 });
  }
  await page.waitForSpinnerGone();
});

test('PSHY004 - Verify that leaving and coming back mounts a fresh embed (new token, still exactly one iframe)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await skipIfEmbedNotConfigured(await page.open());
  await expect(page.iframe()).toHaveCount(1, { timeout: 30000 });
  const second = await page.open();
  expect(second.status()).toBe(200);
  await expect(page.iframe()).toHaveCount(1, { timeout: 30000 });
  await page.waitForTime(2000);
  await expect(page.iframe()).toHaveCount(1);
});

test('PSHY005 - Verify that a failed token request shows the API\'s error and hides the embed', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.mockToken(503, { success: false, statusCode: 503, data: null, error: 'FinOpti is not configured for this organization.' });
  await page.open();
  await expect(page.errorAlert()).toHaveText('FinOpti is not configured for this organization.');
  await expect(page.embedContainer()).toHaveClass(/d-none/);
  await expect(page.iframe()).toHaveCount(0);
});

// Known bug (found 2026-11-06): extractApiError falls back to the HttpErrorResponse's own
// `message`, so the user sees "Http failure response for https://portal-api…/embed-token: 500
// Internal Server Error" and the friendly fallback is never reached for an HTTP error.
test('PSHY006 - Verify that a failed token request with no message shows "High Yield Account is unavailable right now. Please try again shortly."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: Angular\'s technical "Http failure response…" text is shown instead of the fallback');
  const page = await openPage(sharedPage);
  await page.mockToken(500, {});
  await page.open();
  await expect(page.errorAlert()).toHaveText(L.unavailableMessage);
  await expect(page.embedContainer()).toHaveClass(/d-none/);
});

test('PSHY007 - Verify that a token response without an access token shows the unavailable message', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.mockToken(200, { success: true, statusCode: 200, data: { accessToken: null }, error: null });
  await page.open();
  await expect(page.errorAlert()).toHaveText(L.unavailableMessage);
  await expect(page.iframe()).toHaveCount(0);
});

test('PSHY008 - Verify that the unavailable message is shown when the FinOpti SDK can\'t be loaded', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Fresh load: once the SDK has loaded it is reused for the rest of the session.
  const page = await openPage(sharedPage, { reload: true });
  await page.blockSdk();
  // The SDK is only requested after a successful token, so this needs a configured embed too.
  const token = await page.open();
  if (token.status() === 503) await page.reloadPortal();
  await skipIfEmbedNotConfigured(token);
  await expect(page.errorAlert()).toHaveText(L.unavailableMessage, { timeout: 30000 });
  await expect(page.iframe()).toHaveCount(0);
  await page.removeMocks();
  await page.reloadPortal();
});

// Known bug (found 2026-11-06): a non-JSON error body (e.g. a proxy's HTML 502 page) is a string,
// and extractApiError shows any string body as-is, so the raw HTML appears in the alert.
test('PSHY009 - Verify that a non-JSON error page from the token request shows the unavailable message, not the raw page', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: the raw HTML error page is shown in the alert');
  const page = await openPage(sharedPage);
  await page.mockToken(502, '<html><body><h1>502 Bad Gateway</h1></body></html>', 'text/html');
  await page.open();
  await expect(page.errorAlert()).toHaveText(L.unavailableMessage);
});
