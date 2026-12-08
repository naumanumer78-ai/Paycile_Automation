import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { AccountAnnouncementsPage, Announcement } from '../../../Pages/superadmin/account-setup/AccountAnnouncementsPage';
import { AccountSetupLocators as Hub } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import { AccountAnnouncementsLocators as L } from '../../../locators/superadmin/account-setup/AccountAnnouncementsLocators';
import config from '../../../config';

// Automated 2026-10-29. Account Setup › Announcements (page title "Account Announcements").
// Not the same page as tests/superadmin/announcements.spec.ts. Uses Nauman Umer Property (the
// read-only org). Create / Save Changes / Delete are mocked (interceptAnnouncementWrites).
// Tests use the root account, which owns the org-wide announcement that child accounts inherit.
const ORG = config.superadminOrgs.readOnlyOrg;

const ANNOUNCEMENTS = Hub.cards[2];

async function openHub(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new AccountAnnouncementsPage(sharedPage);
  await page.openHub();
  return page;
}

test.afterEach(async ({ sharedPage }) => {
  await new AccountAnnouncementsPage(sharedPage).removeMocks();
});

async function openAnnouncements(sharedPage: any) {
  const page = await openHub(sharedPage);
  const containers = await page.openAnnouncements();
  return { page, containers, root: containers[0], child: containers[1] };
}

const mmddyyyy = (d: Date, utc: boolean) => {
  const [m, day, y] = utc ? [d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCFullYear()] : [d.getMonth() + 1, d.getDate(), d.getFullYear()];
  return `${String(m).padStart(2, '0')}/${String(day).padStart(2, '0')}/${y}`;
};
// Relative, because the form rejects an end date in the past.
const isoInDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

test('PSAC014 - Verify that Announcements starts with "Add Announcement" disabled until an account is chosen', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await openHub(sharedPage);
  await page.openCard(ANNOUNCEMENTS);

  await expect(sharedPage.getByRole('button', { name: L.addButton })).toBeDisabled();
  await expect(sharedPage.getByRole('button', { name: Hub.chooseAccountPlaceholder })).toBeEnabled();
  await expect(sharedPage.getByText(L.emptyText)).toBeVisible();
});

test('PSAC043 - Verify that choosing an account enables Add Announcement and shows the announcements table', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, containers, root } = await openAnnouncements(sharedPage);
  expect(await page.getDropdownOptions(0)).toEqual([Hub.chooseAccountPlaceholder, ...containers.map(c => c.name)]);

  await page.selectAnnouncementAccount(root);
  await expect(sharedPage.getByRole('button', { name: L.addButton })).toBeEnabled();
  await expect(sharedPage.getByText(L.helperText)).toBeVisible();
  await expect.poll(() => page.getTableHeaders()).toEqual(L.tableColumns);
});

test('PSAC044 - Verify that announcement rows match the API (message, type label, active, dates)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const data = await page.selectAnnouncementAccount(root);
  test.skip(data.length === 0, 'Root account has no announcements');

  const rows = await page.getAnnouncementRows();
  expect(rows).toHaveLength(data.length);
  for (const [i, a] of data.entries()) {
    expect(rows[i].message).toBe(a.message);
    expect(rows[i].type).toBe(L.typeLabels[a.type]);
    expect(rows[i].active).toBe(a.isActive ? 'Active' : 'Inactive');
    expect(rows[i].start).toBe(a.startDate ? mmddyyyy(new Date(a.startDate), true) : '-');
    expect(rows[i].end).toBe(a.endDate ? mmddyyyy(new Date(a.endDate), true) : '-');
    expect(rows[i].created).toBe(mmddyyyy(new Date(a.createdUtc), false));
    await expect(page.announcementRows().nth(i).locator(`button[title="${L.editRowTitle}"]`)).toBeVisible();
    await expect(page.announcementRows().nth(i).locator(`button[title="${L.deleteRowTitle}"]`)).toBeVisible();
  }
});

