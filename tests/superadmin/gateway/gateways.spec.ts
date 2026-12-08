import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { GatewaysPage, Gateway } from '../../../Pages/superadmin/gateway/GatewaysPage';
import { GatewayProvider } from '../../../Pages/superadmin/gateway/GatewayProvidersPage';
import { GatewaysLocators as L } from '../../../locators/superadmin/gateway/GatewaysLocators';
import { GatewayLocators as G } from '../../../locators/superadmin/gateway/GatewayLocators';
import config from '../../../config';

// Automated 2026-11-06. Gateways are system-wide (they route real payments), so every create /
// update is mocked with interceptWrites(); nothing is ever saved.

test.afterEach(async ({ sharedPage }) => {
  const page = new GatewaysPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

const PROVIDERS: GatewayProvider[] = [
  { gatewayProviderId: 1, providerCode: 'DELUXE', providerName: 'Deluxe', description: null, isActive: true },
  { gatewayProviderId: 2, providerCode: 'CODE-ONLY', providerName: null, description: null, isActive: true },
];
const GATEWAYS: Gateway[] = [
  { gatewayId: 41, gatewayProviderId: 1, gatewayIdentifier: 'MOCK-SAND', gatewayName: 'Mock Sandbox', isDefault: true, gatewayEnv: 'Sandbox', baseUrl: 'https://sandbox.example.com/' },
  { gatewayId: 42, gatewayProviderId: 2, gatewayIdentifier: 'MOCK-BARE', gatewayName: 'Mock Bare', isDefault: false, gatewayEnv: null, baseUrl: null },
];

async function openPage(sharedPage: any, opts: { gateways?: Gateway[]; providers?: GatewayProvider[] | { status: number; error?: string } } = {}) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new GatewaysPage(sharedPage);
  if (opts.providers) await page.mockGet(L.providersApi, Array.isArray(opts.providers) ? { data: opts.providers } : opts.providers);
  if (opts.gateways) await page.mockGet(L.api, { data: opts.gateways });
  const response = await page.open();
  return { page, response };
}

// Env, Provider and Default are badges shown upper-case by CSS.
const providerLabel = (providers: GatewayProvider[], id: number) => {
  const p = providers.find(x => x.gatewayProviderId === id);
  return (p ? p.providerName ?? p.providerCode ?? String(id) : String(id));
};
const toRow = (g: Gateway, providers: GatewayProvider[]) => [
  String(g.gatewayId), g.gatewayIdentifier || G.dash, g.gatewayName || G.dash, (g.gatewayEnv || G.dash).toUpperCase(),
  g.baseUrl || G.dash, providerLabel(providers, g.gatewayProviderId).toUpperCase(), g.isDefault ? 'YES' : 'NO', '',
];

test('PSGG001 - Verify that the list shows every gateway from the API, with the provider\'s name, environment, base URL and default flag', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new GatewaysPage(sharedPage);
  const providersResponse = page.waitForGet(L.providersApi);
  const response = await page.open();
  const gateways: Gateway[] = (await response.json()).data;
  const providers: GatewayProvider[] = (await (await providersResponse).json()).data;
  await expect(page.pageTitle()).toHaveText(L.cardTitle);
  expect(await page.getHeaders()).toEqual(L.columns);
  expect(await page.getRows()).toEqual(gateways.map(g => toRow(g, providers)));
});

test('PSGG002 - Verify that missing values show "—", a provider without a name shows its code, and Default is a green Yes / grey No badge (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { gateways: GATEWAYS, providers: PROVIDERS });
  expect(await page.getRows()).toEqual(GATEWAYS.map(g => toRow(g, PROVIDERS)));
  await expect(page.rowById(41).locator('span.badge', { hasText: /^\s*Yes\s*$/i })).toHaveClass(/bg-success/);
  await expect(page.rowById(42).locator('span.badge', { hasText: /^\s*No\s*$/i })).toHaveClass(/bg-secondary/);
  await expect(page.rowById(41).locator('[title]').filter({ hasText: 'sandbox.example.com' })).toHaveAttribute('title', GATEWAYS[0].baseUrl!);
});

test('PSGG003 - Verify that an empty list shows "No gateways found…"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await openPage(sharedPage, { gateways: [], providers: PROVIDERS });
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
});

test('PSGG004 - Verify that "Add Gateway" lists the providers, shows the field limits, starts not-default and keeps Create disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { gateways: GATEWAYS, providers: PROVIDERS });
  await page.openAdd();
  const options = (await page.field('gatewayProviderId').locator('option').allTextContents()).map(t => t.trim());
  expect(options).toEqual([L.providerPlaceholder, 'Deluxe', 'CODE-ONLY']);
  for (const [name, max] of Object.entries(L.maxLengths)) await expect(page.field(name), name).toHaveAttribute('maxlength', max);
  await expect(page.field('isDefault')).not.toBeChecked();
  await expect(page.submitButton()).toHaveText('Create');
  await expect(page.submitButton()).toBeDisabled();
});

test('PSGG005 - Verify that the required fields show their messages when touched, and Create enables once they are filled', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { gateways: GATEWAYS, providers: PROVIDERS });
  await page.openAdd();
  for (const f of ['gatewayProviderId', 'gatewayIdentifier', 'gatewayName', 'gatewayEnv']) await page.field(f).focus();
  for (const msg of [L.providerRequired, L.identifierRequired, L.nameRequired]) await expect(page.modal().getByText(msg), msg).toBeVisible();
  await page.fill({ provider: 'Deluxe', gatewayIdentifier: 'ID', gatewayName: 'Name' });
  await expect(page.submitButton()).toBeEnabled();
});

