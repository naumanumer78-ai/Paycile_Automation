import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { SystemAdminsPage, SystemAdmin, SystemAdminInvite, Lookup } from '../../../Pages/superadmin/system-admins/SystemAdminsPage';
import { SystemAdminsLocators as L } from '../../../locators/superadmin/system-admins/SystemAdminsLocators';
import config from '../../../config';

// System Admins (/system-admins). Written 2026-11-06.
// SystemAdmin is a real, platform-wide role in Microsoft External ID: Send invitation, Revoke access
// and Decline invite are ALWAYS mocked (interceptWrites). Live tests only read the lists, run the
// email lookup (a GET) and open / cancel the revoke confirmation.

const OWN = config.superadminCredentials.validEmail;

const ADMINS: SystemAdmin[] = [
  { externalUserId: 'ext-alpha', userId: 901, email: 'alpha.admin@example.com', displayName: 'Alpha Admin', lastLoginUtc: '2026-10-05T14:30:00Z', hasPortalAccount: true },
  { externalUserId: 'ext-azure', userId: null, email: 'azure.only@example.com', displayName: null, lastLoginUtc: null, hasPortalAccount: false },
  { externalUserId: 'ext-noemail', userId: 903, email: null, displayName: 'No Email Admin', lastLoginUtc: '2026-11-01T08:05:09Z', hasPortalAccount: true },
  { externalUserId: 'ext-blank', userId: null, email: null, displayName: null, lastLoginUtc: null, hasPortalAccount: false },
  // The signed-in user, in upper case: "own row" detection is case-insensitive.
  { externalUserId: 'ext-self', userId: 904, email: OWN.toUpperCase(), displayName: 'Me', lastLoginUtc: '2026-11-06T09:00:00Z', hasPortalAccount: true },
];

const INVITES: SystemAdminInvite[] = [
  { userInviteId: 701, email: 'pending.admin@example.com', inviteStatus: 'Sent', expiresUtc: '2026-11-13T10:00:00Z', organizationId: null },
  // An organization invite: the API returns every "Sent" invite, the page keeps only org-less ones.
  { userInviteId: 702, email: 'org.member@example.com', inviteStatus: 'Sent', expiresUtc: '2026-11-14T10:00:00Z', organizationId: 26 },
  { userInviteId: 703, email: 'second.pending@example.com', inviteStatus: 'Sent', expiresUtc: '2026-11-20T23:30:00Z', organizationId: null },
];

const lookup = (l: Partial<Lookup>): Lookup => ({ lookupSucceeded: true, existsInExternalId: false, existsInPaycile: false, error: null, ...l });

let orgReady = false;
async function setup(sharedPage: any): Promise<SystemAdminsPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new SystemAdminsPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new SystemAdminsPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

// ── Layout ──────────────────────────────────────────────────────────────────

test('PSSA001 - Verify that the page shows its title, breadcrumb, intro, invite form and both list sections', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(page.pageTitle()).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
  await expect(sharedPage.locator(L.cardTitle)).toHaveText(L.heading);
  await expect(sharedPage.locator(L.root).getByText(L.intro)).toBeVisible();

  const labels = (await sharedPage.locator(`${L.root} form label`).allInnerTexts()).map(t => t.trim());
  expect(labels).toEqual(L.labels);
  for (const [f, max] of Object.entries(L.maxLengths)) {
    await expect(page.field(f as keyof typeof L.fields), f).toHaveAttribute('maxlength', max);
    await expect(page.field(f as keyof typeof L.fields), f).toHaveValue('');
  }
  await expect(page.field('email')).toHaveAttribute('type', 'email');
  // Display Name and Phone Number were removed 2026-12-01.
  await expect(page.field('displayName')).toHaveCount(0);
  await expect(page.field('phone')).toHaveCount(0);
  await expect(page.submitButton()).toHaveText(L.submitText);
  await expect(page.submitButton()).toBeDisabled();

  await expect(sharedPage.locator(`${L.root} h6`)).toHaveText([L.adminsHeading, L.invitesHeading]);
  await expect(sharedPage.locator(L.root).getByText(L.adminsNote)).toBeVisible();
});