// Documents current behavior: a child account lists the root's announcement (its accountId is
// the root's) with Edit/Delete, and nothing marks it as inherited.
test('PSAC045 - Verify that a child account lists the root account\'s org-wide announcement', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root, child } = await openAnnouncements(sharedPage);
  const rootData = await page.selectAnnouncementAccount(root);
  test.skip(rootData.length === 0, 'Root account has no announcements');
  const childData = await page.selectAnnouncementAccount(child);

  const inherited = childData.filter((a: Announcement) => a.accountId === root.accountId);
  expect(inherited.map(a => a.announcementId)).toEqual(expect.arrayContaining(rootData.map(a => a.announcementId)));
  expect((await page.getAnnouncementRows()).map(r => r.message)).toEqual(expect.arrayContaining(rootData.map(a => a.message)));
});

test('PSAC046 - Verify that the Add Announcement modal shows Message, Type, Active, optional dates, Cancel and Create', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  await page.selectAnnouncementAccount(root);
  await page.openAddAnnouncement();

  await expect(page.announcementField('message')).toHaveValue('');
  await expect(page.announcementField('message')).toHaveAttribute('maxlength', String(L.messageMaxLength));
  expect((await page.announcementField('type').locator('option').allInnerTexts()).map(t => t.trim())).toEqual(L.typeOptions);
  await expect(page.announcementField('type').locator('option:checked')).toHaveText(L.typeOptions[0]);
  await expect(page.announcementField('active')).toBeChecked();
  await expect(page.announcementField('startDate')).toHaveValue('');
  await expect(page.announcementField('endDate')).toHaveValue('');
  await expect(page.announcementField('endDate')).toHaveAttribute('min', todayIso());
  await expect(page.announcementModal().getByRole('button', { name: L.cancelButton })).toBeVisible();
  await expect(page.announcementModal().getByRole('button', { name: L.createButton })).toBeVisible();
});

test('PSAC047 - Verify that Create with no message shows "Please fill in all required fields." and sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const writes = await page.interceptAnnouncementWrites();
  await page.selectAnnouncementAccount(root);
  await page.openAddAnnouncement();

  await page.clickModalButton(L.createButton);
  await page.verifyToastContains(L.requiredFieldsToast);
  await expect(page.announcementModal()).toBeVisible();
  expect(writes).toHaveLength(0);
});

test('PSAC048 - Verify that an End Date before the Start Date shows "End date cannot be before the start date." and sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const writes = await page.interceptAnnouncementWrites();
  await page.selectAnnouncementAccount(root);
  await page.openAddAnnouncement();

  await page.fillAnnouncement({ message: 'Automation date check', startDate: isoInDays(10), endDate: isoInDays(5) });
  await page.clickModalButton(L.createButton);
  await page.verifyToastContains(L.endBeforeStartToast);
  await expect(page.announcementModal()).toBeVisible();
  expect(writes).toHaveLength(0);
});

test('PSAC049 - Verify that Create posts the announcement for the selected account and shows "Announcement created." (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const writes = await page.interceptAnnouncementWrites();
  await page.selectAnnouncementAccount(root);
  await page.openAddAnnouncement();

  await page.fillAnnouncement({ message: 'Automation announcement (mocked)', type: 'Critical', startDate: todayIso(), endDate: isoInDays(30) });
  await page.clickModalButton(L.createButton);

  await page.verifyToastContains(L.createdToast);
  await page.verifyModalClosed();
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(/\/api\/v1\/system\/announcements$/);
  expect(writes[0].postDataJSON()).toEqual({
    accountId: root.accountId,
    message: 'Automation announcement (mocked)',
    type: 'danger',
    isActive: true,
    startDate: todayIso(),
    endDate: isoInDays(30),
  });
});

test('PSAC050 - Verify that Cancel and the X button close the Add Announcement modal without sending anything', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const writes = await page.interceptAnnouncementWrites();
  await page.selectAnnouncementAccount(root);

  for (const button of [L.cancelButton, L.closeButton]) {
    await page.openAddAnnouncement();
    await page.fillAnnouncement({ message: 'Should not be created' });
    await page.clickModalButton(button);
    await page.verifyModalClosed();
  }
  expect(writes).toHaveLength(0);
});

