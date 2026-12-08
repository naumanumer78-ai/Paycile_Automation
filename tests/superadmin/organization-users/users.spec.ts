import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { UsersPage, Invite } from '../../../Pages/superadmin/organization-users/UsersPage';
import { UsersLocators as L } from '../../../locators/superadmin/organization-users/UsersLocators';
import config from '../../../config';

// Rewritten 2026-11-04 for the redesigned page. Uses Nauman Umer Property (the read-only org).
// Expected values come from the API calls the page makes on open. Every invite, edit, remove
// and decline is a real external change (Microsoft External ID account, email, membership), so
// all writes are mocked (interceptWrites) and Pending Invitations rows come from a mocked GET.
const ORG = config.superadminOrgs.readOnlyOrg;
const SELF = config.superadminAccounts.superadmin.email;

test.afterEach(async ({ sharedPage }) => {
  await new UsersPage(sharedPage).removeMocks();
});

async function openUsers(sharedPage: any, opts: { mockWrites?: boolean; invites?: Invite[] } = {}) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new UsersPage(sharedPage);
  const writes = opts.mockWrites ? await page.interceptWrites() : [];
  if (opts.invites) await page.mockPendingInvites(opts.invites);
  const data = await page.open();
  const orgId = data.orgUsers[0].organizationId;
  // A member other than the logged-in admin, whose row actions are enabled.
  const other = data.members.find(m => m.user.email !== SELF && m.isActive)!;
  return { page, writes, data, orgId, other };
}

// "10/13/2026 06:53:47 PM" in local time, "-" when empty.
const tableDate = (iso: string | null) => {
  if (!iso) return '-';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}/${p(d.getDate())}/${d.getFullYear()} ${p(d.getHours() % 12 || 12)}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
// "Nov 10, 2026, 1:00:00 PM" in local time.
const expiresDate = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' }).replace(/[s  ]+/g, ' ');

const invite = (id: number, email: string, organizationId: number | null, roleId: number | null): Invite => ({
  userInviteId: id, email, organizationId, roleId, inviteStatus: 'Sent', expiresUtc: '2026-12-10T08:00:00Z', acceptedUtc: null, token: null,
});

// ── Layout ───────────────────────────────────────────────────────────────────

test('PSUS001 - Verify that the Organization Users sidebar link opens /users with title "Users" and breadcrumb Home > Users', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage);
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
});

test('PSUS002 - Verify that the page shows the Invite, Organization Users and Pending Invitations sections', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage);
  expect((await sharedPage.locator('.page-wrapper h5').allInnerTexts()).map(t => t.trim())).toEqual([L.inviteHeading, L.usersHeading, L.pendingHeading]);
  await expect(page.inviteForm().getByText(L.inviteHelperText)).toBeVisible();
});

// ── Invite form ──────────────────────────────────────────────────────────────

// Changed 2026-12-01: Display Name and Phone Number were removed from the invite form.
test('PSUS003 - Verify that the invite form shows Email, First Name, Last Name and Role (no Display Name or Phone), with Send Invite disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage);
  for (const label of L.fieldLabels) {
    await expect(page.inviteForm().getByLabel(label, { exact: true }).first(), label).toBeVisible();
  }
  await expect(page.field('email')).toHaveAttribute('placeholder', L.emailPlaceholder);
  await expect(page.field('email')).toHaveAttribute('type', 'email');
  await expect(page.field('displayName')).toHaveCount(0);
  await expect(page.field('phone')).toHaveCount(0);
  await expect(page.sendInviteButton()).toBeDisabled();
});

test('PSUS004 - Verify that the invite text fields have the expected max lengths', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage);
  for (const [field, max] of Object.entries(L.maxLengths)) {
    await expect(page.field(field as keyof typeof L.fields), field).toHaveAttribute('maxlength', String(max));
  }
});

test('PSUS005 - Verify that the Role dropdown lists the assignable roles from the API after a disabled "Select a role" placeholder', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, data } = await openUsers(sharedPage);
  expect(await page.getRoleOptions()).toEqual([L.rolePlaceholder, ...data.roles.map(r => r.roleName)]);
  await expect(page.field('role').locator('option').first()).toBeDisabled();
  await expect(page.field('role').locator('option:checked')).toHaveText(L.rolePlaceholder);
});

test('PSUS006 - Verify that the Role info icon opens "What each role grants" with each role\'s description', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, data } = await openUsers(sharedPage);
  const popover = await page.openRoleInfo();
  await expect(popover.locator('.popover-header')).toHaveText(L.roleInfoTitle);
  for (const r of data.roles) {
    await expect(popover.getByText(r.roleName, { exact: true })).toBeVisible();
    await expect(popover.getByText(r.description, { exact: true })).toBeVisible();
  }
  await sharedPage.keyboard.press('Escape');
});

