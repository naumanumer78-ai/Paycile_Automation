import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { SystemCatalogPage, ServiceDefinition } from '../../../Pages/superadmin/system-catalog/SystemCatalogPage';
import { SystemCatalogLocators as L } from '../../../locators/superadmin/system-catalog/SystemCatalogLocators';
import config from '../../../config';

// System Catalog (/system-catalog). Written 2026-11-06.
// These service definitions are what every organization copies from, so create / edit /
// activate / deactivate / delete are ALWAYS mocked (interceptWrites). Live tests only read the
// list and open / cancel the forms.

const sys = (id: number, code: string, name: string, billing: string, unit: string | null, isActive = true, description: string | null = null): ServiceDefinition =>
  ({ serviceDefinitionId: id, organizationId: null, isSystemDefined: true, code, name, description, defaultBillingType: billing, defaultUnitOfMeasure: unit, isActive });

const ITEMS: ServiceDefinition[] = [
  sys(901, 'MOCK_RECUR', 'Mock Recurring', 'Recurring', 'Month', true, 'Charged every month.'),
  sys(902, 'MOCK_ONCE', 'Mock One Time', 'OneTime', null),
  sys(903, 'MOCK_EITHER', 'Mock Either Way', 'RecurringOrOneTime', 'Space', false),
  sys(904, 'MOCK_USAGE', 'Mock Usage', 'UsageBased', 'Hour'),
  sys(905, 'MOCK_ODD', 'Mock Unknown Type', 'Weekly', null),
  // An organization's own copy: the API returns it, the page must hide it.
  { ...sys(906, 'ORG_COPY', 'Org Copy', 'Recurring', null), organizationId: 26, isSystemDefined: false },
];

let orgReady = false;
async function setup(sharedPage: any): Promise<SystemCatalogPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new SystemCatalogPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new SystemCatalogPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

// ── List ────────────────────────────────────────────────────────────────────

test('PSSC001 - Verify that the page shows its title, breadcrumb, description, search, Add System Service and the table headers', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(page.pageTitle()).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
  await expect(sharedPage.locator(L.cardTitle)).toHaveText(L.heading);
  await expect(sharedPage.locator(L.root).getByText(L.intro)).toBeVisible();
  await expect(sharedPage.locator(L.search)).toHaveValue('');
  await expect(sharedPage.locator(L.root).getByRole('button', { name: L.addButton })).toBeEnabled();
  expect(await page.getHeaders()).toEqual(L.headers);
});

test('PSSC002 - Verify that the live table lists exactly the API\'s system-defined services, in order, and hides organization copies', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const response = sharedPage.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname === L.api.list, { timeout: 30000 });
  await page.open();
  const all: ServiceDefinition[] = (await (await response).json()).data;
  const system = all.filter(s => s.isSystemDefined);
  expect(system.length, 'dev has system services').toBeGreaterThan(0);
  expect(all.length, 'dev also has organization copies').toBeGreaterThan(system.length);

  const label = (v: string) => L.billingTypes.find(b => b.value === v)?.label ?? '-';
  expect(await page.getRows()).toEqual(system.map(s => ({
    code: s.code, name: s.name, billing: label(s.defaultBillingType), unit: s.defaultUnitOfMeasure || '-', status: s.isActive ? 'Active' : 'Inactive',
  })));
});

test('PSSC003 - Verify the billing-type labels, "-" for an unknown type or missing unit, and the Active / Inactive badges (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList({ data: ITEMS });
  await page.open();
  expect(await page.getRows()).toEqual([
    { code: 'MOCK_RECUR', name: 'Mock Recurring', billing: 'Recurring', unit: 'Month', status: 'Active' },
    { code: 'MOCK_ONCE', name: 'Mock One Time', billing: 'One-Time', unit: '-', status: 'Active' },
    { code: 'MOCK_EITHER', name: 'Mock Either Way', billing: 'Recurring or One-Time', unit: 'Space', status: 'Inactive' },
    { code: 'MOCK_USAGE', name: 'Mock Usage', billing: 'Usage-Based', unit: 'Hour', status: 'Active' },
    { code: 'MOCK_ODD', name: 'Mock Unknown Type', billing: '-', unit: '-', status: 'Active' },
  ]);
  await expect(page.row('MOCK_RECUR').locator('td').nth(4).locator('.badge')).toHaveClass(new RegExp(L.status.active.badge));
  await expect(page.row('MOCK_EITHER').locator('td').nth(4).locator('.badge')).toHaveClass(new RegExp(L.status.inactive.badge));
  await expect(page.row('MOCK_RECUR').locator('td').first().locator('.badge')).toHaveText('MOCK_RECUR');
});