// ── Current SystemAdmins ────────────────────────────────────────────────────

test('PSSA002 - Verify that Current SystemAdmins lists every admin the API returns, with "-" for blanks and a medium last-login date', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const response = sharedPage.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname === L.api.admins, { timeout: 60000 });
  await page.open();
  const res = await response;
  expect(res.status()).toBe(200);
  const admins: SystemAdmin[] = (await res.json()).data;
  expect(admins.length, 'dev has SystemAdmins').toBeGreaterThan(0);

  expect(await page.getHeaders(L.adminsTable)).toEqual(L.adminsHeaders);
  const rows = await page.getAdminRows();
  expect(rows).toHaveLength(admins.length);
  for (let i = 0; i < admins.length; i++) {
    const a = admins[i];
    expect(rows[i], a.email ?? String(i)).toEqual({
      email: a.email || '-',
      displayName: a.displayName || '-',
      record: a.hasPortalAccount ? L.linkedBadge.text : L.azureBadge.text,
      lastLogin: a.lastLoginUtc ? await page.mediumDate(a.lastLoginUtc) : '-',
      action: L.revokeText,
    });
  }
});

test('PSSA003 - Verify that Revoke access is disabled on the signed-in admin\'s own row and enabled on every other row', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  const own = page.revokeButton(OWN);
  await expect(own).toBeDisabled();
  await expect(own).toHaveAttribute('title', L.revokeTitle.own);

  const buttons = sharedPage.locator(`${L.adminsTable} tbody tr button`);
  const states = await buttons.evaluateAll(bs => bs.map(b => ({
    email: (b.closest('tr')!.querySelector('td') as HTMLElement).innerText.trim(),
    disabled: (b as HTMLButtonElement).disabled, title: b.getAttribute('title'),
  })));
  const others = states.filter(s => s.email.toLowerCase() !== OWN.toLowerCase());
  expect(others.length).toBe(states.length - 1);
  for (const s of others) expect(s, s.email).toEqual({ email: s.email, disabled: false, title: L.revokeTitle.enabled });
});

test('PSSA004 - Verify the "Linked" and "Azure only" Paycile Record badges: colour and explanatory tooltip', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockAdmins({ data: ADMINS });
  await page.open();
  for (const [i, badge] of [[0, L.linkedBadge], [1, L.azureBadge]] as const) {
    const b = page.adminRowAt(i).locator('.badge');
    await expect(b).toHaveText(badge.text);
    await expect(b).toHaveAttribute('class', badge.className);
    await expect(b).toHaveAttribute('title', badge.title);
  }
});

test('PSSA005 - Verify mocked admins: "-" for a missing email / name / login, and own-row detection ignores e-mail case', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockAdmins({ data: ADMINS });
  await page.open();
  expect(await page.getAdminRows()).toEqual([
    { email: 'alpha.admin@example.com', displayName: 'Alpha Admin', record: 'Linked', lastLogin: await page.mediumDate(ADMINS[0].lastLoginUtc!), action: L.revokeText },
    { email: 'azure.only@example.com', displayName: '-', record: 'Azure only', lastLogin: '-', action: L.revokeText },
    { email: '-', displayName: 'No Email Admin', record: 'Linked', lastLogin: await page.mediumDate(ADMINS[2].lastLoginUtc!), action: L.revokeText },
    { email: '-', displayName: '-', record: 'Azure only', lastLogin: '-', action: L.revokeText },
    { email: OWN.toUpperCase(), displayName: 'Me', record: 'Linked', lastLogin: await page.mediumDate(ADMINS[4].lastLoginUtc!), action: L.revokeText },
  ]);
  await expect(page.adminRowAt(4).getByRole('button')).toBeDisabled();
  await expect(page.adminRowAt(4).getByRole('button')).toHaveAttribute('title', L.revokeTitle.own);
  for (const i of [0, 1, 2, 3]) await expect(page.adminRowAt(i).getByRole('button'), String(i)).toBeEnabled();
});