test('PSGG006 - Verify that a Base URL that isn\'t http(s) shows "Enter a valid URL…" and blocks Create', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { gateways: GATEWAYS, providers: PROVIDERS });
  await page.openAdd();
  await page.fill({ provider: 'Deluxe', gatewayIdentifier: 'ID', gatewayName: 'Name' });
  for (const bad of ['not a url', 'ftp://files.example.com']) {
    await page.fill({ baseUrl: bad });
    await page.field('gatewayEnv').focus();
    await expect(page.modal().getByText(L.invalidUrl), bad).toBeVisible();
    await expect(page.submitButton(), bad).toBeDisabled();
  }
  await page.fill({ baseUrl: 'https://api.example.com' });
  await expect(page.modal().getByText(L.invalidUrl)).toHaveCount(0);
  await expect(page.submitButton()).toBeEnabled();
});

test('PSGG007 - Verify that Create posts the provider ID as a number with trimmed values and nulls for blanks, then reloads (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { gateways: GATEWAYS, providers: PROVIDERS });
  const writes = await page.interceptWrites();
  await page.openAdd();
  await page.fill({ provider: 'CODE-ONLY', gatewayIdentifier: '  QA-GW  ', gatewayName: ' QA Gateway ', gatewayEnv: '  ', baseUrl: '', isDefault: true });
  const reload = page.waitForGet(L.api);
  await page.submitButton().click();
  await page.verifyToast(L.createdToast);
  await reload;
  expect(writes).toEqual([{ method: 'POST', path: L.api, body: {
    gatewayProviderId: 2, gatewayIdentifier: 'QA-GW', gatewayName: 'QA Gateway', isDefault: true, gatewayEnv: null, baseUrl: null,
  } }]);
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
});

test('PSGG008 - Verify that Edit pre-fills the gateway, locks the provider, and Update puts everything except the provider (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { gateways: GATEWAYS, providers: PROVIDERS });
  const g = GATEWAYS[0];
  const writes = await page.interceptWrites(w => ({ data: { ...g, ...w.body } }));
  await page.openEdit(g.gatewayId);
  await expect(page.field('gatewayProviderId')).toBeDisabled();
  await expect(page.field('gatewayProviderId').locator('option:checked')).toHaveText(/Deluxe/);
  await expect(page.field('gatewayIdentifier')).toHaveValue(g.gatewayIdentifier!);
  await expect(page.field('gatewayName')).toHaveValue(g.gatewayName!);
  await expect(page.field('gatewayEnv')).toHaveValue(g.gatewayEnv!);
  await expect(page.field('baseUrl')).toHaveValue(g.baseUrl!);
  await expect(page.field('isDefault')).toBeChecked();
  await expect(page.submitButton()).toHaveText('Update');

  await page.fill({ gatewayName: ' Mock Sandbox 2 ', isDefault: false });
  await page.submitButton().click();
  await page.verifyToast(L.updatedToast);
  expect(writes).toEqual([{ method: 'PUT', path: `${L.api}/${g.gatewayId}`, body: {
    gatewayIdentifier: 'MOCK-SAND', gatewayName: 'Mock Sandbox 2', isDefault: false, gatewayEnv: 'Sandbox', baseUrl: g.baseUrl,
  } }]);
  expect((await page.getRows())[0]).toEqual(toRow({ ...g, gatewayName: 'Mock Sandbox 2', isDefault: false }, PROVIDERS));
});

test('PSGG009 - Verify that a failed provider load shows a toast and "Failed to load providers. Retry" in the form, and Retry reloads them', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { gateways: GATEWAYS, providers: { status: 500, error: 'Provider store unavailable.' } });
  await page.verifyToast('Provider store unavailable.');
  await page.openAdd();
  await expect(page.modal().getByText(L.providersFailed)).toBeVisible();
  await page.removeMocks();
  await page.mockGet(L.providersApi, { data: PROVIDERS });
  const retry = page.waitForGet(L.providersApi);
  await page.modal().getByText('Retry', { exact: true }).click();
  await retry;
  await expect(page.field('gatewayProviderId').locator('option')).toHaveCount(PROVIDERS.length + 1);
  await expect(page.modal().getByText(L.providersFailed)).toHaveCount(0);
});

// Known bug (found 2026-11-06, same as High Yield Savings PSHY006): extractApiError falls back
// to the HttpErrorResponse's own message, so an error without an API message shows "Http failure
// response for https://portal-api…/gateways/providers: 500 …" and the page's fallback never appears.
test('PSGG011 - Verify that a failed provider load without an API message shows "Failed to load gateway providers."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: Angular\'s technical "Http failure response…" text is shown instead of the fallback');
  await openPage(sharedPage, { gateways: GATEWAYS, providers: { status: 500 } });
  await expect(sharedPage.locator(G.toast).filter({ hasText: L.providersErrorFallback })).toBeVisible({ timeout: 10000 });
  await expect(sharedPage.locator(G.toast).filter({ hasText: 'Http failure response' })).toHaveCount(0);
});

test('PSGG010 - Verify that a rejected save shows the API\'s error and keeps the form open, and Cancel sends nothing (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { gateways: GATEWAYS, providers: PROVIDERS });
  const writes = await page.interceptWrites(() => ({ status: 400, error: 'Gateway identifier already exists.' }));
  await page.openAdd();
  await page.fill({ provider: 'Deluxe', gatewayIdentifier: 'MOCK-SAND', gatewayName: 'Dup' });
  await page.submitButton().click();
  await page.verifyToast('Gateway identifier already exists.');
  await expect(page.modal().locator('.modal-title')).toHaveText(L.addModalTitle);
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
  expect(writes).toHaveLength(1);
});
