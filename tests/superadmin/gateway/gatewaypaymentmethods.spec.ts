import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { GatewayPaymentMethodsPage, GatewayPaymentMethod } from '../../../Pages/superadmin/gateway/GatewayPaymentMethodsPage';
import { Gateway } from '../../../Pages/superadmin/gateway/GatewaysPage';
import { GatewayPaymentMethodsLocators as L } from '../../../locators/superadmin/gateway/GatewayPaymentMethodsLocators';
import { GatewayLocators as G } from '../../../locators/superadmin/gateway/GatewayLocators';
import config from '../../../config';

// Automated 2026-11-06. A gateway's payment methods decide what customers can pay with, so every
// create / update / toggle / delete is mocked with interceptWrites(); nothing is ever saved.
// PSGM002 reads the live list for Deluxe QA (gateway 5); the rest use GATEWAYS / METHODS.

test.afterEach(async ({ sharedPage }) => {
  const page = new GatewayPaymentMethodsPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

const GATEWAYS: Gateway[] = [
  { gatewayId: 51, gatewayProviderId: 1, gatewayIdentifier: 'MOCK-1', gatewayName: 'Mock Gateway', isDefault: true, gatewayEnv: null, baseUrl: null },
  { gatewayId: 52, gatewayProviderId: 1, gatewayIdentifier: 'MOCK-2', gatewayName: 'Mock Sandbox', isDefault: false, gatewayEnv: 'Sandbox', baseUrl: null },
  { gatewayId: 53, gatewayProviderId: 1, gatewayIdentifier: 'MOCK-ID-ONLY', gatewayName: null, isDefault: false, gatewayEnv: null, baseUrl: null },
];
const pm = (id: number, o: Partial<GatewayPaymentMethod>): GatewayPaymentMethod => ({
  gatewayPaymentMethodId: id, gatewayId: 51, paymentMethodType: 'CreditCard', paymentMethodSubtype: null, displayName: null,
  isActive: true, sortOrder: 0, configurationData: null, ...o,
});
const METHODS: GatewayPaymentMethod[] = [
  pm(901, { paymentMethodType: 'CreditCard', paymentMethodSubtype: 'Visa', displayName: 'Visa Card', sortOrder: 1 }),
  pm(902, { paymentMethodType: 'Ach', paymentMethodSubtype: 'Checking', displayName: 'Bank Account', isActive: false, sortOrder: 2 }),
  pm(903, { paymentMethodType: 'ApplePay', displayName: null }),
];
const gatewayLabel = (g: Gateway) => `${g.gatewayName || g.gatewayIdentifier || 'Gateway'}${g.gatewayEnv ? ` (${g.gatewayEnv})` : ''}`;
const toRow = (m: GatewayPaymentMethod) => [
  String(m.gatewayPaymentMethodId), m.displayName || G.dash, L.typeLabels[m.paymentMethodType] ?? m.paymentMethodType,
  m.paymentMethodSubtype ? (L.subtypeLabels[m.paymentMethodSubtype] ?? m.paymentMethodSubtype) : G.dash,
  m.isActive ? 'Active' : 'Inactive', String(m.sortOrder ?? 0), '',
];

async function openPage(sharedPage: any, opts: { mock?: boolean; methods?: GatewayPaymentMethod[] } = { mock: true }) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
  const page = new GatewayPaymentMethodsPage(sharedPage);
  if (opts.mock !== false) {
    await page.mockGet(L.gatewaysApi, { data: GATEWAYS });
    await page.mockGet(L.methodsApi, { data: opts.methods ?? METHODS });
  }
  await page.open();
  return page;
}

// ── Gateway picker and list ──────────────────────────────────────────────────

test('PSGM001 - Verify that the page opens with no gateway selected, every gateway labelled "Name (Env)", and Add disabled', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await expect(page.pageTitle()).toHaveText(L.pageTitle);
  const options = (await page.gatewaySelect().locator('option').allTextContents()).map(t => t.trim());
  expect(options).toEqual([L.gatewayPlaceholder, ...GATEWAYS.map(gatewayLabel)]);
  await expect(sharedPage.getByText(L.noGatewayTitle)).toBeVisible();
  await expect(sharedPage.getByText(L.noGatewayText)).toBeVisible();
  await expect(page.addButton()).toBeDisabled();
});

