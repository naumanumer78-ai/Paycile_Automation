// Locators for /contract-templates ("Contract Templates" under the sidebar's ACCT MANAGEMENT
// section). Org-scoped. Confirmed live 2026-10-29.
export class ContractTemplatesLocators {
  static readonly pageUrl = '/contract-templates';
  static readonly addUrl = '/contract-templates/add';
  static readonly sidebarLinkText = 'Contract Templates';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Contract Templates';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';

  // ── List ─────────────────────────────────────────────────────────────────
  static readonly toolbar = '.contracts-toolbar';
  static readonly searchPlaceholder = 'Search by name or code...';
  static readonly accountFilterLabel = 'Filter by account';
  static readonly allAccountsOption = 'All accounts';
  static readonly clearButton = 'Clear';
  static readonly addTemplateButton = 'Add Template';
  static readonly summaryFor = (from: number, to: number, total: number) => `Showing ${from} to ${to} of ${total} contract templates`;
  static readonly tableColumns = ['Name', 'Code', 'Account', 'Billing', 'Actions'];
  static readonly noMatchText = 'No Matching Contract Templates';
  static readonly emptyValue = '-';
  static readonly rowMenuItems = ['Update Template', 'View Document', 'Delete'];
  static readonly openMenuItem = '.dropdown-menu.show .dropdown-item';

  // API billingFrequency number <-> label.
  static readonly billingFrequencies = ['Monthly', 'Quarterly', 'Semi-Annual', 'Annual'];

  // ── Delete confirm (modal) ───────────────────────────────────────────────
  static readonly modal = '.modal.show';
  static readonly deleteConfirmTitle = 'Confirm Delete';
  static readonly deleteConfirmFor = (name: string) => `Are you sure you want to delete "${name}"?`;
  static readonly deletedToast = 'Contract template deleted successfully.';

  // ── Detail (view: /contract-templates/{id}; edit: ?edit=true) ────────────
  static readonly detailTitle = 'Contract Template Details';
  static readonly detailLabels = ['Name', 'Code', 'Account', 'Billing Frequency'];
  static readonly emptyDetailValue = '—';
  static readonly updateContractTemplateButton = 'Update Contract Template';
  static readonly deleteContractTemplateButton = 'Delete Contract Template';
  static readonly backButton = 'Back to Contract Templates';
  static readonly linesHeading = 'Contract Template Lines';
  static readonly addLineButton = 'Add Line';
  static readonly lineColumns = ['Service', 'Description', 'Qty', 'Unit Price', 'Total', 'UOM', 'Status', 'Actions'];
  static readonly lineMenuItems = ['Edit', 'Delete'];
  static readonly billOnceTag = 'Bill once';
  static readonly documentsHeading = 'Documents';
  static readonly documentsHint = 'PDF, DOCX, XLSX, JPG, or PNG — max 25 MB each';
  static readonly uploadButton = 'Upload';
  static readonly uploadButtonFor = (n: number) => `Upload (${n})`;
  static readonly fileInput = '.page-wrapper input[type=file]';
  static readonly fileAccept = '.pdf,.jpg,.jpeg,.png,.docx,.xlsx,application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  static readonly readyToUpload = 'Ready to upload';
  static readonly newBadge = 'New';
  static readonly noDocumentsText = 'No documents on this template yet.';
  static readonly docDeleteTitle = 'Delete Document';
  static readonly docDeleteFor = (fileName: string) => `Delete "${fileName}" from this template?`;
  static readonly docDeletedToast = 'Document deleted successfully.';
  static readonly blockedTypeToast = (fileName: string) => `"${fileName}" is a blocked type (EXE, DLL, ZIP/RAR, scripts are not allowed).`;
  static readonly tooLargeToast = (fileName: string) => `"${fileName}" must be 25 MB or smaller.`;

  // ── Line modal (Add / Edit Contract Template Line) ───────────────────────
  static readonly addLineTitle = 'Add Contract Template Line';
  static readonly editLineTitle = 'Edit Contract Template Line';
  static readonly servicePlaceholder = 'Select service';
  static readonly lineService = '#accountServiceId';
  static readonly lineBillingType = '#billingType';
  static readonly lineDescription = '#description';
  static readonly lineUom = '#unitOfMeasure';
  static readonly lineUnitPrice = '#unitPrice';
  static readonly lineQuantity = '#quantity';
  static readonly lineBillOnce = '#lineBillOnce';
  static readonly lineActive = '#lineIsActive';
  static readonly lineDescriptionMaxLength = 1000;
  static readonly lineUomMaxLength = 50;
  static readonly lineDescriptionPlaceholder = 'Fall back to use service description';
  static readonly saveLineButton = 'Save Line';
  static readonly unitPriceRequiredError = 'Unit price is required';
  static readonly unitPriceNegativeError = 'Unit price cannot be negative.';
  static readonly quantityRequiredError = 'Quantity is required';
  static readonly quantityNegativeError = 'Quantity cannot be less than 0.';
  static readonly quantityRangeHint = (min: number, max: number) => `Minimum quantity: ${min}. Maximum quantity: ${max}.`;
  static readonly lineDeleteFor = 'Are you sure you want to delete this contract template line?';
  static readonly lineAddedToast = 'Contract template line added successfully.';
  static readonly lineUpdatedToast = 'Contract template line updated successfully.';
  static readonly lineDeletedToast = 'Contract template line deleted successfully.';

  // ── Add / Edit form ──────────────────────────────────────────────────────
  static readonly addTitle = 'Add Contract Template';
  static readonly accountSelectLabel = 'Account *';
  static readonly accountPlaceholder = 'Select account';
  static readonly accountHint = 'Same accounts as Customers — containers that have income accounts.';
  static readonly nameLabel = 'Name *';
  static readonly codeLabel = 'Code';
  static readonly billingLabel = 'Billing Frequency *';
  static readonly nameMaxLength = 200;
  static readonly codeMaxLength = 50;
  static readonly updateTemplateButton = 'Update Template';
  static readonly cancelButton = 'Cancel';
  static readonly nameRequiredError = 'Name is required';
  static readonly updatedToast = 'Contract template updated successfully.';

  // ── Toasts / API ─────────────────────────────────────────────────────────
  static readonly toast = 'app-toasts ngb-toast';
  static readonly treeApi = '/portal/api/v1/accounts/tree';
  static readonly contractsApi = '/portal/api/v1/contracts';
  static readonly contractApi = (id: number) => `/portal/api/v1/contracts/${id}`;
  static readonly contractsWriteGlob = '**/api/v1/contracts**';
  static readonly lineApi = (id: number, lineId: number) => `/portal/api/v1/contracts/${id}/lines/${lineId}`;
  static readonly linesApi = (id: number) => `/portal/api/v1/contracts/${id}/lines`;
  static readonly documentApi = (id: number, docId: number) => `/portal/api/v1/contracts/${id}/documents/${docId}`;
  static readonly documentsApi = (id: number) => `/portal/api/v1/contracts/${id}/documents`;
  static readonly accountServicesGlob = '**/api/v1/accounts/*/services';
}