test('PSUS007 - Verify that an invalid email and an untouched role show errors and keep Send Invite disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes } = await openUsers(sharedPage, { mockWrites: true });
  await page.field('role').focus();
  await page.field('email').fill('bad-email');
  await page.field('email').blur();

  await expect.poll(() => page.getVisibleErrors()).toEqual([L.invalidEmailError, L.roleRequiredError]);
  await expect(page.sendInviteButton()).toBeDisabled();
  expect(writes).toHaveLength(0);
});

test('PSUS008 - Verify that a new email is looked up and marked "New — an External ID account will be created on invite."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage);
  const result = await page.enterEmail('psus008.new.user@yopmail.com');
  expect(result).toMatchObject({ existsInExternalId: false, existsInPaycile: false });

  await expect(page.inviteForm().getByText(L.newUserHint)).toBeVisible();
});

// Changed 2026-12-01: the Display Name field (and its "locked" hint) is gone; only the existing-user hint remains.
test('PSUS009 - Verify that an existing Paycile user\'s email is marked "Existing Paycile user"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, other } = await openUsers(sharedPage);
  const result = await page.enterEmail(other.user.email);
  expect(result.existsInPaycile).toBe(true);

  await expect(page.inviteForm().getByText(L.existingUserHint)).toBeVisible();
  await expect(page.inviteForm().getByText(L.displayNameLockedHint)).toHaveCount(0);
});

test('PSUS010 - Verify that a valid email and a role are enough to enable Send Invite', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage);
  await page.enterEmail('psus010.new.user@yopmail.com');
  await expect(page.sendInviteButton()).toBeDisabled();
  await page.selectRole('Finance Viewer');
  await expect(page.sendInviteButton()).toBeEnabled();
  expect(await page.getVisibleErrors()).toEqual([]);
});

// Skipped 2026-12-01: the invite form no longer has a Phone Number field.
test('PSUS011 - Verify that a too-short phone shows "Enter a valid phone number" and a valid one is formatted (xxx) xxx-xxxx', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.skip(true, 'Phone Number was removed from the invite form on 2026-12-01');
  const { page } = await openUsers(sharedPage);
  await page.enterEmail('psus011.new.user@yopmail.com');
  await page.selectRole('Finance Viewer');

  await page.field('phone').fill('123');
  await page.field('phone').blur();
  await expect.poll(() => page.getVisibleErrors()).toEqual([L.invalidPhoneError]);
  await expect(page.sendInviteButton()).toBeDisabled();

  await page.field('phone').fill('2025550143');
  await page.field('phone').blur();
  await expect(page.field('phone')).toHaveValue('(202) 555-0143');
  await expect.poll(() => page.getVisibleErrors()).toEqual([]);
  await expect(page.sendInviteButton()).toBeEnabled();
});

// Skipped 2026-12-01: the invite form no longer has a Phone Number field (or its country picker).
test('PSUS012 - Verify that the phone country picker can be searched and changes the dialling code', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.skip(true, 'Phone Number was removed from the invite form on 2026-12-01');
  const { page } = await openUsers(sharedPage);
  await sharedPage.locator(L.countrySelector).click();
  await sharedPage.getByPlaceholder(L.countrySearchPlaceholder).fill('Pakistan');
  await sharedPage.getByText('Pakistan', { exact: true }).last().click();
  await expect(sharedPage.locator(L.countrySelector)).toContainText('+92');
  await expect(page.field('phone')).toBeVisible();
});

test('PSUS013 - Verify that Send Invite posts the invite for this organization and shows "Invitation sent." (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, writes, data, orgId } = await openUsers(sharedPage, { mockWrites: true });
  const role = data.roles.find(r => r.roleName === 'Finance Viewer')!;
  await page.enterEmail('psus013.new.user@yopmail.com');
  await page.field('firstName').fill('Automation');
  await page.field('lastName').fill('Invite');
  await page.selectRole(role.roleName);
  await page.sendInviteButton().click();

  await page.verifyToastContains(L.inviteSentToast);
  const post = writes.filter(w => w.method() === 'POST' && new URL(w.url()).pathname.endsWith(L.invitesApi));
  expect(post).toHaveLength(1);
  // Display Name and Phone Number are no longer on the form (2026-12-01).
  const body = post[0].postDataJSON();
  expect(body).toMatchObject({
    email: 'psus013.new.user@yopmail.com',
    firstName: 'Automation',
    lastName: 'Invite',
    organizationId: orgId,
    roleId: role.roleId,
  });
  // displayName is now built from First + Last name (2026-12-01).
  expect(body.displayName).toBe('Automation Invite');
  expect(body.phoneNumber ?? null).toBeNull();
  await expect(page.field('email')).toHaveValue('');
  await expect(page.field('role').locator('option:checked')).toHaveText(L.rolePlaceholder);
});

