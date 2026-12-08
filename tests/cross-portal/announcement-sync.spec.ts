import { Page } from '@playwright/test';
import { test, expect } from '../../fixtures/cross-portal/auth';
import { SuperAdminDashboardPage } from '../../Pages/superadmin/dashboard/DashboardPage';
import { AccountAnnouncementsPage, Announcement } from '../../Pages/superadmin/account-setup/AccountAnnouncementsPage';
import { AccountAnnouncementsLocators as L } from '../../locators/superadmin/account-setup/AccountAnnouncementsLocators';
import { DashboardPage } from '../../Pages/client/dashboard/DashboardPage';
import { CrossPortalTarget, resolveCrossPortalTarget } from '../../Pages/cross-portal/CrossPortalTarget';

// Cross-portal: the announcement lifecycle in the admin portal (Account Setup › Announcements)
// must be reflected on the customer portal's dashboard. Automated 2026-11-23.
//
// REAL WRITES: one announcement is created on the customer's account (for TestCustomer:
// Nauman Umer Property › Commercial, account 36), edited, deactivated and deleted. afterAll
// deletes it if a failure left it behind. Messages are unique per run.

const STAMP = Date.now();
const CREATED = { message: `Cross-portal announcement ${STAMP}`, type: 'Critical', apiType: 'danger' };
const EDITED = { message: `Cross-portal announcement ${STAMP} (edited)`, type: 'Informational', apiType: 'info' };

let target: CrossPortalTarget;
let current: string | undefined; // the message our announcement has right now (undefined = gone)

test.describe.configure({ mode: 'serial', timeout: 300_000 });

const isoDate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Admin portal: org › Account Setup › Announcements › the target account.
async function openTargetAnnouncements(adminPage: Page): Promise<{ page: AccountAnnouncementsPage; list: Announcement[] }> {
  await new SuperAdminDashboardPage(adminPage).switchToOrganization(target.orgName);
  const page = new AccountAnnouncementsPage(adminPage);
  await page.openHub();
  const containers = await page.openAnnouncements();
  const account = containers.find(c => c.accountId === target.accountId);
  expect(account, `account ${target.accountId} is in the Announcements dropdown`).toBeTruthy();
  const list = await page.selectAnnouncementAccount(account!);
  return { page, list };
}

// Customer portal: dashboard with the target account selected (a fresh load, so a banner
// closed earlier is shown again). Also resolves with the messages the customer API returned
// (GET /system/announcements/by-customer?accountId=<id>), so "not shown" checks can't pass just
// because the banners haven't rendered yet.
async function openClientDashboard(clientPage: Page): Promise<{ dashboard: DashboardPage; messages: string[] }> {
  const dashboard = new DashboardPage(clientPage);
  await dashboard.openDashboard();
  await dashboard.selectAllAccounts();
  const announcements = clientPage.waitForResponse(r => r.request().method() === "GET"
    && new URL(r.url()).pathname.endsWith("/api/v1/system/announcements/by-customer")
    && new URL(r.url()).searchParams.get("accountId") === String(target.accountId), { timeout: 60_000 });
  await dashboard.selectAccount(target.clientTitle);
  const messages = ((await (await announcements).json()).data as { message: string }[]).map(a => a.message);
  return { dashboard, messages };
}

const banner = (dashboard: DashboardPage, message: string) =>
  dashboard.announcementAlerts().filter({ hasText: message });

test.beforeAll(async ({ clientPage }) => {
  target = await resolveCrossPortalTarget(clientPage);
});

test.afterAll(async ({ adminPage }) => {
  if (!current) return;
  const { page } = await openTargetAnnouncements(adminPage);
  if (await page.rowWithMessage(current).count()) {
    await page.deleteAnnouncement(target.accountId, current);
    console.log(`Clean-up: deleted announcement "${current}"`);
  }
});

