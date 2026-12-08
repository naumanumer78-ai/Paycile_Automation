import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { AccountBrandingPage, Branding } from '../../../Pages/superadmin/account-setup/AccountBrandingPage';
import { ContainerAccount } from '../../../Pages/superadmin/account-setup/AccountSetupPage';
import { AccountSetupLocators as Hub } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import { AccountBrandingLocators as L } from '../../../locators/superadmin/account-setup/AccountBrandingLocators';
import config from '../../../config';

// Automated 2026-10-29. Account Setup › Account Branding. Uses Nauman Umer Property (the
// read-only org). Every branding write is mocked (interceptBrandingWrites). Turning "Use
// Parent Branding" ON saves immediately with no confirm, so the toggle is never clicked unmocked.
const ORG = config.superadminOrgs.readOnlyOrg;

const BRANDING = Hub.cards[0];

async function openHub(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new AccountBrandingPage(sharedPage);
  await page.openHub();
  return page;
}

test.afterEach(async ({ sharedPage }) => {
  await new AccountBrandingPage(sharedPage).removeMocks();
});

// Test containers are picked from live data so the suite survives data changes:
// custom = has its own branding record; inherited = a non-root container with none.
async function openBranding(sharedPage: any) {
  const page = await openHub(sharedPage);
  const { containers, brandings } = await page.openBranding();
  const own = (c: ContainerAccount) => brandings.find(b => b.accountId === c.accountId);
  const custom = containers.find(c => { const b = own(c); return b && !b.useParentBranding && !b.usePaycileBranding; });
  const inherited = containers.find((c, i) => i > 0 && !own(c));
  return { page, containers, brandings, root: containers[0], custom: custom!, customBranding: own(custom!) as Branding, inherited: inherited! };
}

test('PSAC012 - Verify that Account Branding lists every container account from the tree and starts with no account selected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  const tree = await page.captureTree(() => page.openCard(BRANDING));
  const containers = AccountBrandingPage.containerAccounts(tree);
  expect(containers.length).toBeGreaterThan(0);

  await expect(sharedPage.getByText(L.helperText)).toBeVisible();
  await expect(page.brandingSearch()).toBeVisible();
  await expect(page.brandingAccountButtons()).toHaveCount(containers.length);
  for (const c of containers) {
    await expect(page.brandingAccountButtons().filter({ hasText: c.name }).first()).toBeVisible();
  }
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
});

test('PSAC017 - Verify that branding search filters containers by name or path, case-insensitively', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, containers } = await openBranding(sharedPage);
  for (const q of ['RESID', 'sub']) {
    await page.searchBranding(q);
    const expected = containers.filter(c => c.path.toLowerCase().includes(q.toLowerCase())).map(c => c.path);
    expect(expected.length).toBeGreaterThan(0);
    expect(await page.getVisibleBrandingPaths()).toEqual(expected);
  }
});

test('PSAC018 - Verify that a branding search with no match shows "No container accounts found."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openBranding(sharedPage);
  await page.searchBranding('zzz-no-such-container');
  await expect(sharedPage.getByText(L.noAccountsText)).toBeVisible();
  await expect(page.brandingAccountButtons()).toHaveCount(0);
});

// A branding record alone isn't enough: the root's record has usePaycileBranding=true and
// shows no badge. "Set" means custom branding (neither Paycile nor parent).
test('PSAC019 - Verify that the "Set" badge appears only on containers with their own custom branding', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, containers, brandings } = await openBranding(sharedPage);
  const isCustom = (b: Branding) => !b.usePaycileBranding && !b.useParentBranding;
  const expected = containers.filter(c => brandings.some(b => b.accountId === c.accountId && isCustom(b))).map(c => c.path);
  expect(expected.length).toBeGreaterThan(0);
  expect(await page.getContainersWithSetBadge()).toEqual(expected);
});

test('PSAC020 - Verify that a custom-branded container shows "Use Parent Branding" off, editable fields prefilled from its branding, and Save Branding', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, custom, customBranding: b } = await openBranding(sharedPage);
  await page.selectBrandingContainer(custom);

  await expect(sharedPage.locator('.page-wrapper p.small').first()).toHaveText(custom.path);
  expect(await page.getBrandingToggleLabel()).toBe(L.useParentBrandingLabel);
  await expect(page.brandingToggle()).not.toBeChecked();
  await page.verifyBrandingFieldsDisabled(false);
  await expect(page.saveBrandingButton()).toBeVisible();

  await expect(page.brandingField('domain')).toHaveValue(b.tenantDomain);
  await expect(page.brandingField('font')).toHaveValue(b.font);
  await expect(page.brandingField('primary')).toHaveValue(b.primaryColor.toLowerCase());
  await expect(page.brandingField('secondary')).toHaveValue(b.secondaryColor.toLowerCase());
  await expect(page.brandingField('tertiary')).toHaveValue(b.tertiaryColor.toLowerCase());
  await expect(page.brandingField('fromName')).toHaveValue(b.fromName ?? '');
  await expect(page.brandingField('fromAddress')).toHaveValue(b.fromAddress ?? '');
  expect(await page.getTintResult()).toBe(b.primaryTintColor);
});

