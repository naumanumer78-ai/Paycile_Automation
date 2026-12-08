export class ServiceCatalogLocators {
  static readonly pageUrl = '/tenant-setup/service-definitions';
  static readonly cardHeading = "Your Organization's Service Catalog";
  static readonly descriptionStart = 'Define the reusable services (income line items)';
  static readonly searchPlaceholder = 'Search by code or name...';
  static readonly addFromCatalogButton = 'Add from System Catalog';
  static readonly addServiceButton = 'Add Service';

  static readonly tableColumnHeaders = ['Code', 'Name', 'Billing Type', 'Unit of Measure', 'Status', 'Actions'];
  static readonly col = { code: 0, name: 1, billingType: 2, unitOfMeasure: 3, status: 4 };
  static readonly billingTypes = ['Recurring', 'One-Time', 'Recurring or One-Time', 'Usage-Based'];
  static readonly statusValues = ['Active', 'Inactive'];
  // Shown for an empty catalog AND (misleadingly) for a search with no matches - PSSC005
  static readonly emptyStateMessage = 'No services defined yet. Add one from the system catalog or create your own.';

  // Row "More actions" menu (ngbDropdown)
  static readonly moreActionsButton = 'More actions';
  static readonly menuItem = '.dropdown-menu.show .dropdown-item';
  static readonly menuEditDetails = 'Edit details';
  static readonly menuDeactivate = 'Deactivate';
  static readonly menuDelete = 'Delete';

  // Add / Edit Service modal. Code is readonly in Edit and not sent on PUT.
  static readonly addModalHeading = 'Add Service';
  static readonly editModalHeading = 'Edit Service';
  static readonly codeField = '[formcontrolname="code"]';
  static readonly nameField = '[formcontrolname="name"]';
  static readonly descriptionField = '[formcontrolname="description"]';
  static readonly billingTypeSelect = '[formcontrolname="defaultBillingType"]';
  static readonly unitOfMeasureField = '[formcontrolname="defaultUnitOfMeasure"]';
  static readonly isActiveCheckbox = '[formcontrolname="isActive"]';
  static readonly createServiceButton = 'Create Service';
  static readonly saveChangesButton = 'Save Changes';
  static readonly cancelButton = 'Cancel';

  // Delete confirm
  static readonly deleteModalHeading = (name: string) => `Delete "${name}"?`;
  static readonly deleteModalMessage = 'This will soft-delete the catalog entry.';
  static readonly deleteConfirmButton = 'Delete';

  // "Add from System Catalog" modal. The add button's label tracks the selection:
  // "Add Services" (disabled) / "Add 1 Service" / "Add N Services".
  static readonly catalogModalHeading = 'Add from System Catalog';
  static readonly catalogSelectedCount = (n: number, total: number) => `${n} of ${total} selected`;
  static readonly catalogSelectAll = 'Select all';
  static readonly catalogClearAll = 'Clear all';
  static readonly catalogAddButton = /^Add (\d+ )?Services?$/;
  static readonly catalogAddLabel = (n: number) => n === 0 ? 'Add Services' : `Add ${n} Service${n === 1 ? '' : 's'}`;

  static readonly toast = 'app-toasts ngb-toast';
  static readonly toastCreated = 'Service created.';
  static readonly toastUpdated = 'Service updated.';
  static readonly toastDeactivated = 'Service deactivated.';
  static readonly toastDeleted = 'Service deleted.';
  static readonly toastCatalogAdded = (n: number, org: string) => `Added ${n} service${n === 1 ? '' : 's'} to ${org}.`;

  // POST /service-definitions (also one per catalog pick), PUT|DELETE /service-definitions/{id}
  static readonly servicesApiGlob = '**/api/v1/service-definitions**';
}