test('PSAC051 - Verify that Edit opens "Edit Announcement" prefilled from the API with Save Changes', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const data = await page.selectAnnouncementAccount(root);
  test.skip(data.length === 0, 'Root account has no announcements');
  const a = data[0];
  await page.openEditAnnouncement(0);

  await expect(page.announcementField('message')).toHaveValue(a.message);
  await expect(page.announcementField('type').locator('option:checked')).toHaveText(L.typeLabels[a.type]);
  if (a.isActive) await expect(page.announcementField('active')).toBeChecked();
  else await expect(page.announcementField('active')).not.toBeChecked();
  await expect(page.announcementField('startDate')).toHaveValue(a.startDate ? a.startDate.slice(0, 10) : '');
  await expect(page.announcementField('endDate')).toHaveValue(a.endDate ? a.endDate.slice(0, 10) : '');
  await expect(page.announcementModal().getByRole('button', { name: L.saveChangesButton })).toBeVisible();
});

test('PSAC052 - Verify that Save Changes sends a PUT for that announcement and shows "Announcement updated." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const writes = await page.interceptAnnouncementWrites();
  const data = await page.selectAnnouncementAccount(root);
  test.skip(data.length === 0, 'Root account has no announcements');
  const a = data[0];
  await page.openEditAnnouncement(0);

  // Since 2026-11-18 Save Changes silently does nothing (no request, no message) while the End
  // Date is in the past, and the root's announcement ended 11/11/2026 - so move it to the future.
  const end = new Date();
  end.setDate(end.getDate() + 30);
  const endIso = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
  await page.fillAnnouncement({ message: 'Edited by automation (mocked)', type: 'Important', active: false, startDate: todayIso(), endDate: endIso });
  await page.clickModalButton(L.saveChangesButton);

  await page.verifyToastContains(L.updatedToast);
  await page.verifyModalClosed();
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/api/v1/system/announcements/${a.announcementId}$`));
  expect(writes[0].postDataJSON()).toMatchObject({ message: 'Edited by automation (mocked)', type: 'warning', isActive: false });
});

test('PSAC053 - Verify that Delete asks for confirmation, and Cancel keeps the announcement', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const writes = await page.interceptAnnouncementWrites();
  const data = await page.selectAnnouncementAccount(root);
  test.skip(data.length === 0, 'Root account has no announcements');
  await page.clickDeleteAnnouncement(0);

  await expect(page.announcementModal()).toContainText(L.deleteMessage);
  await page.clickModalButton(L.cancelButton);
  await page.verifyModalClosed();
  await expect(page.announcementRows()).toHaveCount(data.length);
  expect(writes).toHaveLength(0);
});

test('PSAC054 - Verify that confirming Delete sends a DELETE for that announcement and shows "Announcement deleted." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, root } = await openAnnouncements(sharedPage);
  const writes = await page.interceptAnnouncementWrites();
  const data = await page.selectAnnouncementAccount(root);
  test.skip(data.length === 0, 'Root account has no announcements');
  await page.clickDeleteAnnouncement(0);

  await page.clickModalButton(L.deleteButton);
  await page.verifyToastContains(L.deletedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/api/v1/system/announcements/${data[0].announcementId}$`));
});

// Known bug (found 2026-10-29): a message of only spaces passes the required check and is POSTed.
test('PSAC055 - Verify that a whitespace-only message is rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: a message of only spaces is accepted and POSTed');
  const { page, root } = await openAnnouncements(sharedPage);
  const writes = await page.interceptAnnouncementWrites();
  await page.selectAnnouncementAccount(root);
  await page.openAddAnnouncement();

  await page.fillAnnouncement({ message: '    ' });
  await page.clickModalButton(L.createButton);
  await sharedPage.waitForTimeout(2000);
  expect(writes).toHaveLength(0);
});
