import { Page } from '@playwright/test';
import { test, expect } from '../../fixtures/cross-portal/auth';
import { SuperAdminDashboardPage } from '../../Pages/superadmin/dashboard/DashboardPage';
import { AccountInformationPage } from '../../Pages/superadmin/account-setup/AccountInformationPage';
import { DashboardPage } from '../../Pages/client/dashboard/DashboardPage';
import { AccountInfoPage } from '../../Pages/client/account-info/AccountInfoPage';
import { AccountInfoLocators } from '../../locators/client/account-info/AccountInfoLocators';
import { CrossPortalTarget, resolveCrossPortalTarget } from '../../Pages/cross-portal/CrossPortalTarget';

// Cross-portal: Account Information set in the admin portal (Account Setup › Account Information)
// must show on the customer portal's Account Info page. Automated 2026-11-23.
//
// REAL WRITES: XPACI001 really saves new values on the customer's account (for TestCustomer:
// Nauman Umer Property › Commercial, account 36). afterAll puts the original values back through
// the same form. Tax id and country are never touched.
//
// The customer portal shows the saved values raw: phone in E.164 ("+12125551234"), the time zone
// as its IANA id ("America/Chicago"), and the address as "a1, a2, city, state, zip, country".

const STAMP = Date.now();
const N = String(STAMP % 10000).padStart(4, '0');
const NEW = {
  contactName: `XP Contact ${STAMP}`,
  email: `xp.accountinfo.${STAMP}@yopmail.com`,
  phone: `212555${N}`,
  website: `https://xp-${STAMP}.example.com`,
  address1: `${N} Automation Avenue`,
  address2: `Suite ${STAMP % 100}`,
  city: 'Austin',
  state: 'TX',
  zip: '73301',
  notes: `Cross-portal account info check ${STAMP}`,
};
const NEW_TIME_ZONE = { search: 'Chicago', id: 'America/Chicago' };

let target: CrossPortalTarget;
let original: Record<string, any> | null | undefined; // the account's info before the run (for restore)
let saved: Record<string, any>;                       // the info after XPACI001's save (GET)

test.describe.configure({ mode: 'serial', timeout: 300_000 });

// Admin portal: org › Account Setup › Account Information › the target account. Resolves with
// the account's saved information (the GET the form was built from).
async function openTargetInfo(adminPage: Page) {
  await new SuperAdminDashboardPage(adminPage).switchToOrganization(target.orgName);
  const page = new AccountInformationPage(adminPage);
  await page.openHub();
  const { containers } = await page.openAccountInformation();
  const account = containers.find(c => c.accountId === target.accountId);
  expect(account, `account ${target.accountId} is in the Account Information dropdown`).toBeTruthy();
  const info = await page.selectInfoAccount(account!);
  return { page, info };
}

// "+14587455784" -> "4587455784" (the form adds +1 itself); anything else is typed as-is.
const phoneInput = (e164: string | null) => (e164 ?? '').replace(/^\+1(\d{10})$/, '$1');
// "America/Chicago" -> "Chicago", "Pacific/Niue" -> "Niue": what the picker search matches.
const timeZoneSearch = (id: string) => id.split('/').pop()!.replace(/_/g, ' ');
const addressOf = (i: Record<string, any>) =>
  [i.address1, i.address2, i.city, i.state, i.zipCode, i.country].filter(Boolean).join(', ');

test.beforeAll(async ({ clientPage }) => {
  target = await resolveCrossPortalTarget(clientPage);
});

// Clean-up: put back every field XPACI001 changed.
test.afterAll(async ({ adminPage }) => {
  if (original === undefined) return; // nothing was changed
  if (original === null) {
    console.warn(`Account ${target.accountId} had no saved information before the run; leaving the test values (they can't be deleted from the UI).`);
    return;
  }
  const { page } = await openTargetInfo(adminPage);
  await page.fillInfo({
    contactName: original.primaryContactName ?? '', email: original.primaryEmail ?? '', phone: phoneInput(original.primaryPhone),
    website: original.websiteUrl ?? '', address1: original.address1 ?? '', address2: original.address2 ?? '',
    city: original.city ?? '', zip: original.zipCode ?? '', notes: original.notes ?? '',
    ...(original.state ? { state: original.state } : {}),
  });
  if (original.timeZone) await page.pickTimeZone(timeZoneSearch(original.timeZone));
  const body = await page.saveInfo(target.accountId);
  const restored = ['primaryContactName', 'primaryEmail', 'primaryPhone', 'websiteUrl', 'address1', 'address2', 'city', 'state', 'zipCode', 'notes', 'timeZone'];
  for (const key of restored) {
    expect.soft(body[key] ?? null, `restored ${key}`).toEqual(original[key] ?? null);
  }
  console.log(`Clean-up: restored the original Account Information of account ${target.accountId}`);
});