test('PSSC004 - Verify that search filters by code or name (case-insensitive, partial, trimmed) and clearing it restores the list', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList({ data: ITEMS });
  await page.open();
  const codes = async () => (await page.getRows()).map(r => r.code);

  await page.search('mock_us');
  expect(await codes()).toEqual(['MOCK_USAGE']);
  await page.search('  either WAY ');
  expect(await codes()).toEqual(['MOCK_EITHER']);
  await page.search('time');
  expect(await codes()).toEqual(['MOCK_ONCE']);
  await page.search('org copy');
  await expect(sharedPage.locator(L.table)).toHaveCount(0);
  // Observation: a search with no match reuses the "nothing configured" text.
  await expect(sharedPage.locator(L.root).getByText(L.empty)).toBeVisible();
  await page.search('');
  expect(await codes()).toHaveLength(5);
});

test('PSSC005 - Verify the empty state when there are no system-defined services (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList({ data: [ITEMS[5]] });
  await page.open();
  await expect(sharedPage.locator(L.root).getByText(L.empty)).toBeVisible();
  await expect(sharedPage.locator(L.table)).toHaveCount(0);
});

test('PSSC006 - Verify that a failed load shows "Failed to load the system catalog." (mocked 500)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList({ status: 500, error: 'boom' });
  await page.open();
  await page.verifyToast(L.loadFailed);
  await expect(sharedPage.locator(L.table)).toHaveCount(0);
});

test('PSSC007 - Verify the row menu: Edit details, Deactivate for an active service / Activate for an inactive one, and Delete', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList({ data: ITEMS });
  await page.open();
  const items = async (code: string) => {
    const menu = await page.openMenu(code);
    const t = (await menu.locator('button').allInnerTexts()).map(s => s.trim());
    await sharedPage.keyboard.press('Escape');
    await expect(sharedPage.locator(L.openMenu)).toHaveCount(0);
    return t;
  };
  expect(await items('MOCK_RECUR')).toEqual([L.menu.edit, L.menu.deactivate, L.menu.delete]);
  expect(await items('MOCK_EITHER')).toEqual([L.menu.edit, L.menu.activate, L.menu.delete]);
  await expect(sharedPage.locator(`${L.openMenu} .text-danger`)).toHaveCount(0);
});

// ── Add ─────────────────────────────────────────────────────────────────────

test('PSSC008 - Verify the Add System Service form: labels, placeholders, defaults, no Active toggle, and X closes it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const writes = await page.interceptWrites();
  await page.open();
  await page.openAdd();
  await expect(page.modal().locator('.modal-title')).toHaveText(L.addTitle);
  expect((await page.modal().locator('label.form-label').allInnerTexts()).map(t => t.trim())).toEqual(L.labels);
  for (const [f, ph] of Object.entries(L.placeholders)) await expect(page.field(f as keyof typeof L.fields), f).toHaveAttribute('placeholder', ph);
  for (const f of ['code', 'name', 'description', 'unit'] as const) await expect(page.field(f), f).toHaveValue('');
  await expect(page.field('code')).not.toHaveAttribute('readonly');
  expect((await page.field('billingType').locator('option').allInnerTexts()).map(t => t.trim())).toEqual(L.billingTypes.map(b => b.label));
  expect(await page.selectedBillingType()).toBe('Recurring');
  await expect(page.field('unit')).toHaveAttribute('maxlength', '50');
  await expect(page.field('active')).toHaveCount(0);
  await expect(page.submit()).toHaveText(L.createButton);
  await expect(page.submit()).toBeEnabled();
  expect(await page.getFieldErrors()).toEqual([]);

  await page.modal().locator('.btn-close').click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('PSSC009 - Verify that Create with an empty form shows "Code is required." and "Name is required." and sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const writes = await page.interceptWrites();
  await page.open();
  await page.openAdd();
  await page.submit().click();
  expect(await page.getFieldErrors()).toEqual([L.msg.codeRequired, L.msg.nameRequired]);
  await expect(page.field('code')).toHaveClass(/ng-invalid/);
  await expect(page.modal()).toBeVisible();
  expect(writes).toEqual([]);

  await page.field('code').fill('X');
  await page.field('name').fill('Y');
  expect(await page.getFieldErrors()).toEqual([]);
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('PSSC010 - Verify that Create posts the trimmed values (null for blanks), toasts "Service added to the platform catalog.", closes and reloads', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const calls = await page.mockList({ data: ITEMS });
  const writes = await page.interceptWrites(() => ({ data: { serviceDefinitionId: 950 } }));
  await page.open();
  await page.openAdd();
  await page.field('code').fill('  QA_HOURLY ');
  await page.field('name').fill(' QA Hourly Service  ');
  await page.field('description').fill('   ');
  await page.field('billingType').selectOption({ label: 'Usage-Based' });
  await page.field('unit').fill(' Hour ');
  await page.submit().click();

  await page.verifyToast(L.msg.created);
  expect(writes).toEqual([{ method: 'POST', path: L.api.create, body: {
    code: 'QA_HOURLY', name: 'QA Hourly Service', description: null, defaultBillingType: 'UsageBased', defaultUnitOfMeasure: 'Hour',
  } }]);
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  await expect.poll(calls).toBe(2);
});

test('PSSC011 - Verify that a Code over 50 characters gets a length message', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // BUG: the code control has maxLength(50) but no maxlength attribute and only one message, so
  // a 60-character code shows "Code is required." while the field is clearly filled in.
  test.fail();
  const page = await setup(sharedPage);
  const writes = await page.interceptWrites();
  await page.open();
  await page.openAdd();
  await page.field('code').fill('X'.repeat(60));
  await page.field('name').fill('Long Code');
  await page.submit().click();
  expect(writes).toEqual([]);
  const errors = await page.getFieldErrors();
  expect(errors).toHaveLength(1);
  expect(errors[0]).not.toBe(L.msg.codeRequired);
});