test('PSGM002 - Verify that choosing a live gateway loads its payment methods into the table and puts its ID in the URL', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage, { mock: false });
  const response = await page.selectGateway('Deluxe QA');
  const methods: GatewayPaymentMethod[] = (await response.json()).data;
  const gatewayId = Number(new URL(response.url()).pathname.split('/').at(-2));
  expect(new URL(sharedPage.url()).pathname).toBe(`${L.pageUrl}/${gatewayId}`);
  await expect(sharedPage.getByText(L.managingText('Deluxe QA'))).toBeVisible();
  await expect(page.addButton()).toBeEnabled();
  if (methods.length) {
    expect(await page.getHeaders()).toEqual(L.columns);
    expect(await page.getRows()).toEqual(methods.map(toRow));
  } else {
    await expect(sharedPage.getByText(L.emptyTitle)).toBeVisible();
  }
});

test('PSGM003 - Verify that types and subtypes show their labels (unknown ones as-is), with status badges and the toggle\'s Enable / Disable title (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  expect(await page.getRows()).toEqual(METHODS.map(toRow));
  for (const m of METHODS) {
    await expect(page.rowById(m.gatewayPaymentMethodId).locator('span.badge', { hasText: m.isActive ? 'Active' : 'Inactive' })).toHaveClass(m.isActive ? /bg-success/ : /bg-secondary/);
    await expect(page.rowById(m.gatewayPaymentMethodId).getByTitle(L.toggleTitle(m.isActive))).toBeVisible();
  }
});

test('PSGM004 - Verify that a gateway with no payment methods shows "No Payment Methods" and "Add First Payment Method" (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage, { methods: [] });
  await page.selectGateway('Mock Sandbox (Sandbox)');
  await expect(sharedPage.getByText(L.emptyTitle)).toBeVisible();
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
  await expect(sharedPage.getByRole('button', { name: L.addFirstButton })).toBeVisible();
});

test('PSGM005 - Verify that going back to "Select a gateway" clears the list and the gateway from the URL', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  await page.gatewaySelect().selectOption({ label: L.gatewayPlaceholder });
  await expect(sharedPage.getByText(L.noGatewayTitle)).toBeVisible();
  await expect.poll(() => new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(page.addButton()).toBeDisabled();
});

// ── Add page ─────────────────────────────────────────────────────────────────

test('PSGM006 - Verify that Add opens the add page for that gateway with the type and subtype lists, Active on, sort 0 and Create disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  await page.addButton().click();
  await sharedPage.waitForURL(`**${L.pageUrl}/51/add`);
  await expect(page.pageTitle()).toHaveText(L.addPageTitle);
  await expect(sharedPage.getByText(L.gatewayLine('Mock Gateway'))).toBeVisible();
  expect((await page.field('paymentMethodType').locator('option').allTextContents()).map(t => t.trim())).toEqual([L.typePlaceholder, ...Object.values(L.typeLabels)]);
  expect((await page.field('paymentMethodSubtype').locator('option').allTextContents()).map(t => t.trim())).toEqual([L.subtypePlaceholder, ...Object.values(L.subtypeLabels)]);
  await expect(page.field('isActive')).toBeChecked();
  await expect(page.field('sortOrder')).toHaveValue('0');
  await expect(page.field('displayName')).toHaveAttribute('maxlength', '100');
  await expect(page.createButton()).toBeDisabled();
});

// Known bug (found 2026-11-06): getFieldError() builds messages from the form control's name, so
// the user sees "paymentMethodType is required" instead of a readable label.
test('PSGM007 - Verify that leaving Payment Method Type empty says "Payment Method Type is required"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: the message uses the control name ("paymentMethodType is required")');
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  await page.addButton().click();
  await page.field('paymentMethodType').focus();
  await page.field('displayName').focus();
  await expect(sharedPage.getByText(L.typeRequiredActual)).toHaveCount(0, { timeout: 3000 });
  await expect(sharedPage.getByText(L.typeRequired)).toBeVisible();
});

test('PSGM008 - Verify that invalid Configuration Data shows "Configuration Data must be valid JSON" and blocks Create until it is fixed', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  await page.addButton().click();
  await page.field('paymentMethodType').selectOption({ label: 'Credit Card' });
  await page.field('configurationData').fill('{not json');
  await page.field('displayName').focus();
  await expect(sharedPage.getByText(L.invalidJson)).toBeVisible();
  await expect(page.createButton()).toBeDisabled();
  await page.field('configurationData').fill('{"surcharge": true}');
  await expect(sharedPage.getByText(L.invalidJson)).toHaveCount(0);
  await expect(page.createButton()).toBeEnabled();
});

