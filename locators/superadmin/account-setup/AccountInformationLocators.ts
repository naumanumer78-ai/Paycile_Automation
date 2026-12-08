// Locators for /account-setup/account-information ("Account Information" card on the
// Account Setup hub). Confirmed live 2026-10-29. The account dropdowns are shared with
// Announcements and live in AccountSetupLocators.
export class AccountInformationLocators {
  static readonly helperText = 'Contact, address, tax, and timezone details for a container account.';
  static readonly selectAccountLabel = 'Select Account';
  static readonly copyFromLabel = 'Copy information from';
  static readonly copyFromPlaceholder = '-- Accounts with saved information --';
  static readonly emptyText = 'Select an account above to view or edit its information.';
  static readonly sections = ['Contact', 'Address', 'Identifiers & timezone', 'Notes'];
  static readonly fields = {
    contactName: '#aiContactName',
    email: '#aiEmail',
    phone: '#aiPhone',
    website: '#aiWebsiteUrl',
    address1: '#aiAddress1',
    address2: '#aiAddress2',
    city: '#aiCity',
    state: '#aiState',
    zip: '#aiZip',
    country: '#aiCountry',
    taxId: '#aiTaxId',
    notes: '[formcontrolname="notes"]',
  };
  static readonly maxLengths = { contactName: 200, email: 320, website: 500, address1: 250, address2: 250, city: 100, zip: 20, taxId: 50, notes: 1000 };
  static readonly showTaxIdButton = 'Show tax id';
  static readonly hideTaxIdButton = 'Hide tax id';
  static readonly timeZoneButton = 'Time zone';
  static readonly timeZoneSearchPlaceholder = 'Search (e.g. Chicago)';
  static readonly timeZoneItem = '.timezone-select-menu.show .timezone-select-item';
  static readonly saveButton = 'Save';
  static readonly invalidEmailError = 'Enter a valid email address (max 320 characters).';
  static readonly invalidUrlError = 'Enter a valid URL starting with http:// or https://.';
  static readonly savedToast = 'Account information saved.';
  static readonly accountIdsApi = '/portal/api/v1/accounts/information/account-ids';
  static readonly infoApi = (accountId: number) => `/portal/api/v1/accounts/${accountId}/information`;
  static readonly writeGlob = '**/api/v1/accounts/*/information';
}
