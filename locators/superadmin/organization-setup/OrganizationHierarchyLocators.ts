export class OrganizationHierarchyLocators {
  static readonly pageUrl = '/tenant-setup/organization-accounts';
  static readonly pageHeading = 'Organization Hierarchy';
  static readonly description = "Build your organization's account hierarchy. Container accounts organize the structure; Income and Expense accounts are where contracts attach.";

  static readonly listViewButton = 'List';
  static readonly chartViewButton = 'Chart';
  static readonly viewModeGroup = 'View mode';
  static readonly searchPlaceholder = 'Search by name or code...';
  static readonly clearSearchButton = 'Clear search';

  // Per-node buttons. Containers get an unnamed expand/collapse chevron first, then "Add
  // account under this container"; Income/Expense nodes only get "More actions".
  static readonly addChildButton = 'Add account under this container';
  static readonly moreActionsButton = 'More actions';
  static readonly nodeName = 'span.fw-semibold';

  // "More actions" menu (ngbDropdown). The current status's "Set status" item is disabled.
  static readonly menuItem = '.dropdown-menu.show .dropdown-item';
  static readonly menuEditDetails = 'Edit details';
  static readonly menuMove = 'Move to another parent';
  static readonly menuManageBranding = 'Manage branding';   // containers
  static readonly menuManageServices = 'Manage services';   // income/expense
  static readonly menuSetActive = 'Set status: Active';
  static readonly menuSetInactive = 'Set status: Inactive';
  static readonly menuSetArchived = 'Set status: Archived';
  static readonly menuDelete = 'Delete';

  // Add / Edit account modal
  static readonly addModalHeading = (parent: string) => `Add Account Under "${parent}"`;
  static readonly editModalHeading = 'Edit Account';
  static readonly accountTypes = ['Container', 'Income', 'Expense'];
  static readonly accountTypeHelp: Record<string, string> = {
    Container: 'Groups accounts together — cannot hold contracts directly.',
    Income: 'Holds income contracts (rent, fees, etc.).',
    Expense: 'Holds expense contracts (payroll, vendors, etc.).',
  };
  static readonly nameField = '[formcontrolname="name"]';
  static readonly codeField = '[formcontrolname="code"]';
  static readonly levelLabelField = '[formcontrolname="levelName"]';
  // "Deluxe Disbursement (Income DDA)" block - Income accounts only. Since 2026-12-15 it is one required
  // funding-account picker (loaded from GET system/merchant-disbursements) instead of three text fields.
  static readonly disbursementHeading = 'Deluxe Disbursement (Income DDA)';
  static readonly disbursementAccountPicker = '#incomeDisbursementAccount';
  static readonly disbursementAccountLabel = 'Disbursement Account *';
  static readonly disbursementPlaceholder = 'Select a funding account';
  static readonly disbursementRequiredError = 'Select a funding account.';
  static readonly createAccountButton = 'Create Account';
  static readonly saveChangesButton = 'Save Changes';
  static readonly cancelButton = 'Cancel';

  // Move modal
  static readonly moveModalHeading = (name: string) => `Move "${name}"`;
  static readonly moveRootOption = '— No parent (root container) —';
  static readonly moveHelp = "Only Container accounts can be a parent. You can't move an account into itself or one of its own descendants.";
  static readonly moveAccountButton = 'Move Account';

  // Delete confirm
  static readonly deleteModalHeading = (name: string) => `Delete "${name}"?`;
  static readonly deleteModalMessage = 'This will soft-delete the account.';
  static readonly deleteConfirmButton = 'Delete';

  // Branding modal (containers)
  static readonly brandingModalHeading = (name: string) => `Branding — ${name}`;
  static readonly useParentBranding = 'Use Parent Branding';

  static readonly toast = 'app-toasts ngb-toast';
  static readonly toastCreated = 'Account created.';
  static readonly toastUpdated = 'Account updated.';
  static readonly toastMoved = 'Account moved.';
  static readonly toastDeleted = 'Account deleted.';
  static readonly toastStatus = (status: string) => `Status updated to ${status}.`;

  // POST /accounts, PUT|DELETE /accounts/{id}, PATCH /accounts/{id}/status|parent.
  // GET /accounts/tree also matches, so GETs fall through.
  static readonly accountsApiGlob = '**/api/v1/accounts**';
}
