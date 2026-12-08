// Locators for /account-setup/branding ("Account Branding" card on the Account Setup hub).
// Confirmed live 2026-10-29.
export class AccountBrandingLocators {
  static readonly helperText = 'Assign branding on a container account. Child containers can inherit from their parent; root containers can use Paycile branding.';
  static readonly searchPlaceholder = 'Search by name or code...';
  static readonly emptyText = 'Select a container account to manage branding.';
  static readonly accountButton = '.list-group button.list-group-item';
  // Each container button's title attribute is its full path ("Org › Parent › Name").
  static readonly noAccountsText = 'No container accounts found.';
  static readonly setBadge = 'Set';
  // The toggle's checkbox sits off-screen inside a custom switch, so click its label.
  static readonly toggleInput = '#accountBrandingInheritToggle';
  static readonly toggleClickTarget = '.branding-switch label';
  static readonly toggleLabel = '.branding-switch .toggle-label';
  static readonly useParentBrandingLabel = 'Use Parent Branding';
  static readonly usePaycileBrandingLabel = 'Use Paycile Branding';
  static readonly fields = {
    domain: '#accountBrandingDomain',
    font: '#accountBrandingFont',
    primary: '#accountBrandingPrimary',
    secondary: '#accountBrandingSecondary',
    tertiary: '#accountBrandingTertiary',
    tintBase: '#accountBrandingTintBase',
    tintAlpha: '[formcontrolname="primaryTintAlpha"]',
    fromName: '#accountBrandingFromName',
    fromAddress: '#accountBrandingFromAddress',
  };
  static readonly tintResult = '.page-wrapper code';
  static readonly saveButton = 'Save Branding';
  static readonly domainRequiredError = 'Domain is required';
  static readonly fontRequiredError = 'Font is required';
  static readonly invalidEmailError = 'Enter a valid email address';
  static readonly invalidDomainError = 'Enter a valid URL starting with http:// or https://';
  static readonly savedToast = 'Branding saved.';
  static readonly listApi = (orgId: number) => `/portal/api/v1/tenants/organizations/${orgId}/brandings`;
  static readonly listApiPattern = /\/api\/v1\/tenants\/organizations\/\d+\/brandings$/;
  static readonly writeGlob = '**/api/v1/tenants/brandings**';
}
