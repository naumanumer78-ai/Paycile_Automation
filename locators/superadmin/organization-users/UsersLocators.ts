// Locators for /users ("Organization Users" under the sidebar's ORG MANAGEMENT section).
// Org-scoped. Redesigned page, confirmed live 2026-11-04.
export class UsersLocators {
  static readonly pageUrl = '/users';
  static readonly sidebarLinkText = 'Organization Users';

  // The page title still says "Users" although the sidebar link says "Organization Users".
  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Users';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'Users'];

  // ── Invite form ──────────────────────────────────────────────────────────
  static readonly inviteHeading = 'Invite user to organization';
  static readonly inviteHelperText = 'We create the account in Microsoft External ID and email a set-password link. The link is valid for 7 days.';
  static readonly fields = {
    email: '#userEmail',
    displayName: '#displayName',
    firstName: '#firstName',
    lastName: '#lastName',
    phone: '#phoneNumber',
    role: '#userRole',
  };
  // Display Name and Phone Number were removed from the invite form 2026-12-01 (their ids stay in
  // `fields` only so the skipped PSUS011/PSUS012 still compile).
  static readonly fieldLabels = ['Email *', 'First Name', 'Last Name', 'Role *'];
  static readonly emailPlaceholder = 'user@example.com';
  static readonly phonePlaceholder = 'Enter mobile number';
  static readonly maxLengths = { email: 254, firstName: 64, lastName: 64 };
  static readonly rolePlaceholder = 'Select a role';
  static readonly countrySelector = 'button.country-selector';
  static readonly countrySearchPlaceholder = 'Search country or code';
  static readonly sendInviteButton = 'Send Invite';
  static readonly invalidEmailError = 'Please enter a valid email address.';
  static readonly roleRequiredError = 'Please select a role.';
  static readonly invalidPhoneError = 'Enter a valid phone number';
  // Shown under Email after the /users/lookup call.
  static readonly newUserHint = 'New — an External ID account will be created on invite.';
  static readonly existingUserHint = "Existing Paycile user — they'll just be added to this organization.";
  static readonly displayNameLockedHint = "Not editable for an existing user — it's managed in Microsoft External ID and changed from their profile.";
  static readonly inviteSentToast = 'Invitation sent. The invitee will receive sign-in credentials by email.';
  // The info icon next to the Role label opens this popover.
  static readonly roleInfoTitle = 'What each role grants';
  static readonly popover = 'ngb-popover-window';

  // ── Organization Users table ─────────────────────────────────────────────
  static readonly usersHeading = 'Organization Users';
  // Phone column removed 2026-12-01.
  static readonly usersColumns = ['Email', 'Display Name', 'User Status', 'Role', 'Membership', 'Last Login', 'Created', 'Actions'];
  static readonly editButtonTitle = 'Edit Assignment';
  static readonly removeButtonTitle = 'Remove from Organization';
  static readonly ownEditTitle = "You can't modify your own role or permissions.";
  static readonly ownRemoveTitle = "You can't remove your own account from the organization.";
  // Inline edit inside the Role cell: role select, "Active Membership" checkbox, Save/Cancel icons.
  static readonly activeMembershipLabel = 'Active Membership';
  static readonly inlineSaveTitle = 'Save';
  static readonly inlineCancelTitle = 'Cancel';
  static readonly userUpdatedToast = 'Organization user updated successfully.';
  static readonly removeModalTitle = 'Confirm Remove';
  static readonly removeMessageFor = (email: string) => `Are you sure you want to remove ${email} from this organization?`;
  static readonly removeNote = 'This removes the organization membership only. The platform user account is not deleted.';
  static readonly removeConfirmButton = 'Remove User';
  static readonly removedToastFor = (email: string) => `User ${email} removed from organization successfully.`;

  // ── Pending Invitations ──────────────────────────────────────────────────
  static readonly pendingHeading = 'Pending Invitations';
  static readonly pendingColumns = ['Email', 'Role', 'Expires', 'Actions'];
  static readonly noPendingText = 'No pending invitations.';
  static readonly declineButton = 'Decline invite';
  static readonly declineModalTitle = 'Decline invitation';
  static readonly declineMessageFor = (email: string) => `Decline the invitation to ${email}? The link in their email will stop working.`;
  static readonly declineConfirmButton = 'Decline';
  static readonly declinedToast = 'Invitation declined. The link is no longer valid.';

  static readonly modal = '.modal.show';
  static readonly toast = 'app-toasts ngb-toast';

  // ── API ──────────────────────────────────────────────────────────────────
  static readonly orgUsersApiPattern = /\/api\/v1\/tenants\/organizations\/\d+\/organization-users$/;
  static readonly usersApiPattern = /\/api\/v1\/users$/;
  static readonly assignableRolesApi = '/portal/api/v1/tenants/roles/assignable';
  static readonly invitesApiGlob = '**/api/v1/users/invites?status=Sent';
  static readonly lookupApi = '/portal/api/v1/users/lookup';
  static readonly invitesApi = '/portal/api/v1/users/invites';
  static readonly orgUserApi = (organizationUserId: number) => `/portal/api/v1/tenants/organization-users/${organizationUserId}`;
  static readonly declineApi = (userInviteId: number) => `/portal/api/v1/users/invites/${userInviteId}/decline`;
  static readonly writeGlob = '**/api/v1/**';
}
