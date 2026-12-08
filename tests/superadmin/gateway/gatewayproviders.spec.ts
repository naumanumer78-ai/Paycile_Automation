import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { GatewayProvidersPage, GatewayProvider } from '../../../Pages/superadmin/gateway/GatewayProvidersPage';
import { GatewayProvidersLocators as L } from '../../../locators/superadmin/gateway/GatewayProvidersLocators';
import { GatewayLocators as G } from '../../../locators/superadmin/gateway/GatewayLocators';
import config from '../../../config';

// Automated 2026-11-06. Gateway providers are system-wide (every payment goes through them), so
// every create / update is mocked with interceptWrites(); nothing is ever saved.

test.afterEach(async ({ sharedPage }) => {
  const page = new GatewayProvidersPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

async function openPage(sharedPage: any, list?: GatewayProvider[] | { status: number; error?: string }) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new GatewayProvidersPage(sharedPage);
  if (list) await page.mockGet(L.api, Array.isArray(list) ? { data: list } : list);
  const response = await page.open();
  return { page, response };
}

const toRow = (p: GatewayProvider) => [String(p.gatewayProviderId), p.providerCode || G.dash, p.providerName || G.dash, p.description || G.dash, p.isActive ? 'Active' : 'Inactive', ''];
const PROVIDERS: GatewayProvider[] = [
  { gatewayProviderId: 11, providerCode: 'MOCK-A', providerName: 'Mock A', description: 'First mock', isActive: true },
  { gatewayProviderId: 12, providerCode: 'MOCK-B', providerName: 'Mock B', description: null, isActive: false },
];

test('PSGP001 - Verify that the list shows every provider from the API with its code, name, description and status', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page, response } = await openPage(sharedPage);
  const providers: GatewayProvider[] = (await response.json()).data;
  await expect(page.pageTitle()).toHaveText(L.cardTitle);
  expect(await page.getHeaders()).toEqual(L.columns);
  expect(await page.getRows()).toEqual(providers.map(toRow));
  // By position: hasText is case-insensitive, so "DELUXE" would also match "Deluxe QA".
  const badges = sharedPage.locator('.page-wrapper table tbody tr span.badge');
  for (const [i, p] of providers.entries()) await expect(badges.nth(i)).toHaveClass(p.isActive ? /bg-success/ : /bg-secondary/);
});

test('PSGP002 - Verify that "—" stands in for a missing description and an inactive provider shows a grey "Inactive" badge (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, PROVIDERS);
  expect(await page.getRows()).toEqual(PROVIDERS.map(toRow));
  await expect(page.row('MOCK-B').locator('span.badge')).toHaveClass(/bg-secondary/);
});

test('PSGP003 - Verify that an empty list shows "No gateway providers found…" and a failed load shows the API\'s error', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, []);
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
  await page.removeMocks();
  await page.mockGet(L.api, { status: 500, error: 'Provider store unavailable.' });
  await page.open();
  await page.verifyToast('Provider store unavailable.');
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
});

test('PSGP004 - Verify that "Add Gateway Provider" opens an empty form, with Active on, field limits, the code hint, and Create disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage);
  await page.openAdd();
  for (const [name, max] of Object.entries(L.maxLengths)) {
    await expect(page.field(name), name).toHaveValue('');
    await expect(page.field(name), name).toHaveAttribute('maxlength', max);
  }
  await expect(page.field('isActive')).toBeChecked();
  await expect(page.modal().getByText(L.codeHint)).toBeVisible();
  await expect(page.submitButton()).toHaveText(L.createButton);
  await expect(page.submitButton()).toBeDisabled();
});

test('PSGP005 - Verify that touching Provider Code and Provider Name without a value shows "… is required." and keeps Create disabled', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage);
  await page.openAdd();
  await page.field('providerCode').focus();
  await page.field('providerName').focus();
  await page.field('description').focus();
  await expect(page.modal().getByText(L.codeRequired)).toBeVisible();
  await expect(page.modal().getByText(L.nameRequired)).toBeVisible();
  await expect(page.field('providerCode')).toHaveClass(/is-invalid/);
  await page.fill({ providerCode: 'X' });
  await expect(page.submitButton()).toBeDisabled();
  await page.fill({ providerName: 'Y' });
  await expect(page.submitButton()).toBeEnabled();
});

// Known bug (found 2026-11-06): `required` accepts spaces and save() trims afterwards, so a
// provider with an empty code and name ("") is sent to the API.
test('PSGP006 - Verify that a code and name of only spaces are rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: whitespace-only code / name enable Create and are sent as ""');
  const { page } = await openPage(sharedPage);
  const writes = await page.interceptWrites();
  await page.openAdd();
  await page.fill({ providerCode: '   ', providerName: '   ' });
  await expect(page.submitButton()).toBeDisabled({ timeout: 3000 });
  expect(writes).toHaveLength(0);
});

test('PSGP007 - Verify that Create posts the trimmed provider, closes the form, shows "Gateway provider created successfully." and reloads (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage);
  const writes = await page.interceptWrites();
  await page.openAdd();
  await page.fill({ providerCode: '  QA-MOCK  ', providerName: ' QA Mock ', description: '   ', isActive: false });
  const reload = page.waitForGet(L.api);
  await page.submitButton().click();
  await page.verifyToast(L.createdToast);
  await reload;
  expect(writes).toEqual([{ method: 'POST', path: L.api, body: { providerCode: 'QA-MOCK', providerName: 'QA Mock', description: null, isActive: false } }]);
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
});

test('PSGP008 - Verify that a rejected create shows the API\'s error and keeps the form open (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage);
  await page.interceptWrites(() => ({ status: 400, error: 'Provider code already exists.' }));
  await page.openAdd();
  await page.fill({ providerCode: 'DELUXE', providerName: 'Dup' });
  await page.submitButton().click();
  await page.verifyToast('Provider code already exists.');
  await expect(page.modal().locator('.modal-title')).toHaveText(L.addModalTitle);
});

test('PSGP009 - Verify that Edit opens the provider pre-filled and Update puts the trimmed values, updating the row (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, PROVIDERS);
  const p = PROVIDERS[0];
  const writes = await page.interceptWrites(w => ({ data: { ...p, ...w.body } }));
  await page.openEdit(p.providerCode!);
  await expect(page.field('providerCode')).toHaveValue(p.providerCode!);
  await expect(page.field('providerName')).toHaveValue(p.providerName!);
  await expect(page.field('description')).toHaveValue(p.description!);
  await expect(page.field('isActive')).toBeChecked();
  await expect(page.submitButton()).toHaveText(L.updateButton);

  await page.fill({ providerName: ' Mock A Renamed ', description: '' });
  await page.submitButton().click();
  await page.verifyToast(L.updatedToast);
  expect(writes).toEqual([{ method: 'PUT', path: `${L.api}/${p.gatewayProviderId}`, body: { providerCode: 'MOCK-A', providerName: 'Mock A Renamed', description: null, isActive: true } }]);
  expect((await page.getRows())[0]).toEqual(toRow({ ...p, providerName: 'Mock A Renamed', description: null }));
});

test('PSGP010 - Verify that Cancel and the header X close the form without sending anything', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage);
  const writes = await page.interceptWrites();
  await page.openAdd();
  await page.fill({ providerCode: 'X', providerName: 'Y' });
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
  await page.openAdd();
  await page.modal().getByRole('button', { name: 'Close' }).click();
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
  expect(writes).toHaveLength(0);
});