test('PSSA006 - Verify that the last remaining SystemAdmin cannot be revoked', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockAdmins({ data: [ADMINS[0]] });
  await page.open();
  const btn = page.revokeButton(ADMINS[0].email!);
  await expect(btn).toBeDisabled();
  await expect(btn).toHaveAttribute('title', L.revokeTitle.last);
});

test('PSSA007 - Verify that an empty admin list shows "No SystemAdmins found." and no table', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockAdmins({ data: [] });
  await page.open();
  await expect(sharedPage.locator(L.root).getByText(L.noAdmins, { exact: true })).toBeVisible();
  await expect(sharedPage.locator(L.adminsTable)).toHaveCount(0);
});

test('PSSA008 - Verify that a failed admin-list load shows the API\'s error, or the External ID fallback when it has none', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockAdmins({ status: 502, error: 'Microsoft Graph request failed.' });
  await page.open();
  await expect(sharedPage.locator(L.adminsError)).toHaveText('Microsoft Graph request failed.');
  await expect(sharedPage.locator(L.adminsTable)).toHaveCount(0);
  await expect(sharedPage.locator(L.root).getByText(L.noAdmins)).toHaveCount(0);

  await page.removeMocks();
  await page.mockAdmins({ status: 500 });
  await page.open();
  await expect(sharedPage.locator(L.adminsError)).toHaveText(L.adminsErrorFallback);
});

test('PSSA009 - Verify that Current SystemAdmins shows a spinner until the slow External ID list arrives', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockAdmins({ data: ADMINS, delayMs: 4000 });
  await page.mockInvites({ data: [] });
  await page.open(false);
  const adminsSection = sharedPage.locator(L.spinner);
  await expect(adminsSection).toHaveCount(1);
  await expect(sharedPage.locator(L.adminsTable)).toHaveCount(0);
  await expect(sharedPage.locator(L.adminsTable)).toBeVisible({ timeout: 15000 });
  await expect(adminsSection).toHaveCount(0);
});

// ── Pending SystemAdmin invitations ─────────────────────────────────────────

test('PSSA010 - Verify that pending invitations load from "invites?status=Sent" and show the live result', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const response = sharedPage.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname === L.api.invites, { timeout: 60000 });
  await page.open();
  const res = await response;
  expect(new URL(res.url()).searchParams.get('status')).toBe('Sent');
  expect(res.status()).toBe(200);
  const shown = ((await res.json()).data as SystemAdminInvite[]).filter(i => i.organizationId == null);
  if (shown.length === 0) {
    await expect(sharedPage.locator(L.root).getByText(L.noInvites, { exact: true })).toBeVisible();
    await expect(sharedPage.locator(L.invitesTable)).toHaveCount(0);
  } else {
    expect((await page.getInviteRows()).map(r => r.email)).toEqual(shown.map(i => i.email));
  }
});

test('PSSA011 - Verify mocked invitations: only organization-less invites are listed, with status badge, medium expiry date and Decline invite', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockInvites({ data: INVITES });
  await page.open();
  expect(await page.getHeaders(L.invitesTable)).toEqual(L.invitesHeaders);
  expect(await page.getInviteRows()).toEqual([
    { email: INVITES[0].email, status: 'Sent', expires: await page.mediumDate(INVITES[0].expiresUtc), action: L.declineText },
    { email: INVITES[2].email, status: 'Sent', expires: await page.mediumDate(INVITES[2].expiresUtc), action: L.declineText },
  ]);
  await expect(page.inviteRow(INVITES[1].email)).toHaveCount(0);
  await expect(page.inviteRow(INVITES[0].email).locator('.badge')).toHaveAttribute('class', 'badge bg-secondary');
  await expect(page.inviteRow(INVITES[0].email).getByRole('button')).toHaveClass(/btn-outline-danger/);
  await expect(page.inviteRow(INVITES[0].email).getByRole('button')).toBeEnabled();
});