test('PSGM009 - Verify that Create posts the trimmed method with nulls for blanks, shows a toast and opens the new method (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  const writes = await page.interceptWrites(() => ({ data: { ...METHODS[0], gatewayPaymentMethodId: 901 } }));
  await page.addButton().click();
  await page.field('paymentMethodType').selectOption({ label: 'Debit Card' });
  await page.field('paymentMethodSubtype').selectOption({ label: 'Discover' });
  await page.field('displayName').fill('  Discover Debit  ');
  await page.field('isActive').uncheck();
  await page.field('sortOrder').fill('3');
  await page.field('configurationData').fill('  ');
  await page.createButton().click();
  await page.verifyToast(L.createdToast);
  await sharedPage.waitForURL(`**${L.pageUrl}/51/901`);
  expect(writes).toEqual([{ method: 'POST', path: L.methodsPath(51), body: {
    paymentMethodType: 'DebitCard', paymentMethodSubtype: 'Discover', displayName: 'Discover Debit', isActive: false, sortOrder: 3, configurationData: null,
  } }]);
});

test('PSGM010 - Verify that Cancel on the add page returns to that gateway\'s list without sending anything', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  const writes = await page.interceptWrites();
  await page.addButton().click();
  await page.field('paymentMethodType').selectOption({ label: 'ACH' });
  await sharedPage.getByRole('button', { name: 'Cancel', exact: true }).first().click();
  await sharedPage.waitForURL(`**${L.pageUrl}/51`);
  await expect(page.rowById(901)).toBeVisible();
  expect(writes).toHaveLength(0);
});

// ── Row actions ──────────────────────────────────────────────────────────────

test('PSGM011 - Verify that the toggle puts the method back with only Active flipped and shows "Payment method deactivated / activated successfully." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  const writes = await page.interceptWrites();
  const [active, inactive] = METHODS;
  await page.rowById(active.gatewayPaymentMethodId).getByTitle(L.toggleTitle(true)).click();
  await page.verifyToast(L.toggledToast('deactivated'));
  await page.rowById(inactive.gatewayPaymentMethodId).getByTitle(L.toggleTitle(false)).click();
  await page.verifyToast(L.toggledToast('activated'));
  const body = (m: GatewayPaymentMethod) => ({ paymentMethodType: m.paymentMethodType, paymentMethodSubtype: m.paymentMethodSubtype, displayName: m.displayName,
    isActive: !m.isActive, sortOrder: m.sortOrder, configurationData: m.configurationData });
  expect(writes).toEqual([
    { method: 'PUT', path: `${L.methodsPath(51)}/${active.gatewayPaymentMethodId}`, body: body(active) },
    { method: 'PUT', path: `${L.methodsPath(51)}/${inactive.gatewayPaymentMethodId}`, body: body(inactive) },
  ]);
});

test('PSGM012 - Verify that Delete asks "Are you sure you want to delete "<name>"?", Cancel sends nothing and Delete removes it (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  const writes = await page.interceptWrites();
  const m = METHODS[0];
  await page.rowById(m.gatewayPaymentMethodId).getByTitle(L.deleteTitle, { exact: true }).click();
  expect(await page.confirmDialog()).toEqual({ title: L.deleteConfirmTitle, message: L.deleteConfirmMessage(m.displayName!) });
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  await expect(sharedPage.locator(G.modal)).toHaveCount(0);
  expect(writes).toHaveLength(0);

  await page.rowById(m.gatewayPaymentMethodId).getByTitle(L.deleteTitle, { exact: true }).click();
  await page.modal().getByRole('button', { name: 'Delete' }).click();
  await page.verifyToast(L.deletedToast);
  expect(writes).toEqual([{ method: 'DELETE', path: `${L.methodsPath(51)}/${m.gatewayPaymentMethodId}`, body: null }]);
});

test('PSGM013 - Verify that a method without a display name is named by its type in the delete confirmation (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  await page.interceptWrites();
  await page.rowById(903).getByTitle(L.deleteTitle, { exact: true }).click();
  expect((await page.confirmDialog()).message).toBe(L.deleteConfirmMessage('ApplePay'));
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
});

test('PSGM014 - Verify that Edit opens the method\'s page in edit mode with its values filled in', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openPage(sharedPage);
  await page.selectGateway('Mock Gateway');
  const m = METHODS[0];
  await page.rowById(m.gatewayPaymentMethodId).getByTitle(L.editTitle).click();
  await sharedPage.waitForURL(`**${L.pageUrl}/51/${m.gatewayPaymentMethodId}?edit=true`);
  await expect(page.field('paymentMethodType')).toHaveValue(m.paymentMethodType);
  await expect(page.field('paymentMethodSubtype')).toHaveValue(m.paymentMethodSubtype!);
  await expect(page.field('displayName')).toHaveValue(m.displayName!);
  await expect(page.field('sortOrder')).toHaveValue(String(m.sortOrder));
});