// ── Organization Users table ─────────────────────────────────────────────────

test('PSUS014 - Verify that the Organization Users table shows the expected columns', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage);
  expect(await page.getHeaders(L.usersHeading)).toEqual(L.usersColumns);
});

test('PSUS015 - Verify that each organization member is listed with values from the API', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, data } = await openUsers(sharedPage);
  const rows = await page.getUserRows();
  expect(rows).toHaveLength(data.members.length);

  const expected = data.members.map(m => ({
    email: m.user.email,
    // Since 2026-12-01 the column shows "First Last", falling back to the display name, then "-".
    displayName: [m.user.firstName, m.user.lastName].filter(Boolean).join(' ') || m.user.displayName || '-',
    userStatus: m.user.isActive ? 'Active' : 'Inactive',
    role: m.role.roleName,
    membership: m.isActive ? 'Active' : 'Inactive',
    lastLogin: tableDate(m.user.lastLoginUtc),
    created: tableDate(m.user.createdUtc),
  }));
  const byEmail = (a: { email: string }, b: { email: string }) => a.email.localeCompare(b.email);
  expect([...rows].sort(byEmail)).toEqual(expected.sort(byEmail));
});

test('PSUS016 - Verify that hovering a role\'s info icon shows that role\'s description', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, other } = await openUsers(sharedPage);
  await page.roleCell(other.user.email).locator('svg').hover();
  await expect(sharedPage.locator(L.popover)).toHaveText(other.role.description);
});

test('PSUS017 - Verify that your own row has Edit Assignment and Remove disabled with explanatory tooltips', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage);
  await expect(page.editButton(SELF)).toBeDisabled();
  await expect(page.editButton(SELF)).toHaveAttribute('title', L.ownEditTitle);
  await expect(page.removeButton(SELF)).toBeDisabled();
  await expect(page.removeButton(SELF)).toHaveAttribute('title', L.ownRemoveTitle);
});

test('PSUS018 - Verify that other members\' rows have Edit Assignment and Remove from Organization enabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, data } = await openUsers(sharedPage);
  for (const m of data.members.filter(x => x.user.email !== SELF)) {
    await expect(page.editButton(m.user.email), m.user.email).toHaveAttribute('title', L.editButtonTitle);
    await expect(page.editButton(m.user.email), m.user.email).toBeEnabled();
    await expect(page.removeButton(m.user.email), m.user.email).toHaveAttribute('title', L.removeButtonTitle);
    await expect(page.removeButton(m.user.email), m.user.email).toBeEnabled();
  }
});

// ── Inline edit ──────────────────────────────────────────────────────────────

test('PSUS019 - Verify that Edit Assignment turns the Role cell into a role select, an "Active Membership" checkbox, and Save / Cancel', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, data, other } = await openUsers(sharedPage);
  const email = other.user.email;
  await page.startEdit(email);

  expect((await page.inlineRoleSelect(email).locator('option').allInnerTexts()).map(t => t.trim())).toEqual(data.roles.map(r => r.roleName));
  await expect(page.inlineRoleSelect(email).locator('option:checked')).toHaveText(other.role.roleName);
  await expect(page.inlineActiveCheckbox(email)).toBeChecked();
  await expect(page.inlineButton(email, L.inlineSaveTitle)).toBeVisible();
  await expect(page.inlineButton(email, L.inlineCancelTitle)).toBeVisible();
  // The row's Edit button is hidden while editing; Remove stays.
  await expect(page.userRow(email).locator(`button[title="${L.editButtonTitle}"]`)).toHaveCount(0);
  await expect(page.userRow(email).locator(`button[title="${L.removeButtonTitle}"]`)).toBeVisible();
  await page.inlineButton(email, L.inlineCancelTitle).click();
});

test('PSUS020 - Verify that Cancel discards an inline role change without sending anything', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes, data, other } = await openUsers(sharedPage, { mockWrites: true });
  const email = other.user.email;
  await page.startEdit(email);
  await page.inlineRoleSelect(email).selectOption({ label: data.roles.find(r => r.roleId !== other.roleId)!.roleName });
  await page.inlineButton(email, L.inlineCancelTitle).click();

  await expect(page.inlineRoleSelect(email)).toHaveCount(0);
  await expect(page.roleCell(email)).toHaveText(other.role.roleName);
  expect(writes).toHaveLength(0);
});

