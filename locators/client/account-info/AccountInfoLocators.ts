export class AccountInfoLocators {
  // ── Account Information page (confirmed live 2026-10-27, dev) ───────────
  // Read-only. Sidebar link "Account Info" only with a specific account selected;
  // opening the URL in "All Accounts" mode redirects to My Account.
  static readonly sidebarLink = 'Account Info';
  static readonly heading = 'Account Information';
  static readonly url = '/accounts/account-information';
  static readonly subtitle = 'Contact and location details for the currently selected account.';
  static readonly pageRoot = 'app-account-information';
  static readonly accountEyebrow = 'Account';
  static readonly statusPill = '.status-pill';
  static readonly detailsPanelTitle = 'Account Info';
  static readonly infoItem = '.info-item';
  static readonly infoLabel = '.info-label';
  static readonly infoValue = '.info-value';
  static readonly fieldLabels = ['Primary Contact', 'Primary Email', 'Primary Phone', 'Website URL', 'Time Zone', 'Address', 'Notes'];
  static readonly noValue = '—';
  static readonly mapsSearchUrl = 'https://www.google.com/maps/search/?api=1&query=';

  // Right-hand panel: "Managing" for an account linked from another customer,
  // "Managed By" for the customer's own account.
  static readonly managingPanel = 'aside.managing-panel';
  static readonly managingTitle = 'Managing';
  static readonly managingSubtitle = "You linked this location from another customer's account.";
  static readonly managingName = '.managing-name';
  static readonly managingEmail = '.managed-by-email';
  static readonly managedByTitle = 'Managed By';
  static readonly managedBySubtitle = 'Users who linked this account to their portal.';
  static readonly managedByEmptyText = 'No one has linked this account yet.';

  // Header "org" pill: account name, owner email and address link
  static readonly headerOrgPill = '.org-info-pill';
  static readonly headerOrgSubtitle = '.pill-subtitle';
  static readonly headerAddressLink = '.org-info-pill a.pill-link';

  static readonly myAccountUrl = '/accounts/my-account';
  static readonly myAccountLink = 'My Account';
}
