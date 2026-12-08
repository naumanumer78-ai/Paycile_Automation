import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { AccountInformationPage } from '../../../Pages/superadmin/account-setup/AccountInformationPage';
import { AccountSetupLocators as Hub } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import { AccountInformationLocators as L } from '../../../locators/superadmin/account-setup/AccountInformationLocators';
import config from '../../../config';

// Automated 2026-10-29. Account Setup › Account Information. Uses Nauman Umer Property (the
// read-only org). Saves are mocked (interceptInfoWrites).
const ORG = config.superadminOrgs.readOnlyOrg;

const ACCOUNT_INFO = Hub.cards[1];

async function openHub(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new AccountInformationPage(sharedPage);
  await page.openHub();
  return page;
}

test.afterEach(async ({ sharedPage }) => {
  await new AccountInformationPage(sharedPage).removeMocks();
});

// Accounts are picked from live data: withInfo = a non-root container with saved
// information; withoutInfo = one with none.
async function openAccountInfo(sharedPage: any) {
  const page = await openHub(sharedPage);
  const { containers, savedIds } = await page.openAccountInformation();
  const withInfo = containers.find((c, i) => i > 0 && savedIds.includes(c.accountId))!;
  const withoutInfo = containers.find(c => !savedIds.includes(c.accountId))!;
  return { page, containers, savedIds, withInfo, withoutInfo };
}

const formatUsPhone = (e164: string) => e164.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3');

test('PSAC013 - Verify that Account Information starts with "-- Choose an account --" and "Copy information from" disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  await page.openCard(ACCOUNT_INFO);

  await expect(sharedPage.getByText(L.helperText)).toBeVisible();
  await expect(sharedPage.getByText(L.selectAccountLabel, { exact: true })).toBeVisible();
  await expect(sharedPage.getByRole('button', { name: Hub.chooseAccountPlaceholder })).toBeEnabled();
  await expect(sharedPage.getByText(L.copyFromLabel, { exact: true })).toBeVisible();
  await expect(sharedPage.getByRole('button', { name: L.copyFromPlaceholder })).toBeDisabled();
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
});

test('PSAC030 - Verify that the Select Account dropdown lists every container account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, containers } = await openAccountInfo(sharedPage);
  expect(await page.getDropdownOptions(0)).toEqual([Hub.chooseAccountPlaceholder, ...containers.map(c => c.name)]);
});

test('PSAC031 - Verify that an account with saved information loads all four sections prefilled from the API', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, withInfo } = await openAccountInfo(sharedPage);
  const info = await page.selectInfoAccount(withInfo);
  expect(info).not.toBeNull();

  expect(await page.getSectionHeadings()).toEqual(L.sections);
  await expect(page.infoField('contactName')).toHaveValue(info!.primaryContactName ?? '');
  await expect(page.infoField('email')).toHaveValue(info!.primaryEmail ?? '');
  await expect(page.infoField('phone')).toHaveValue(info!.primaryPhone ? formatUsPhone(info!.primaryPhone) : '');
  await expect(page.infoField('website')).toHaveValue(info!.websiteUrl ?? '');
  await expect(page.infoField('address1')).toHaveValue(info!.address1 ?? '');
  await expect(page.infoField('city')).toHaveValue(info!.city ?? '');
  await expect(page.infoField('state')).toHaveValue(info!.state ?? '');
  await expect(page.infoField('zip')).toHaveValue(info!.zipCode ?? '');
  await expect(page.infoField('country')).toHaveValue(info!.country ?? '');
  await expect(page.infoField('notes')).toHaveValue(info!.notes ?? '');
  await expect(page.saveInfoButton()).toBeEnabled();
});

test('PSAC032 - Verify that an account without saved information shows an empty form with United States as country', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withoutInfo } = await openAccountInfo(sharedPage);
  await page.selectInfoAccount(withoutInfo);

  for (const f of ['contactName', 'email', 'phone', 'website', 'address1', 'city', 'zip', 'notes'] as const) {
    await expect(page.infoField(f), f).toHaveValue('');
  }
  await expect(page.infoField('state').locator('option:checked')).toHaveText('-- Select --');
  await expect(page.infoField('country')).toHaveValue('United States');
});

test('PSAC033 - Verify that "Copy information from" lists accounts with saved information, except the selected one', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, containers, savedIds, withInfo } = await openAccountInfo(sharedPage);
  await page.selectInfoAccount(withInfo);
  await expect(page.accountTreeToggle(1)).toBeEnabled();

  const expected = containers.filter(c => savedIds.includes(c.accountId) && c.accountId !== withInfo.accountId).map(c => c.name);
  expect(await page.getDropdownOptions(1)).toEqual([L.copyFromPlaceholder, ...expected]);
});

test('PSAC034 - Verify that the Account Information text fields have the expected max lengths', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withoutInfo } = await openAccountInfo(sharedPage);
  await page.selectInfoAccount(withoutInfo);
  for (const [field, max] of Object.entries(L.maxLengths)) {
    await expect(page.infoField(field as keyof typeof L.fields), field).toHaveAttribute('maxlength', String(max));
  }
});