test('PSSC012 - Verify that a Description over 1000 characters tells the user why Create does nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // BUG: description has maxLength(1000) but no maxlength attribute and no message. Create is
  // silently ignored: no error, no toast, the modal just stays open.
  test.fail();
  const page = await setup(sharedPage);
  const writes = await page.interceptWrites();
  await page.open();
  await page.openAdd();
  await page.field('code').fill('LONG_DESC');
  await page.field('name').fill('Long Description');
  await page.field('description').fill('d'.repeat(1001));
  await page.submit().click();
  await page.waitForTime(1000);
  expect(writes).toEqual([]);
  await expect(page.modal()).toBeVisible();
  expect(await page.getFieldErrors()).not.toEqual([]);
});

test('PSSC013 - Verify that a Name of only spaces is rejected as "Name is required."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // BUG: Validators.required doesn't trim, so "   " passes and the request carries name "".
  test.fail();
  const page = await setup(sharedPage);
  await page.mockList({ data: ITEMS });
  const writes = await page.interceptWrites();
  await page.open();
  await page.openAdd();
  await page.field('code').fill('SPACES');
  await page.field('name').fill('   ');
  await page.submit().click();
  await page.waitForTime(1000);
  expect(writes, 'request sent: ' + JSON.stringify(writes)).toEqual([]);
  expect(await page.getFieldErrors()).toEqual([L.msg.nameRequired]);
});

test('PSSC014 - Verify that a failed Create shows the API\'s error (or the fallback) and keeps the form open with its values', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList({ data: ITEMS });
  let n = 0;
  const writes = await page.interceptWrites(() => (++n === 1 ? { status: 409, error: 'A system service with code PARKING already exists.' } : { status: 500 }));
  await page.open();
  await page.openAdd();
  await page.field('code').fill('PARKING');
  await page.field('name').fill('Parking Again');
  for (const expected of ['A system service with code PARKING already exists.', L.msg.saveFailed]) {
    await page.submit().click();
    await page.verifyToast(expected);
    await expect(page.modal()).toBeVisible();
    await expect(page.field('code')).toHaveValue('PARKING');
    await expect(page.submit()).toBeEnabled();
  }
  expect(writes).toHaveLength(2);
});

// ── Edit ────────────────────────────────────────────────────────────────────

test('PSSC015 - Verify that Edit details (live) opens "Edit Service" pre-filled from the API, with a read-only code and an Active box; Cancel sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const writes = await page.interceptWrites();
  const response = sharedPage.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname === L.api.list, { timeout: 30000 });
  await page.open();
  const first = ((await (await response).json()).data as ServiceDefinition[]).find(s => s.isSystemDefined)!;

  await page.menuAction(first.code, L.menu.edit);
  await expect(page.modal().locator('.modal-title')).toHaveText(L.editTitle);
  await expect(page.field('code')).toHaveValue(first.code);
  await expect(page.field('code')).toHaveAttribute('readonly', '');
  await expect(page.field('name')).toHaveValue(first.name);
  await expect(page.field('description')).toHaveValue(first.description ?? '');
  expect(await page.selectedBillingType()).toBe(L.billingTypes.find(b => b.value === first.defaultBillingType)!.label);
  await expect(page.field('unit')).toHaveValue(first.defaultUnitOfMeasure ?? '');
  if (first.isActive) await expect(page.field('active')).toBeChecked(); else await expect(page.field('active')).not.toBeChecked();
  await expect(page.submit()).toHaveText(L.saveButton);

  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('PSSC016 - Verify that Save Changes sends a PUT without the code, trims values, nulls blanks, carries Active, toasts "Service updated." and reloads', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const calls = await page.mockList({ data: ITEMS });
  const writes = await page.interceptWrites();
  await page.open();
  await page.menuAction('MOCK_RECUR', L.menu.edit);
  await expect(page.field('description')).toHaveValue('Charged every month.');
  await page.field('name').fill('  Mock Recurring Renamed ');
  await page.field('description').fill('');
  await page.field('billingType').selectOption({ label: 'Recurring or One-Time' });
  await page.field('unit').fill('  ');
  await page.field('active').uncheck();
  await page.submit().click();

  await page.verifyToast(L.msg.updated);
  expect(writes).toEqual([{ method: 'PUT', path: L.api.item(901), body: {
    name: 'Mock Recurring Renamed', description: null, defaultBillingType: 'RecurringOrOneTime', defaultUnitOfMeasure: null, isActive: false,
  } }]);
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  await expect.poll(calls).toBe(2);
});