test('PSSA012 - Verify that a failed invitations load quietly shows "No pending SystemAdmin invitations."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockInvites({ status: 500, error: 'boom' });
  await page.open();
  await expect(sharedPage.locator(L.root).getByText(L.noInvites, { exact: true })).toBeVisible();
  await expect(sharedPage.locator(L.invitesTable)).toHaveCount(0);
});

// ── Invite form: validation and lookup ──────────────────────────────────────

test('PSSA013 - Verify email validation: an empty or malformed email shows "Please enter a valid email address.", is not looked up and keeps Send disabled', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const lookups: string[] = [];
  sharedPage.on('request', r => { if (new URL(r.url()).pathname === L.api.lookup) lookups.push(r.url()); });
  await page.open();
  await page.field('email').focus();
  await page.field('firstName').focus();
  expect(await page.getFieldErrors()).toEqual([L.msg.invalidEmail]);
  await expect(page.field('email')).toHaveClass(/is-invalid/);
  await expect(page.submitButton()).toBeDisabled();

  for (const bad of ['not-an-email', 'name@', '@example.com']) {
    await page.field('email').fill(bad);
    await page.field('email').blur();
    await page.waitForTime(800);
    expect(await page.getFieldErrors(), bad).toEqual([L.msg.invalidEmail]);
    await expect(page.submitButton(), bad).toBeDisabled();
  }
  expect(lookups).toEqual([]);
  await expect(page.lookupHint()).toHaveCount(0);
});

// Changed 2026-12-01: there is no Display Name field any more, so nothing is locked; the lookup
// only sets the hint under Email.
test('PSSA014 - Verify the live lookup: an existing Paycile user is marked "Existing Paycile user" and a new address "New"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.open();
  await page.enterEmail(OWN);
  await expect(page.lookupHint()).toHaveText(L.msg.existingUser);
  await expect(sharedPage.locator(L.root).getByText(L.msg.displayNameLocked)).toHaveCount(0);
  await expect(page.submitButton()).toBeEnabled();

  await page.enterEmail(`zz.nobody.${Date.now()}@yopmail.com`);
  await expect(page.lookupHint()).toHaveText(L.msg.newUser);
  await expect(page.submitButton()).toBeEnabled();
});

test('PSSA015 - Verify the lookup hints for "checking", "already in External ID" and a failed lookup (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockLookup(call => [
    { data: lookup({ existsInExternalId: true }), delayMs: 2500 },
    { data: lookup({ lookupSucceeded: false, error: 'Graph timeout' }) },
    { status: 500, error: 'boom' },
  ][Math.min(call, 3) - 1]);
  await page.open();

  await page.field('email').fill('azure.person@example.com');
  await page.field('email').blur();
  await expect(page.lookupHint()).toHaveText(L.msg.checking);
  await expect(page.lookupHint()).toHaveText(L.msg.existsInAzure, { timeout: 10000 });

  await page.enterEmail('unsure.person@example.com');
  await expect(page.lookupHint()).toHaveText(L.msg.lookupError);
  await page.enterEmail('broken.person@example.com');
  await expect(page.lookupHint()).toHaveText(L.msg.lookupError);
  // A failed lookup does not block the invite.
  await expect(page.submitButton()).toBeEnabled();
});

// Skipped 2026-12-01: the invite form no longer has a Phone Number field.
test('PSSA016 - Verify the phone number: an incomplete number shows "Enter a valid phone number" and disables Send; a valid one is formatted', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.skip(true, 'Phone Number was removed from the SystemAdmin invite form on 2026-12-01');
  const page = await setup(sharedPage);
  await page.mockLookup({ data: lookup({}) });
  await page.open();
  await page.enterEmail('phone.check@example.com');
  await page.enterPhone('123');
  expect(await page.getFieldErrors()).toEqual([L.msg.invalidPhone]);
  await expect(page.submitButton()).toBeDisabled();

  await page.enterPhone('2015550123');
  await expect(page.field('phone')).toHaveValue('(201) 555-0123');
  expect(await page.getFieldErrors()).toEqual([]);
  await expect(page.submitButton()).toBeEnabled();
});