test('PSAC021 - Verify that a container without its own branding inherits: "Use Parent Branding" on, all fields disabled, no Save', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, inherited } = await openBranding(sharedPage);
  await page.selectBrandingContainer(inherited);

  expect(await page.getBrandingToggleLabel()).toBe(L.useParentBrandingLabel);
  await expect(page.brandingToggle()).toBeChecked();
  await page.verifyBrandingFieldsDisabled(true);
  await expect(page.saveBrandingButton()).toHaveCount(0);
});

test('PSAC022 - Verify that the root container offers "Use Paycile Branding" instead of "Use Parent Branding"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openBranding(sharedPage);
  await page.selectBrandingContainer(root);

  expect(await page.getBrandingToggleLabel()).toBe(L.usePaycileBrandingLabel);
  if (await page.brandingToggle().isChecked()) {
    await page.verifyBrandingFieldsDisabled(true);
    await expect(page.saveBrandingButton()).toHaveCount(0);
  }
});

test('PSAC023 - Verify that Primary Tint base color and alpha update the rgba() result live', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, custom } = await openBranding(sharedPage);
  await page.selectBrandingContainer(custom);

  await page.brandingField('tintBase').fill('#ff0000');
  await page.brandingField('tintAlpha').fill('0.5');
  await expect.poll(() => page.getTintResult()).toBe('rgba(255, 0, 0, 0.5)');
});

test('PSAC024 - Verify that empty Domain and Font and an invalid From Address show errors and disable Save Branding', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, custom } = await openBranding(sharedPage);
  const writes = await page.interceptBrandingWrites();
  await page.selectBrandingContainer(custom);

  await page.brandingField('domain').fill('');
  await page.brandingField('font').fill('');
  await page.brandingField('fromAddress').fill('not-an-email');
  await page.brandingField('fromAddress').blur();

  await expect(sharedPage.getByText(L.domainRequiredError)).toBeVisible();
  await expect(sharedPage.getByText(L.fontRequiredError)).toBeVisible();
  await expect(sharedPage.getByText(L.invalidEmailError)).toBeVisible();
  await expect(page.saveBrandingButton()).toBeDisabled();
  expect(writes).toHaveLength(0);
});

test('PSAC025 - Verify that a Domain without http:// or https:// is rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, custom } = await openBranding(sharedPage);
  await page.selectBrandingContainer(custom);

  await page.brandingField('domain').fill('lakeside.paycile.com');
  await page.brandingField('domain').blur();
  await expect(sharedPage.getByText(L.invalidDomainError)).toBeVisible();
  await expect(page.saveBrandingButton()).toBeDisabled();
});

test('PSAC026 - Verify that Save Branding sends a multipart PUT for that branding and shows "Branding saved." (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, custom, customBranding } = await openBranding(sharedPage);
  const writes = await page.interceptBrandingWrites();
  await page.selectBrandingContainer(custom);

  await page.brandingField('font').fill('Arial');
  await page.brandingField('fromName').fill('Automation Brand');
  await page.saveBrandingButton().click();

  await page.verifyToastContains(L.savedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/api/v1/tenants/brandings/${customBranding.brandingId}$`));
  expect(AccountBrandingPage.parseMultipart(writes[0])).toMatchObject({
    AccountId: String(custom.accountId),
    Font: 'Arial',
    FromName: 'Automation Brand',
    TenantDomain: customBranding.tenantDomain,
    UseParentBranding: 'false',
  });
});

test('PSAC027 - Verify that turning "Use Parent Branding" on saves immediately (no confirm) with UseParentBranding=true (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, custom, customBranding } = await openBranding(sharedPage);
  const writes = await page.interceptBrandingWrites();
  await page.selectBrandingContainer(custom);

  await page.clickBrandingToggle();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/api/v1/tenants/brandings/${customBranding.brandingId}$`));
  expect(AccountBrandingPage.parseMultipart(writes[0])).toMatchObject({ AccountId: String(custom.accountId), UseParentBranding: 'true' });
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);
  await expect(page.brandingToggle()).toBeChecked();
  await page.verifyBrandingFieldsDisabled(true);
});

test('PSAC028 - Verify that turning "Use Parent Branding" off enables custom fields without saving, and Save then POSTs a new branding (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, inherited } = await openBranding(sharedPage);
  const writes = await page.interceptBrandingWrites();
  await page.selectBrandingContainer(inherited);

  await page.clickBrandingToggle();
  await expect(page.brandingToggle()).not.toBeChecked();
  await page.verifyBrandingFieldsDisabled(false);
  await expect(page.saveBrandingButton()).toBeEnabled();
  expect(writes).toHaveLength(0);

  await page.saveBrandingButton().click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(/\/api\/v1\/tenants\/brandings$/);
  expect(AccountBrandingPage.parseMultipart(writes[0])).toMatchObject({ AccountId: String(inherited.accountId), UseParentBranding: 'false', UsePaycileBranding: 'false' });
});

test('PSAC029 - Verify that switching to another container and back discards unsaved branding edits', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, custom, customBranding, inherited } = await openBranding(sharedPage);
  await page.selectBrandingContainer(custom);

  await page.brandingField('font').fill('Unsaved Font');
  await page.selectBrandingContainer(inherited);
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);
  await page.selectBrandingContainer(custom);
  await expect(page.brandingField('font')).toHaveValue(customBranding.font);
});