// ── Activate / Deactivate ───────────────────────────────────────────────────

test('PSSC017 - Verify that Deactivate / Activate re-send the service with only isActive flipped (no confirmation) and toast', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const calls = await page.mockList({ data: ITEMS });
  const writes = await page.interceptWrites();
  await page.open();

  await page.menuAction('MOCK_RECUR', L.menu.deactivate);
  await page.verifyToast(L.msg.deactivated);
  await page.menuAction('MOCK_EITHER', L.menu.activate);
  await page.verifyToast(L.msg.activated);
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toEqual([
    { method: 'PUT', path: L.api.item(901), body: { name: 'Mock Recurring', description: 'Charged every month.', defaultBillingType: 'Recurring', defaultUnitOfMeasure: 'Month', isActive: false } },
    { method: 'PUT', path: L.api.item(903), body: { name: 'Mock Either Way', description: null, defaultBillingType: 'RecurringOrOneTime', defaultUnitOfMeasure: 'Space', isActive: true } },
  ]);
  await expect.poll(calls).toBe(3);
});

test('PSSC018 - Verify that a failed status change shows the API\'s error, or "Failed to update status."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList({ data: ITEMS });
  let n = 0;
  const writes = await page.interceptWrites(() => (++n === 1 ? { status: 400, error: 'Service is in use.' } : { status: 500 }));
  await page.open();
  for (const expected of ['Service is in use.', L.msg.toggleFailed]) {
    await page.menuAction('MOCK_ONCE', L.menu.deactivate);
    await page.verifyToast(expected);
  }
  expect(writes).toHaveLength(2);
  expect((await page.getRows()).find(r => r.code === 'MOCK_ONCE')!.status).toBe('Active');
});

// ── Delete ──────────────────────────────────────────────────────────────────

test('PSSC019 - Verify the Delete confirmation; Cancel sends nothing, Delete sends one DELETE, toasts "Service deleted." and reloads', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const calls = await page.mockList({ data: ITEMS });
  const writes = await page.interceptWrites();
  await page.open();

  await page.menuAction('MOCK_USAGE', L.menu.delete);
  await expect(page.modal().locator('.modal-title')).toHaveText(L.deleteTitle('Mock Usage'));
  await expect(page.modal().locator('.modal-body')).toHaveText(L.deleteText);
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toEqual([]);

  await page.menuAction('MOCK_USAGE', L.menu.delete);
  await page.modal().getByRole('button', { name: 'Delete', exact: true }).click();
  await page.verifyToast(L.msg.deleted);
  expect(writes).toEqual([{ method: 'DELETE', path: L.api.item(904), body: null }]);
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  await expect.poll(calls).toBe(2);
});

test('PSSC020 - Verify that a blocked Delete shows the reason inside the dialog (API error, else the "still copied" fallback) and keeps it open', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockList({ data: ITEMS });
  let n = 0;
  const writes = await page.interceptWrites(() => (++n === 1 ? { status: 409, error: 'Service is copied into 3 organization catalogs.' } : { status: 500 }));
  await page.open();
  await page.menuAction('MOCK_ONCE', L.menu.delete);
  for (const expected of ['Service is copied into 3 organization catalogs.', L.msg.deleteFailed]) {
    await page.modal().getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(sharedPage.locator(L.deleteError)).toHaveText(expected);
    await expect(page.modal()).toBeVisible();
    await expect(page.modal().getByRole('button', { name: 'Delete', exact: true })).toBeEnabled();
  }
  expect(writes).toHaveLength(2);

  // Reopening starts without the old error.
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.menuAction('MOCK_ONCE', L.menu.delete);
  await expect(sharedPage.locator(L.deleteError)).toHaveCount(0);
});
