import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { PendingMerchantCredentialsPage, PendingCredential, TenantGateway } from '../../../Pages/superadmin/gateway/PendingMerchantCredentialsPage';
import { PendingMerchantCredentialsLocators as L } from '../../../locators/superadmin/gateway/PendingMerchantCredentialsLocators';
import { GatewayLocators as G } from '../../../locators/superadmin/gateway/GatewayLocators';
import config from '../../../config';

// Automated 2026-11-06. Linking / unlinking a merchant credential changes which merchant account an
// organization's real payments use, so both are always mocked. Dev has no pending credentials, so
// the row tests use CREDENTIALS; PSMC001-002 check the live (empty) lists.

test.afterEach(async ({ sharedPage }) => {
  const page = new PendingMerchantCredentialsPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

const CREDENTIALS: PendingCredential[] = [
  { pendingMerchantCredentialId: 71, providerCode: 'DELUXE', displayName: 'Mock DBA', merchantId: 'MID-7001', retailerId: 'RID-01', receivedUtc: '2026-11-02T09:30:00Z', tenantGatewayId: null },
  { pendingMerchantCredentialId: 72, providerCode: 'DELUXE', displayName: 'Linked DBA', merchantId: 'MID-7002', retailerId: null, receivedUtc: '2026-11-03T15:05:00Z', tenantGatewayId: 7 },
  { pendingMerchantCredentialId: 73, providerCode: null, displayName: null, merchantId: 'MID-7003', retailerId: null, receivedUtc: '2026-11-04T20:45:00Z', tenantGatewayId: null },
];
const TENANT_GATEWAYS: TenantGateway[] = [
  { tenantGatewayId: 31, gatewayId: 5, displayName: 'Org Deluxe', accountId: null, accountName: null },
  { tenantGatewayId: 32, gatewayId: 6, displayName: null, accountId: 36, accountName: 'Commercial' },
  { tenantGatewayId: 33, gatewayId: 7, displayName: 'Unnamed account', accountId: 40, accountName: null },
];
const gatewayLabel = (t: TenantGateway) => `${t.displayName || `Gateway #${t.gatewayId}`} — ${t.accountId ? t.accountName || `Account #${t.accountId}` : 'Org-wide'}`;
// Angular "short" date, local time: "11/2/26, 2:30 PM".
const short = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit', hour: 'numeric', minute: '2-digit' }).replace(/\s+/g, ' ');
const toRow = (c: PendingCredential) => [
  c.providerCode || G.dash, c.displayName || G.dash, c.merchantId || G.dash, c.retailerId || G.dash, short(c.receivedUtc),
  c.tenantGatewayId ? L.linkedStatus(c.tenantGatewayId) : L.unlinkedStatus, '',
];
const normalise = (rows: string[][]) => rows.map(r => r.map(c => c.replace(/\s+/g, ' ')));

async function openPage(sharedPage: any, opts: { credentials?: PendingCredential[] | { status: number; error?: string }; gateways?: TenantGateway[] } = {}) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new PendingMerchantCredentialsPage(sharedPage);
  if (opts.credentials) await page.mockGet(L.api, Array.isArray(opts.credentials) ? { data: opts.credentials } : opts.credentials);
  if (opts.gateways) await page.mockGet(L.tenantGatewaysApi, { data: opts.gateways });
  const response = await page.open();
  return { page, response };
}

test('PSMC001 - Verify that the page opens on "Unlinked", asks only for unlinked credentials, and shows the live list or "No pending merchant credentials found."', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page, response } = await openPage(sharedPage);
  await expect(page.pageTitle()).toHaveText(L.cardTitle);
  expect(new URL(response.url()).searchParams.get('unlinkedOnly')).toBe('true');
  await expect(page.toggle(L.unlinkedButton)).toHaveClass(/btn-primary/);
  await expect(page.toggle(L.allButton)).toHaveClass(/btn-outline-primary/);
  expect(await page.getHeaders()).toEqual(L.columns);
  const data: PendingCredential[] = (await response.json()).data;
  if (data.length) expect(normalise(await page.getRows())).toEqual(data.map(toRow));
  else await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
});