test('PSAC035 - Verify that an invalid email and website URL show errors and disable Save', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withInfo } = await openAccountInfo(sharedPage);
  const writes = await page.interceptInfoWrites();
  await page.selectInfoAccount(withInfo);

  await page.infoField('email').fill('bad-email');
  await page.infoField('website').fill('not a url');
  await page.infoField('city').click();

  await expect(sharedPage.getByText(L.invalidEmailError)).toBeVisible();
  await expect(sharedPage.getByText(L.invalidUrlError)).toBeVisible();
  await expect(page.saveInfoButton()).toBeDisabled();
  expect(writes).toHaveLength(0);
});

test('PSAC036 - Verify that Save sends the edited information as a PUT for that account and shows "Account information saved." (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, withInfo } = await openAccountInfo(sharedPage);
  const writes = await page.interceptInfoWrites();
  const info = await page.selectInfoAccount(withInfo);

  await page.infoField('city').fill('Automation City');
  await page.infoField('zip').fill('10001');
  await page.infoField('notes').fill('Saved by automation (mocked)');
  await page.saveInfoButton().click();

  await page.verifyToastContains(L.savedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.infoApi(withInfo.accountId)}$`));
  expect(writes[0].postDataJSON()).toMatchObject({
    city: 'Automation City',
    zipCode: '10001',
    notes: 'Saved by automation (mocked)',
    primaryEmail: info!.primaryEmail,
    primaryPhone: info!.primaryPhone,
    country: info!.country,
  });
});

test('PSAC037 - Verify that "Copy information from" fills the form without saving, and Save writes it to the selected account (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withInfo, withoutInfo } = await openAccountInfo(sharedPage);
  const writes = await page.interceptInfoWrites();
  const source = await page.selectInfoAccount(withInfo);
  await page.selectInfoAccount(withoutInfo);

  await page.copyInfoFrom(withInfo);
  await expect(page.accountTreeToggle(0)).toHaveText(withoutInfo.name);
  await expect(page.infoField('contactName')).toHaveValue(source!.primaryContactName ?? '');
  await expect(page.infoField('city')).toHaveValue(source!.city ?? '');
  expect(writes).toHaveLength(0);

  await page.saveInfoButton().click();
  await page.verifyToastContains(L.savedToast);
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.infoApi(withoutInfo.accountId)}$`));
  expect(writes[0].postDataJSON()).toMatchObject({ primaryContactName: source!.primaryContactName, city: source!.city, primaryEmail: source!.primaryEmail });
});

test('PSAC038 - Verify that Tax id is masked by default and "Show tax id" reveals it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withoutInfo } = await openAccountInfo(sharedPage);
  await page.selectInfoAccount(withoutInfo);

  await page.infoField('taxId').fill('12-3456789');
  await expect(page.infoField('taxId')).toHaveAttribute('type', 'password');
  await sharedPage.getByRole('button', { name: L.showTaxIdButton }).click();
  await expect(page.infoField('taxId')).toHaveAttribute('type', 'text');
  await expect(sharedPage.getByRole('button', { name: L.hideTaxIdButton })).toBeVisible();
});

test('PSAC039 - Verify that the Time zone picker can be searched', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withoutInfo } = await openAccountInfo(sharedPage);
  await page.selectInfoAccount(withoutInfo);

  await sharedPage.locator('.page-wrapper').getByRole('button', { name: L.timeZoneButton }).click();
  await sharedPage.getByPlaceholder(L.timeZoneSearchPlaceholder).fill('Chicago');
  // The offset follows daylight saving: UTC-05:00 in summer, UTC-06:00 in winter.
  await expect(sharedPage.getByText(/\(UTC-0[56]:00\) Central Time \(Chicago\)/)).toBeVisible();
  await expect(sharedPage.getByText('(UTC-11:00) Niue Time')).toHaveCount(0);
  await sharedPage.keyboard.press('Escape');
});

test('PSAC040 - Verify that switching to another account and back discards unsaved Account Information edits', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withInfo, withoutInfo } = await openAccountInfo(sharedPage);
  const info = await page.selectInfoAccount(withInfo);

  await page.infoField('city').fill('Unsaved City');
  await page.selectInfoAccount(withoutInfo);
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);
  await page.selectInfoAccount(withInfo);
  await expect(page.infoField('city')).toHaveValue(info!.city ?? '');
});

// Known bug (found 2026-10-29): Zip code has no format check - letters and 13 digits are
// accepted (one account already has zip "1542333333333" saved).
test('PSAC041 - Verify that a non-numeric Zip code is rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: Zip code accepts letters and any length with no error');
  const { page, withInfo } = await openAccountInfo(sharedPage);
  await page.selectInfoAccount(withInfo);

  await page.infoField('zip').fill('abc');
  await page.infoField('city').click();
  await expect(page.saveInfoButton()).toBeDisabled({ timeout: 5000 });
});

// Was a bug on 2026-10-29 (3-digit phone accepted); fixed - passes since 2026-11-12, test.fail removed 2026-11-18.
test('PSAC042 - Verify that a too-short Primary phone is rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, withInfo } = await openAccountInfo(sharedPage);
  await page.selectInfoAccount(withInfo);

  await page.infoField('phone').fill('123');
  await page.infoField('city').click();
  await expect(page.saveInfoButton()).toBeDisabled({ timeout: 5000 });
});