test('XPANN001 - Verify that an admin can create an active announcement for the customer\'s account', { tag: ['@sanity', '@regression'] }, async ({ adminPage }) => {
  // Same page-object calls as the superadmin suite's PSAC049, without the mock.
  const { page } = await openTargetAnnouncements(adminPage);
  const created = adminPage.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/api/v1/system/announcements'));
  await page.openAddAnnouncement();
  await page.fillAnnouncement({ message: CREATED.message, type: CREATED.type, startDate: isoDate(0), endDate: isoDate(7) });
  await page.clickModalButton(L.createButton);
  const response = await created;
  expect(response.ok(), `POST announcement -> ${response.status()}`).toBe(true);
  current = CREATED.message;
  expect(response.request().postDataJSON()).toEqual({
    accountId: target.accountId, message: CREATED.message, type: CREATED.apiType, isActive: true,
    startDate: isoDate(0), endDate: isoDate(7),
  });
  await page.verifyToastContains(L.createdToast);
  await page.verifyModalClosed();

  // The table now lists it as Critical and active.
  const row = page.rowWithMessage(CREATED.message);
  await expect(row).toBeVisible();
  const [cells] = (await page.getAnnouncementRows()).filter(r => r.message === CREATED.message);
  expect(cells).toMatchObject({ message: CREATED.message, type: CREATED.type });
});

test('XPANN002 - Verify that the announcement created in the admin portal is shown on the customer portal dashboard', { tag: ['@sanity', '@regression'] }, async ({ clientPage }) => {
  // Customer portal functions from the client suite (DashboardPage, as in PCD005).
  const { dashboard, messages } = await openClientDashboard(clientPage);
  expect(messages, 'customer announcements API').toContain(CREATED.message);
  const alert = banner(dashboard, CREATED.message);
  await expect(alert).toHaveCount(1);
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Close' })).toBeVisible();
  expect(await dashboard.isAnnouncementBannerVisible(CREATED.message), 'banner is above "Make a Payment"').toBe(true);
});

test('XPANN003 - Verify that editing the announcement\'s message in the admin portal updates it on the customer portal', { tag: ['@regression'] }, async ({ adminPage, clientPage }) => {
  const { page } = await openTargetAnnouncements(adminPage);
  const list = await page.editAnnouncement(target.accountId, CREATED.message, { message: EDITED.message, type: EDITED.type });
  current = EDITED.message;
  expect(list.find(a => a.message === EDITED.message)).toMatchObject({ type: EDITED.apiType, isActive: true });
  await expect(page.rowWithMessage(EDITED.message)).toContainText(EDITED.type);

  const { dashboard, messages } = await openClientDashboard(clientPage);
  expect(messages).toContain(EDITED.message);
  expect(messages).not.toContain(CREATED.message);
  await expect(banner(dashboard, EDITED.message)).toBeVisible();
  // The edited text contains the old one, so one matching banner means the old text isn't shown too.
  await expect(banner(dashboard, CREATED.message)).toHaveCount(1);
});

test('XPANN004 - Verify that deactivating the announcement in the admin portal hides it on the customer portal', { tag: ['@regression'] }, async ({ adminPage, clientPage }) => {
  const { page } = await openTargetAnnouncements(adminPage);
  const list = await page.editAnnouncement(target.accountId, EDITED.message, { active: false });
  expect(list.find(a => a.message === EDITED.message)?.isActive).toBe(false);

  const { dashboard, messages } = await openClientDashboard(clientPage);
  expect(messages).not.toContain(EDITED.message);
  await expect(banner(dashboard, EDITED.message)).toHaveCount(0);
});

test('XPANN005 - Verify that deleting the announcement removes it from the admin portal and the customer portal', { tag: ['@regression'] }, async ({ adminPage, clientPage }) => {
  const { page } = await openTargetAnnouncements(adminPage);
  const list = await page.deleteAnnouncement(target.accountId, EDITED.message);
  current = undefined;
  expect(list.map(a => a.message)).not.toContain(EDITED.message);
  await expect(page.rowWithMessage(EDITED.message)).toHaveCount(0);

  const { dashboard, messages } = await openClientDashboard(clientPage);
  expect(messages).not.toContain(EDITED.message);
  await expect(banner(dashboard, EDITED.message)).toHaveCount(0);
});
