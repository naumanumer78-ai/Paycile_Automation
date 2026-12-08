// Locators for System Catalog (/system-catalog, sidebar Sys Administration › System Catalog).
// Checked live and against the app-system-catalog source 2026-11-06.
export class SystemCatalogLocators {
  static readonly pageUrl = '/system-catalog';
  static readonly sidebarLinkText = 'System Catalog';
  static readonly root = 'app-system-catalog';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'System Catalog';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'System Catalog'];
  static readonly cardTitle = 'app-system-catalog h4.card-title';
  static readonly intro = 'System-defined services visible to every organization. Organizations copy these into their own catalog to use or customize them — editing an entry here only affects future copies, not ones already added.';

  static readonly search = 'app-system-catalog input[placeholder="Search by code or name..."]';
  static readonly addButton = 'Add System Service';
  static readonly spinner = 'app-system-catalog app-spinner';
  static readonly table = 'app-system-catalog table';
  static readonly headers = ['Code', 'Name', 'Billing Type', 'Unit of Measure', 'Status', 'Actions'];
  static readonly empty = 'No system-defined services yet.';
  static readonly loadFailed = 'Failed to load the system catalog.';

  // Row "More actions" menu; rendered in <body> (container: 'body').
  static readonly moreActions = 'button[title="More actions"]';
  static readonly openMenu = '.dropdown-menu.show';
  static readonly menu = { edit: 'Edit details', deactivate: 'Deactivate', activate: 'Activate', delete: 'Delete' };

  static readonly billingTypes = [
    { value: 'Recurring', label: 'Recurring' },
    { value: 'OneTime', label: 'One-Time' },
    { value: 'RecurringOrOneTime', label: 'Recurring or One-Time' },
    { value: 'UsageBased', label: 'Usage-Based' },
  ];
  static readonly status = { active: { text: 'Active', badge: 'bg-success' }, inactive: { text: 'Inactive', badge: 'bg-secondary' } };

  // ── Add / edit modal (backdrop "static") ────────────────────────────────
  static readonly modal = '.modal.show';
  static readonly addTitle = 'Add System Service';
  static readonly editTitle = 'Edit Service';
  static readonly fields = {
    code: '.modal.show [formcontrolname="code"]',
    name: '.modal.show [formcontrolname="name"]',
    description: '.modal.show [formcontrolname="description"]',
    billingType: '.modal.show [formcontrolname="defaultBillingType"]',
    unit: '.modal.show [formcontrolname="defaultUnitOfMeasure"]',
    active: '.modal.show #isActive',
  };
  static readonly labels = ['Code *', 'Name *', 'Description', 'Default Billing Type *', 'Default Unit of Measure'];
  static readonly placeholders = { code: 'e.g. PARKING', name: 'e.g. Parking', description: 'Optional description', unit: 'e.g. Space, Hour' };
  static readonly fieldError = '.modal.show .invalid-feedback';
  static readonly createButton = 'Create Service';
  static readonly saveButton = 'Save Changes';
  static readonly msg = {
    codeRequired: 'Code is required.',
    nameRequired: 'Name is required.',
    unitMax: 'Max 50 characters',
    created: 'Service added to the platform catalog.',
    updated: 'Service updated.',
    saveFailed: 'Failed to save the service.',
    activated: 'Service activated.',
    deactivated: 'Service deactivated.',
    toggleFailed: 'Failed to update status.',
    deleted: 'Service deleted.',
    deleteFailed: 'Failed to delete the service. It may still be copied into an organization\'s catalog — deactivate it instead.',
  };

  // ── Delete modal ────────────────────────────────────────────────────────
  static readonly deleteTitle = (name: string) => `Delete "${name}"?`;
  static readonly deleteText = 'This will soft-delete the platform catalog entry. It\'s blocked if it\'s still copied into an organization\'s catalog — deactivate it instead.';
  static readonly deleteError = '.modal.show .alert-danger';

  static readonly toast = 'app-toasts ngb-toast';

  // ── API ─────────────────────────────────────────────────────────────────
  static readonly api = {
    list: '/portal/api/v1/service-definitions',
    create: '/portal/api/v1/service-definitions/system',
    item: (id: number) => `/portal/api/v1/service-definitions/system/${id}`,
  };
}