// ── Send invitation (mocked) ────────────────────────────────────────────────

test('PSSA017 - Verify that Send invitation posts the trimmed values (null for blanks), shows the "sent" toast, resets the form and reloads both lists', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockLookup({ data: lookup({}) });
  const adminCalls = await page.mockAdmins({ data: ADMINS });
  const inviteCalls = await page.mockInvites({ data: [] });
  const writes = await page.interceptWrites(() => ({ data: { inviteStatus: 'Sent' } }));
  await page.open();

  await page.enterEmail('new.admin.qa@example.com');
  await page.field('firstName').fill(' Quinn ');
  await page.field('lastName').fill('   ');
  await page.submitButton().click();

  await page.verifyToast(L.msg.inviteSent);
  // Display Name and Phone Number are no longer on the form (2026-12-01).
  expect(writes).toHaveLength(1);
  expect(writes[0]).toMatchObject({ method: 'POST', path: L.api.invite, body: { email: 'new.admin.qa@example.com', firstName: 'Quinn', lastName: null } });
  expect(writes[0].body.phoneNumber ?? null).toBeNull();
  for (const f of ['email', 'firstName', 'lastName'] as const) await expect(page.field(f), f).toHaveValue('');
  await expect(page.submitButton()).toBeDisabled();
  await expect(page.lookupHint()).toHaveCount(0);
  await expect.poll(inviteCalls).toBe(2);
  await expect.poll(adminCalls).toBe(2);
});

test('PSSA028 - Verify that after a sent invitation the phone number is cleared and not re-sent with the next invitation', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // BUG (seen 2026-11-06): the reset clears the form value but the phone box keeps showing the old
  // number (phoneInputSeed goes null -> null, so the phone component is never told), and Send reads
  // the box, so the next invitee gets the previous invitee's phone number: "+12015550123".
  // Skipped 2026-12-01: the Phone Number field was removed, so this bug can no longer happen.
  test.skip(true, 'Phone Number was removed from the SystemAdmin invite form on 2026-12-01 (bug no longer reachable)');
  test.fail();
  const page = await setup(sharedPage);
  await page.mockLookup({ data: lookup({}) });
  await page.mockAdmins({ data: ADMINS });
  await page.mockInvites({ data: [] });
  const writes = await page.interceptWrites(() => ({ data: { inviteStatus: 'Sent' } }));
  await page.open();

  await page.enterEmail('first.invitee@example.com');
  await page.enterPhone('2015550123');
  await page.submitButton().click();
  await page.verifyToast(L.msg.inviteSent);
  await expect(page.field('email')).toHaveValue('');

  // Second invitation, no phone entered.
  await page.enterEmail('second.invitee@example.com');
  await page.submitButton().click();
  await expect.poll(() => writes.length).toBe(2);
  const phones = { shown: await page.field('phone').inputValue(), sent: writes[1].body.phoneNumber };
  expect(phones).toEqual({ shown: '', sent: null });
});

test('PSSA018 - Verify that inviting an existing Paycile user shows the "already had a Paycile account" toast and polls the admin list until they appear', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const email = 'existing.user@example.com';
  const added: SystemAdmin = { externalUserId: 'ext-new', userId: 950, email, displayName: 'Existing User', lastLoginUtc: null, hasPortalAccount: true };
  await page.mockLookup({ data: lookup({ existsInPaycile: true }) });
  // Call 1 = page load; the user only shows up on the 3rd reload after the invite.
  const adminCalls = await page.mockAdmins(call => ({ data: call >= 4 ? [...ADMINS, added] : ADMINS }));
  await page.mockInvites({ data: [] });
  const writes = await page.interceptWrites(() => ({ data: { inviteStatus: 'Accepted' } }));
  await page.open();

  await page.enterEmail(email);
  await page.submitButton().click();
  await page.verifyToast(L.msg.inviteAccepted(email));
  expect(writes.map(w => `${w.method} ${w.path}`)).toEqual([`POST ${L.api.invite}`]);
  expect(writes[0].body.displayName).toBeNull();
  await expect(page.adminRow(email)).toBeVisible({ timeout: 15000 });
  expect(adminCalls()).toBe(4);
  await page.waitForTime(2500);
  expect(adminCalls(), 'polling stops once the user is listed').toBe(4);
});

