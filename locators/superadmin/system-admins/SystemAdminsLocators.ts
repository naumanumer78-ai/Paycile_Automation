// Locators for System Admins (/system-admins, sidebar Sys Administration › System Admins).
// Checked live and against the app-system-admin-list source 2026-11-06.
export class SystemAdminsLocators {
  static readonly pageUrl = '/system-admins';
  static readonly sidebarLinkText = 'System Admins';
  static readonly root = 'app-system-admin-list';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'System Administrators';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'System Administrators'];
  static readonly cardTitle = 'app-system-admin-list h5.card-title';
  static readonly intro = 'Invite another SystemAdmin to Paycile. A SystemAdmin is platform-wide: they belong to no organization and are granted the SystemAdmin role in Microsoft External ID.';

  // ── Invite form ─────────────────────────────────────────────────────────
  static readonly fields = {
    email: '#email',
    displayName: '#displayName',
    firstName: '#firstName',
    lastName: '#lastName',
    phone: 'input#phoneNumber',
  };
  // Display Name and Phone Number were removed from the invite form 2026-12-01 (their ids stay in
  // `fields` only for the "is gone" checks and the skipped phone tests).
  static readonly labels = ['Email *', 'First Name', 'Last Name'];
  static readonly maxLengths = { email: '254', firstName: '64', lastName: '64' };
  static readonly countryDialCode = 'app-phone-input .country-dial-code';
  static readonly submitButton = 'app-system-admin-list form button[type="submit"]';
  static readonly submitText = 'Send SystemAdmin invitation';
  static readonly fieldError = 'app-system-admin-list .invalid-feedback';
  static readonly lookupHint = 'app-system-admin-list .form-text';

  static readonly msg = {
    invalidEmail: 'Please enter a valid email address.',
    invalidPhone: 'Enter a valid phone number',
    checking: 'Checking Microsoft External ID…',
    existsInAzure: 'Already exists in External ID — no new account will be created.',
    newUser: 'New — an External ID account will be created on invite.',
    lookupError: 'Couldn\'t verify against External ID.',
    existingUser: 'Existing Paycile user — they\'ll be granted SystemAdmin, with no new email.',
    displayNameLocked: 'Not editable for an existing user — it\'s managed in Microsoft External ID and changed from their profile.',
    inviteSent: 'SystemAdmin invitation sent. The invitee will receive sign-in credentials by email.',
    inviteAccepted: (email: string) => `${email} already had a Paycile account and now has SystemAdmin access. No email was sent.`,
    inviteFailed: 'Could not send the invitation.',
  };

  // ── Current SystemAdmins ────────────────────────────────────────────────
  static readonly adminsHeading = 'Current SystemAdmins';
  static readonly adminsNote = 'Read from Microsoft External ID, which is where the role actually lives — someone granted it directly in Azure appears here too.';
  static readonly adminsTable = 'app-system-admin-list table:has(th:text-is("Paycile Record"))';
  static readonly adminsHeaders = ['Email', 'Display Name', 'Paycile Record', 'Last Login', 'Actions'];
  static readonly adminsError = 'app-system-admin-list p.text-danger';
  static readonly noAdmins = 'No SystemAdmins found.';
  static readonly adminsErrorFallback = 'Could not read the SystemAdmin list from Microsoft External ID.';
  static readonly linkedBadge = { text: 'Linked', className: 'badge bg-success', title: 'Has a Paycile user record linked to their directory account.' };
  static readonly azureBadge = { text: 'Azure only', className: 'badge bg-secondary', title: 'Holds the SystemAdmin role in Microsoft External ID with no Paycile user record. Normal — the role lives in Azure, and signing in does not create one.' };
  static readonly revokeText = 'Revoke access';
  static readonly revokeTitle = {
    enabled: 'Revoke SystemAdmin access',
    own: 'You cannot revoke your own access.',
    last: 'The last SystemAdmin cannot be removed.',
  };
  static readonly revokeConfirm = {
    title: 'Revoke SystemAdmin access',
    message: (who: string) => `Revoke SystemAdmin access for ${who}? Their other organization or customer access is kept. An existing session may retain SystemAdmin access until its token expires.`,
    confirm: 'Revoke access',
  };
  static readonly revoked = 'SystemAdmin access revoked.';
  static readonly revokeFailed = 'Could not revoke SystemAdmin access.';

  // ── Pending SystemAdmin invitations ─────────────────────────────────────
  static readonly invitesHeading = 'Pending SystemAdmin invitations';
  static readonly invitesTable = 'app-system-admin-list table:has(th:text-is("Expires"))';
  static readonly invitesHeaders = ['Email', 'Status', 'Expires', 'Actions'];
  static readonly noInvites = 'No pending SystemAdmin invitations.';
  static readonly declineText = 'Decline invite';
  static readonly declineConfirm = {
    title: 'Decline SystemAdmin invitation',
    message: (email: string) => `Decline the invitation to ${email}? Their invite link will stop working and their SystemAdmin access will be revoked.`,
    confirm: 'Decline',
  };
  static readonly declined = 'Invitation declined. The link is no longer valid.';
  static readonly declineFailed = 'Could not decline the invitation.';

  static readonly spinner = 'app-system-admin-list div.text-muted app-spinner';
  static readonly modal = '.modal.show';
  static readonly toast = 'app-toasts ngb-toast';

  // ── API ─────────────────────────────────────────────────────────────────
  static readonly api = {
    admins: '/portal/api/v1/users/system-admins',
    invites: '/portal/api/v1/users/invites',
    lookup: '/portal/api/v1/users/lookup',
    invite: '/portal/api/v1/users/invites/system-admin',
    revoke: (externalUserId: string) => `/portal/api/v1/users/system-admins/${externalUserId}`,
    decline: (inviteId: number) => `/portal/api/v1/users/invites/${inviteId}/decline`,
  };
}