test('PSMC002 - Verify that "All" asks for every credential, highlights itself, and shows the live list', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage);
  const response = await page.showAll();
  expect(new URL(response.url()).searchParams.get('unlinkedOnly')).toBe('false');
  await expect(page.toggle(L.allButton)).toHaveClass(/btn-primary/);
  await expect(page.toggle(L.unlinkedButton)).toHaveClass(/btn-outline-primary/);
  const data: PendingCredential[] = (await response.json()).data;
  if (data.length) expect(normalise(await page.getRows())).toEqual(data.map(toRow));
  else await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
});

test('PSMC003 - Verify that rows show "—" for missing values, a green "Linked (Gateway #N)" with Unlink, or a grey "Unlinked" with Link (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { credentials: CREDENTIALS });
  expect(normalise(await page.getRows())).toEqual(CREDENTIALS.map(toRow));
  for (const c of CREDENTIALS) {
    const row = page.row(c.merchantId!);
    await expect(row.locator('span.badge')).toHaveClass(c.tenantGatewayId ? /bg-success/ : /bg-secondary/);
    await expect(row.getByTitle(L.linkTitle)).toHaveCount(c.tenantGatewayId ? 0 : 1);
    await expect(row.getByTitle(L.unlinkTitle)).toHaveCount(c.tenantGatewayId ? 1 : 0);
  }
});

test('PSMC004 - Verify that a failed load shows the API\'s error and the empty message', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { credentials: { status: 500, error: 'Credential store unavailable.' } });
  await page.verifyToast('Credential store unavailable.');
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
});

test('PSMC005 - Verify that Link lists the organization\'s gateways as "<name> — <account or Org-wide>" and posts the chosen one (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { credentials: CREDENTIALS, gateways: TENANT_GATEWAYS });
  const writes = await page.interceptWrites();
  await page.openLink('MID-7001');
  expect((await page.gatewaySelect().locator('option').allTextContents()).map(t => t.trim())).toEqual([L.gatewayPlaceholder, ...TENANT_GATEWAYS.map(gatewayLabel)]);
  await page.gatewaySelect().selectOption({ label: gatewayLabel(TENANT_GATEWAYS[1]) });
  const reload = page.waitForGet(L.api);
  await page.modal().getByRole('button', { name: L.linkButton, exact: true }).click();
  await page.verifyToast(L.linkedToast);
  await reload;
  expect(writes).toEqual([{ method: 'POST', path: L.linkPath(71), body: { tenantGatewayId: 32 } }]);
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
});

test('PSMC006 - Verify that Link explains when the organization has no gateways yet, and Cancel sends nothing (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { credentials: CREDENTIALS, gateways: [] });
  const writes = await page.interceptWrites();
  await page.openLink('MID-7003');
  await expect(page.modal().getByText(L.noGateways)).toBeVisible();
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
  expect(writes).toHaveLength(0);
});

test('PSMC007 - Verify that Unlink warns the gateway will stop working, Cancel sends nothing, and Unlink posts it (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPage(sharedPage, { credentials: CREDENTIALS });
  const writes = await page.interceptWrites();
  await page.row('MID-7002').getByTitle(L.unlinkTitle).click();
  expect(await page.confirmDialog()).toEqual({ title: L.unlinkConfirmTitle, message: L.unlinkConfirmMessage(7) });
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
  expect(writes).toHaveLength(0);

  await page.row('MID-7002').getByTitle(L.unlinkTitle).click();
  await page.modal().getByRole('button', { name: L.unlinkButton, exact: true }).click();
  await page.verifyToast(L.unlinkedToast);
  expect(writes).toEqual([{ method: 'POST', path: L.unlinkPath(72), body: null }]);
});
