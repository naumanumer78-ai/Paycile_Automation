// Locators for /account-setup ("Account Setup" under the sidebar's ACCT MANAGEMENT section).
// Org-scoped. Confirmed live 2026-10-29. Each sub-page has its own locators file in this
// folder; this one holds the hub plus what the sub-pages share.
export class AccountSetupLocators {
  static readonly pageUrl = '/account-setup';
  static readonly sidebarLinkText = 'Account Setup';

  // ── Hub ──────────────────────────────────────────────────────────────────
  // Scoped to the breadcrumb header: the Support Requests sub-page has a second
  // h4.page-title inside its content card.
  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Account Setup';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumbHome = 'Home';
  // Blue banner: "<Org name> - Account Setup".
  static readonly bannerHeading = '.card-header h4';
  static readonly bannerTitleFor = (org: string) => `${org} - Account Setup`;
  static readonly bannerSubtitle = 'Configure account settings and business rules for your organization';

  // Cards are div[role=button] with an aria-label "Navigate to <name> setup"; each shows a
  // "Configure" hint and a "Setup" badge.
  static readonly setupCard = '.setup-card';
  static readonly cardAriaLabelFor = (name: string) => `Navigate to ${name} setup`;
  static readonly cardConfigureText = 'Configure';
  static readonly cardBadgeText = 'Setup';

  static readonly cards = [
    {
      name: 'Account Branding',
      description: 'Set branding for containers that have income accounts',
      url: '/account-setup/branding',
      pageTitle: 'Account Branding',
      breadcrumbLeaf: 'Branding',
    },
    {
      name: 'Account Information',
      description: 'Manage contact, address, tax, and timezone details for container accounts',
      url: '/account-setup/account-information',
      pageTitle: 'Account Information',
      breadcrumbLeaf: 'Account Information',
    },
    {
      name: 'Announcements',
      description: 'Create and manage announcement banners displayed to residents in the web portal',
      url: '/account-setup/announcements',
      // The sub-page's page title says "Account Announcements"; its card heading says "Announcements".
      pageTitle: 'Account Announcements',
      breadcrumbLeaf: 'Announcements',
    },
    {
      name: 'Support Requests',
      description: 'Review customer support requests, reply, and update status for this organization',
      url: '/account-setup/support-requests',
      pageTitle: 'Support Requests',
      breadcrumbLeaf: 'Support Requests',
    },
  ] as const;

  // ── Shared by the sub-pages ──────────────────────────────────────────────
  static readonly toast = 'app-toasts ngb-toast';
  // Account Information and Announcements use the same custom account dropdown
  // (button.account-tree-select-toggle + .dropdown-menu of buttons).
  static readonly accountTreeToggle = 'button.account-tree-select-toggle';
  static readonly openDropdownItem = '.dropdown-menu.show button';
  static readonly chooseAccountPlaceholder = '-- Choose an account --';

  // ── API ──────────────────────────────────────────────────────────────────
  static readonly treeApi = '/portal/api/v1/accounts/tree';
}