test('PSUS021 - Verify that Save sends the new role as a PUT for that membership and shows "Organization user updated successfully." (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, writes, data, other } = await openUsers(sharedPage, { mockWrites: true });
  const email = other.user.email;
  const newRole = data.roles.find(r => r.roleId !== other.roleId)!;
  await page.startEdit(email);
  await page.inlineRoleSelect(email).selectOption({ label: newRole.roleName });
  await page.inlineButton(email, L.inlineSaveTitle).click();

  await page.verifyToastContains(L.userUpdatedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.orgUserApi(other.organizationUserId)}$`));
  expect(writes[0].postDataJSON()).toEqual({ organizationId: other.organizationId, userId: other.userId, roleId: newRole.roleId, isActive: true });
});

test('PSUS022 - Verify that unchecking Active Membership saves isActive=false with no confirmation (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes, other } = await openUsers(sharedPage, { mockWrites: true });
  const email = other.user.email;
  await page.startEdit(email);
  await page.inlineActiveCheckbox(email).uncheck();
  await page.inlineButton(email, L.inlineSaveTitle).click();

  await page.verifyToastContains(L.userUpdatedToast);
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toHaveLength(1);
  expect(writes[0].postDataJSON()).toEqual({ organizationId: other.organizationId, userId: other.userId, roleId: other.roleId, isActive: false });
});

// ── Remove from Organization ─────────────────────────────────────────────────

test('PSUS023 - Verify that Remove from Organization asks for confirmation naming the user, and Cancel / X send nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes, other } = await openUsers(sharedPage, { mockWrites: true });
  const email = other.user.email;

  await page.openRemove(email);
  await expect(page.modal()).toContainText(L.removeMessageFor(email));
  await expect(page.modal()).toContainText(L.removeNote);
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.verifyModalClosed();

  await page.openRemove(email);
  await page.modal().locator('.btn-close').click();
  await page.verifyModalClosed();
  await expect(page.userRow(email)).toHaveCount(1);
  expect(writes).toHaveLength(0);
});

test('PSUS024 - Verify that "Remove User" sends a DELETE for that membership and shows "User <email> removed from organization successfully." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, writes, other } = await openUsers(sharedPage, { mockWrites: true });
  const email = other.user.email;
  await page.openRemove(email);
  await page.modal().getByRole('button', { name: L.removeConfirmButton }).click();

  await page.verifyToastContains(L.removedToastFor(email));
  await page.verifyModalClosed();
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.orgUserApi(other.organizationUserId)}$`));
});

// ── Pending Invitations ──────────────────────────────────────────────────────

test('PSUS025 - Verify that Pending Invitations shows "No pending invitations." when there are none (mocked list)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openUsers(sharedPage, { invites: [] });
  await expect(page.section(L.pendingHeading).getByText(L.noPendingText)).toBeVisible();
  await expect(page.pendingRows()).toHaveCount(0);
});

test('PSUS026 - Verify that Pending Invitations lists only this organization\'s invites with role, expiry and Decline invite (mocked list)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // The invite list API isn't org-scoped; the page filters it. Organization ids come from the page's own data.
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const probe = new UsersPage(sharedPage);
  const real = await probe.open();
  const orgId = real.orgUsers[0].organizationId;
  const role = real.roles[0];
  const invites = [invite(9001, 'psus026.this.org@yopmail.com', orgId, role.roleId), invite(9002, 'psus026.other.org@yopmail.com', orgId + 1000, role.roleId), invite(9003, 'psus026.no.org@yopmail.com', null, null)];

  const { page } = await openUsers(sharedPage, { invites });
  expect(await page.getHeaders(L.pendingHeading)).toEqual(L.pendingColumns);
  expect(await page.getPendingRows()).toEqual([{ email: invites[0].email, role: role.roleName, expires: expiresDate(invites[0].expiresUtc), action: L.declineButton }]);
});

test('PSUS027 - Verify that Decline invite asks for confirmation, and Cancel sends nothing (mocked list)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const real = await new UsersPage(sharedPage).open();
  const inv = invite(9011, 'psus027.pending@yopmail.com', real.orgUsers[0].organizationId, real.roles[0].roleId);

  const { page, writes } = await openUsers(sharedPage, { mockWrites: true, invites: [inv] });
  await page.openDecline(inv.email);
  await expect(page.modal()).toContainText(L.declineMessageFor(inv.email));
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.verifyModalClosed();
  await expect(page.pendingRows()).toHaveCount(1);
  expect(writes).toHaveLength(0);
});

test('PSUS028 - Verify that confirming Decline posts to /users/invites/{id}/decline and shows "Invitation declined." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const real = await new UsersPage(sharedPage).open();
  const inv = invite(9021, 'psus028.pending@yopmail.com', real.orgUsers[0].organizationId, real.roles[0].roleId);

  const { page, writes } = await openUsers(sharedPage, { mockWrites: true, invites: [inv] });
  await page.openDecline(inv.email);
  await page.modal().getByRole('button', { name: L.declineConfirmButton, exact: true }).click();

  await page.verifyToastContains(L.declinedToast);
  await page.verifyModalClosed();
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`${L.declineApi(inv.userInviteId)}$`));
});