test('PSSA019 - Verify that the admin-list polling after an "Accepted" invite gives up after four retries', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const email = 'never.listed@example.com';
  await page.mockLookup({ data: lookup({ existsInPaycile: true }) });
  const adminCalls = await page.mockAdmins({ data: ADMINS });
  await page.mockInvites({ data: [] });
  await page.interceptWrites(() => ({ data: { inviteStatus: 'Accepted' } }));
  await page.open();

  await page.enterEmail(email);
  await page.submitButton().click();
  await page.verifyToast(L.msg.inviteAccepted(email));
  // 1 load + 1 reload + 4 retries 1.5 s apart.
  await expect.poll(adminCalls, { timeout: 15000 }).toBe(6);
  await page.waitForLoaded();
  await page.waitForTime(3000);
  expect(adminCalls()).toBe(6);
  await expect(page.adminRow(email)).toHaveCount(0);
  expect(await page.getAdminRows()).toHaveLength(ADMINS.length);
});

test('PSSA020 - Verify that a rejected invitation shows the API\'s error message', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // BUG: sendInvite() reads error.message, but this API puts its messages in "error" (every other
  // toast on the page reads error.error), so the user only ever sees "Could not send the invitation.".
  test.fail();
  const page = await setup(sharedPage);
  await page.mockLookup({ data: lookup({}) });
  await page.interceptWrites(() => ({ status: 400, error: 'A pending invitation already exists for this email.' }));
  await page.open();
  await page.enterEmail('dup.invite@example.com');
  await page.submitButton().click();
  await expect(sharedPage.locator(L.toast).filter({ hasText: 'A pending invitation already exists for this email.' })).toBeAttached({ timeout: 10000 });
});

test('PSSA021 - Verify that a failed invitation shows "Could not send the invitation." and keeps the entered values', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockLookup({ data: lookup({}) });
  const writes = await page.interceptWrites(() => ({ status: 500 }));
  await page.open();
  await page.enterEmail('kept.values@example.com');
  await page.field('firstName').fill('Kept');
  await page.submitButton().click();
  await page.verifyToast(L.msg.inviteFailed);
  expect(writes).toHaveLength(1);
  await expect(page.field('email')).toHaveValue('kept.values@example.com');
  await expect(page.field('firstName')).toHaveValue('Kept');
  await expect(page.submitButton()).toBeEnabled();
});

// ── Revoke access ───────────────────────────────────────────────────────────

test('PSSA022 - Verify the live Revoke confirmation text, and that Cancel sends nothing and keeps the admin', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const writes = await page.interceptWrites();
  await page.open();
  const target = (await page.getAdminRows()).find(r => r.email !== '-' && r.email.toLowerCase() !== OWN.toLowerCase())!;
  expect(target, 'a live admin other than the signed-in one').toBeTruthy();

  await page.revokeButton(target.email).click();
  expect(await page.confirmDialog()).toEqual({ title: L.revokeConfirm.title, message: L.revokeConfirm.message(target.email), buttons: ['Cancel', L.revokeConfirm.confirm] });
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  await expect(page.adminRow(target.email)).toBeVisible();
  expect(writes).toEqual([]);
});

test('PSSA023 - Verify that confirming Revoke sends one DELETE for that admin, shows "SystemAdmin access revoked." and removes the row', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const adminCalls = await page.mockAdmins({ data: ADMINS });
  const inviteCalls = await page.mockInvites({ data: [] });
  const writes = await page.interceptWrites();
  await page.open();

  await page.revokeButton(ADMINS[0].email!).click();
  await page.modal().getByRole('button', { name: L.revokeConfirm.confirm, exact: true }).click();
  await page.verifyToast(L.revoked);
  expect(writes).toEqual([{ method: 'DELETE', path: L.api.revoke(ADMINS[0].externalUserId), body: null }]);
  await expect(page.adminRow(ADMINS[0].email!)).toHaveCount(0);
  expect(await page.getAdminRows()).toHaveLength(ADMINS.length - 1);
  // The row is dropped locally; only the invitations are reloaded.
  await expect.poll(inviteCalls).toBe(2);
  expect(adminCalls()).toBe(1);
});

