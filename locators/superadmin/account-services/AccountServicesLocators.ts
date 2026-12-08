// Locators for /account-services ("Account Services" under the sidebar's ACCT MANAGEMENT
// section). Org-scoped. Confirmed live 2026-10-29.
export class AccountServicesLocators {
  static readonly pageUrl = '/account-services';
  static readonly sidebarLinkText = 'Account Services';

  // The page title (h4.page-title) and the left card's title (h4.card-title) both read
  // "Account Services", so headings are scoped by class.
  static readonly pageTitle = 'h4.page-title';
  static readonly cardTitle = 'h4.card-title';
  static readonly heading = 'Account Services';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumbHome = 'Home';
  static readonly pickerHelperText = 'Pick an income account to manage its assigned services.';
  static readonly emptyDetailText = 'Select an income account to manage its services.';

  // ── Left pane: income account picker ─────────────────────────────────────
  // One .account-group per parent account. The header's text is the parent name (shown
  // upper-cased by CSS); its title attribute holds the full path, e.g.
  // "Nauman Umer Property › Commercial". Income account names repeat across groups
  // ("Income" x3), so buttons must be scoped to their group.
  static readonly searchPlaceholder = 'Search by name or code...';
  static readonly accountPicker = '.account-picker';
  static readonly accountGroup = '.account-group';
  static readonly accountGroupHeader = '.account-group-header';
  static readonly accountButton = '.account-picker button.list-group-item';
  static readonly noAccountsText = 'No income accounts found.';
  static readonly pathSeparator = ' › ';

  // ── Right pane: services panel ───────────────────────────────────────────
  static readonly servicesPanel = 'app-account-services-panel';
  static readonly panelDescription = "Services enabled on this income account. Assign one from the organization's service catalog.";
  static readonly addServiceButton = 'Add Service';
  static readonly tableColumnHeaders = ['Code', 'Name', 'Billing Type', 'Unit Price', 'Status', 'Actions'];
  static readonly moreActionsTitle = 'More actions';
  // The row menu is an ngbDropdown with container="body", so it renders outside the panel.
  static readonly openRowMenuItem = '.dropdown-menu.show .dropdown-item';
  static readonly activeMenuItems = ['Edit details', 'Deactivate', 'Remove'];
  static readonly inactiveMenuItems = ['Edit details', 'Activate', 'Remove'];
  static readonly activeBadge = 'Active';
  static readonly inactiveBadge = 'Inactive';
  static readonly emptyValue = '-';

  // API billingType -> label shown in the table and the Billing Type select.
  static readonly billingTypeLabels: Record<string, string> = {
    Recurring: 'Recurring',
    OneTime: 'One-Time',
    RecurringOrOneTime: 'Recurring or One-Time',
    UsageBased: 'Usage-Based',
  };

  // ── Add / Edit service form (inline, replaces the table) ─────────────────
  // Since 2026-12-01 Catalog Service is an ngbDropdown, not a <select>: the toggle shows the
  // placeholder (or the chosen service) and each option is a .dropdown-item "CODE — Name".
  static readonly catalogServiceToggle = 'button.catalog-service-toggle';
  static readonly catalogServiceItems = '.catalog-service-menu .dropdown-item';
  static readonly displayNameInput = '[formcontrolname="displayName"]';
  static readonly billingTypeSelect = 'select[formcontrolname="billingType"]';
  static readonly descriptionInput = '[formcontrolname="description"]';
  static readonly unitOfMeasureInput = '[formcontrolname="unitOfMeasure"]';
  static readonly unitPriceInput = '[formcontrolname="defaultUnitPrice"]';
  static readonly minQuantityInput = '[formcontrolname="minimumQuantity"]';
  static readonly maxQuantityInput = '[formcontrolname="maximumQuantity"]';
  static readonly activeCheckbox = '[formcontrolname="isActive"]';
  static readonly catalogServicePlaceholder = 'Select a service...';
  // Option text is "CODE — Name" (em dash).
  static readonly catalogOptionSeparator = ' — ';
  static readonly formLabels = ['Catalog Service *', 'Display Name', 'Billing Type *', 'Description', 'Unit of Measure', 'Suggested Unit Price', 'Minimum Quantity', 'Maximum Quantity'];
  static readonly billingTypeOptions = ['Recurring', 'One-Time', 'Recurring or One-Time', 'Usage-Based'];
  static readonly defaultBillingType = 'Recurring';
  static readonly displayNameMaxLength = 100;
  static readonly descriptionMaxLength = 500;
  static readonly unitOfMeasureMaxLength = 50;
  static readonly cancelButton = 'Cancel';
  static readonly assignServiceButton = 'Assign Service';
  static readonly saveChangesButton = 'Save Changes';
  static readonly catalogRequiredError = 'A catalog service is required.';
  static readonly negativeNumberError = 'Must be 0 or greater';

  // ── Remove: inline confirm inside the panel, not a modal ─────────────────
  static readonly removeConfirmFor = (name: string) => `Remove ${name} from this account?`;
  static readonly removeConfirmYes = 'Yes, remove';

  // ── Toasts ───────────────────────────────────────────────────────────────
  static readonly toast = 'app-toasts ngb-toast';
  static readonly assignedToast = 'Service assigned to account.';
  static readonly updatedToast = 'Account service updated.';
  static readonly deactivatedToast = 'Service deactivated for this account.';
  static readonly activatedToast = 'Service activated for this account.';
  static readonly removedToast = 'Service removed from account.';

  // ── API ──────────────────────────────────────────────────────────────────
  static readonly treeApi = '/portal/api/v1/accounts/tree';
  static readonly servicesApiGlob = '**/api/v1/accounts/*/services**';
  static readonly servicesApiPath = (accountId: number) => `/portal/api/v1/accounts/${accountId}/services`;
}
