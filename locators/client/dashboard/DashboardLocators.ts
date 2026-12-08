export class DashboardLocators {
  // Post-login domain is customerportal.dev.paycile.com
  static readonly dashboardHeading = 'Home';
  static readonly dashboardUrl = '/dashboard';

  // Navigation sidebar links. Confirmed live 2026-10-26: in "All Accounts" mode the sidebar
  // only has Dashboard + My Account; the account-scoped links below appear only after a
  // specific account is selected in the header account switcher.
  static readonly dashboardNavLink = 'Dashboard';
  static readonly myAccountNavLink = 'My Account';
  static readonly collapseSidebarLink = 'Collapse sidebar';
  static readonly expandSidebarLink = 'Expand sidebar';
  static readonly sidebarGreeting = 'Hello';
  static readonly accountScopedNavLinks = [
    'My Invoices',
    'My Contracts',
    'Account Ledger',
    'Account Info',
    'Customer Information',
    'Payment Methods',
    'Auto Payment',
  ];
  static readonly myInvoicesNavLink = 'My Invoices';
  static readonly invoicesNavLink = 'My Invoices';       // alias kept for compatibility
  static readonly paymentMethodsNavLink = 'Payment Methods';
  // Legacy links from the pre-2026-10 sidebar - no longer rendered on dev, kept only
  // because other specs still import them.
  static readonly myUnitsNavLink = 'My Units';
  static readonly paymentDeductionNavLink = 'Payment Deduction';
  static readonly settingsNavLink = 'Settings';
  static readonly changePasswordNavLink = 'Change Password';

  // Header account switcher (Angular custom dropdown, not a native <select>)
  static readonly accountSwitcherToggle = '.property-dropdown-toggle';
  static readonly accountSwitcherLabel = '.property-dropdown-toggle .property-label';
  static readonly accountSwitcherItem = '.property-dropdown-item';
  static readonly accountSwitcherItemName = '.property-item-name';
  static readonly accountSwitcherList = '.property-dropdown-list';
  static readonly accountSearchBox = 'Search accounts';
  static readonly allAccountsOption = 'All Accounts';
  static readonly noAccountsMatchText = 'No accounts match';
  static readonly accountAddressMapsLink = 'a[href*="google.com/maps"]';

  // Dashboard section headings
  static readonly announcementsSectionHeading = 'Announcements';
  static readonly makePaymentSection = 'Make a Payment';
  static readonly automaticPaymentsSection = 'Automatic Payments';
  static readonly activeContractsSection = 'Active Contracts';
  static readonly insuranceSection = 'Insurance';
  static readonly supportRequestSection = 'Support Request';

  // Table columns
  static readonly makePaymentColumns = ['Account', 'Invoice #', 'Due Date', 'Amount Due', 'Action'];
  static readonly activeContractsColumns = ['Contract', 'Account', 'Code', 'Effective From', 'Effective To', 'Actions'];
  static readonly noOutstandingPaymentsText = 'No outstanding payments.';
  static readonly noActiveContractsText = 'No active contracts found.';

  // Section messages
  static readonly selectAccountForAutopayText = 'Please select a specific account from the dropdown above to manage automatic payments.';

  // Dashboard action buttons
  static readonly payNowButton = 'Pay Now';
  static readonly setUpAutopayButton = 'Set Up Autopay';
  static readonly purchaseInsuranceButton = 'Purchase Insurance';
  static readonly learnMoreButton = 'Learn More';
  static readonly supportRequestButton = 'Support Request';
  static readonly closeButton = 'Close';

  // "Learn More" insurance dialog
  static readonly insuranceDialogTitle = 'What Is Insurance?';
  static readonly insuranceDialogGotItButton = 'Got It';

  // Pay Now destination
  static readonly payInvoiceUrl = '/accounts/pay-rent';
  static readonly payInvoiceHeading = 'Pay Invoice';
  static readonly myAccountUrl = '/accounts/my-account';

  // Legacy property/address locators (pre-2026-10 layout)
  static readonly propertyAddressLink = '100 West Channel Road';
  static readonly propertyInfoSection = '//*[contains(@class,"property")] | //aside | //nav';
  static readonly balanceDueSection = '//*[contains(text(),"Make a Payment")] | //*[contains(text(),"Balance")]';
}