test('PSSA024 - Verify that the Revoke confirmation names an admin without an email by display name, else "this user"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockAdmins({ data: ADMINS });
  const writes = await page.interceptWrites();
  await page.open();

  await page.adminRowAt(2).getByRole('button').click();
  expect((await page.confirmDialog()).message).toBe(L.revokeConfirm.message('No Email Admin'));
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);

  await page.adminRowAt(3).getByRole('button').click();
  expect((await page.confirmDialog()).message).toBe(L.revokeConfirm.message('this user'));
  await page.modal().locator('.btn-close').click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('PSSA025 - Verify that a failed Revoke shows the API\'s error (or the fallback) and keeps the admin', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockAdmins({ data: ADMINS });
  let n = 0;
  const writes = await page.interceptWrites(() => (++n === 1 ? { status: 502, error: 'Microsoft Graph refused the change.' } : { status: 500 }));
  await page.open();

  for (const expected of ['Microsoft Graph refused the change.', L.revokeFailed]) {
    await page.revokeButton(ADMINS[1].email!).click();
    await page.modal().getByRole('button', { name: L.revokeConfirm.confirm, exact: true }).click();
    await page.verifyToast(expected);
    await expect(page.adminRow(ADMINS[1].email!)).toBeVisible();
    await expect(page.revokeButton(ADMINS[1].email!)).toHaveText(L.revokeText);
    await expect(page.revokeButton(ADMINS[1].email!)).toBeEnabled();
  }
  expect(writes.map(w => `${w.method} ${w.path}`)).toEqual(Array(2).fill(`DELETE ${L.api.revoke(ADMINS[1].externalUserId)}`));
});

// ── Decline invite ──────────────────────────────────────────────────────────

test('PSSA026 - Verify the Decline confirmation; Cancel sends nothing, Decline posts once, toasts and reloads both lists', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const adminCalls = await page.mockAdmins({ data: ADMINS });
  const inviteCalls = await page.mockInvites({ data: INVITES });
  const writes = await page.interceptWrites();
  await page.open();
  const button = page.inviteRow(INVITES[0].email).getByRole('button');

  await button.click();
  expect(await page.confirmDialog()).toEqual({ title: L.declineConfirm.title, message: L.declineConfirm.message(INVITES[0].email), buttons: ['Cancel', L.declineConfirm.confirm] });
  await page.modal().getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toEqual([]);

  await button.click();
  await page.modal().getByRole('button', { name: L.declineConfirm.confirm, exact: true }).click();
  await page.verifyToast(L.declined);
  expect(writes.map(w => `${w.method} ${w.path}`)).toEqual([`POST ${L.api.decline(INVITES[0].userInviteId)}`]);
  await expect.poll(inviteCalls).toBe(2);
  await expect.poll(adminCalls).toBe(2);
});

test('PSSA027 - Verify that a failed Decline shows the API\'s error (or the fallback) and keeps the invitation', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockInvites({ data: INVITES });
  let n = 0;
  const writes = await page.interceptWrites(() => (++n === 1 ? { status: 400, error: 'Invite is no longer pending.' } : { status: 500 }));
  await page.open();

  for (const expected of ['Invite is no longer pending.', L.declineFailed]) {
    await page.inviteRow(INVITES[2].email).getByRole('button').click();
    await page.modal().getByRole('button', { name: L.declineConfirm.confirm, exact: true }).click();
    await page.verifyToast(expected);
    await expect(page.inviteRow(INVITES[2].email)).toBeVisible();
    await expect(page.inviteRow(INVITES[2].email).getByRole('button')).toHaveText(L.declineText);
  }
  expect(writes).toHaveLength(2);
});