test('XPACI001 - Verify that an admin can update an account\'s information in Account Setup › Account Information', { tag: ['@sanity', '@regression'] }, async ({ adminPage }) => {
  const { page, info } = await openTargetInfo(adminPage);
  original = info;

  await test.step('Edit contact, address, time zone and notes, then Save', async () => {
    await page.fillInfo(NEW);
    await page.pickTimeZone(NEW_TIME_ZONE.search);
    const body = await page.saveInfo(target.accountId);
    expect(body).toMatchObject({
      primaryContactName: NEW.contactName, primaryEmail: NEW.email, primaryPhone: `+1${NEW.phone}`,
      websiteUrl: NEW.website, address1: NEW.address1, address2: NEW.address2, city: NEW.city,
      state: NEW.state, zipCode: NEW.zip, notes: NEW.notes, timeZone: NEW_TIME_ZONE.id,
    });
  });

  await test.step('Reopening the account loads the saved values', async () => {
    const reopened = await openTargetInfo(adminPage);
    saved = reopened.info!;
    expect(saved).toMatchObject({
      primaryContactName: NEW.contactName, primaryEmail: NEW.email, primaryPhone: `+1${NEW.phone}`,
      websiteUrl: NEW.website, address1: NEW.address1, city: NEW.city, state: NEW.state, zipCode: NEW.zip,
      notes: NEW.notes, timeZone: NEW_TIME_ZONE.id,
    });
    await expect(reopened.page.infoField('contactName')).toHaveValue(NEW.contactName);
    await expect(reopened.page.infoField('city')).toHaveValue(NEW.city);
    await expect(reopened.page.timeZoneButton()).toContainText(NEW_TIME_ZONE.search);
  });
});

test('XPACI002 - Verify that the account information saved in the admin portal shows on the customer portal\'s Account Info page', { tag: ['@sanity', '@regression'] }, async ({ clientPage }) => {
  const dashboard = new DashboardPage(clientPage);
  const accountInfo = new AccountInfoPage(clientPage);
  await dashboard.openDashboard();
  await dashboard.selectAllAccounts();
  await dashboard.selectAccount(target.clientTitle);
  await accountInfo.navigateToAccountInfo();

  await expect(accountInfo.accountName()).toHaveText(target.accountName);
  expect(await accountInfo.getFieldValue('Primary Contact')).toBe(NEW.contactName);
  expect(await accountInfo.getFieldValue('Primary Email')).toBe(NEW.email);
  await expect(accountInfo.fieldValue('Primary Email')).toHaveAttribute('href', `mailto:${NEW.email}`);
  expect(await accountInfo.getFieldValue('Primary Phone')).toBe(`+1${NEW.phone}`);
  await expect(accountInfo.fieldValue('Primary Phone')).toHaveAttribute('href', `tel:+1${NEW.phone}`);
  expect(await accountInfo.getFieldValue('Website URL')).toBe(NEW.website);
  expect(await accountInfo.getFieldValue('Time Zone')).toBe(NEW_TIME_ZONE.id);
  expect(await accountInfo.getFieldValue('Address')).toBe(addressOf(saved));
  await expect(accountInfo.fieldValue('Address')).toHaveAttribute('href', `${AccountInfoLocators.mapsSearchUrl}${encodeURIComponent(addressOf(saved))}`);
  expect(await accountInfo.getFieldValue('Notes')).toBe(NEW.notes);

  // The header's account pill shows the same address.
  expect(await accountInfo.getHeaderAddress()).toBe(addressOf(saved));
});
