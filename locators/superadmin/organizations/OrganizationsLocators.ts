export class OrganizationsLocators {
  // Redesign (confirmed live 2026-10-28): the page moved from /organizations to /tenants and
  // now loads fine on a hard reload. /organizations itself just redirects to /dashboard.
  static readonly pageUrl = '/tenants';
  static readonly addPageUrl = '/tenants/add';
  static readonly legacyPageUrl = '/organizations';

  static readonly pageHeading = 'Organizations';
  static readonly addPageHeading = 'Add Organization';
  static readonly detailPageHeading = 'Organization Detail';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';

  static readonly totalOrganizationsLabel = 'Total Organizations';
  static readonly activeOrganizationsLabel = 'Active Organizations';
  static readonly disabledOrganizationsLabel = 'Disabled Organizations';
  static readonly activeStatus = 'Active';   // row badge; was "Enabled" before 2026-12-01

  static readonly tableColumnHeaders = ['Organization', 'Status', 'Actions'];
  static readonly tableRows = 'table tbody tr.tenant-row';

  static readonly searchPlaceholder = 'Search organizations by name...';
  static readonly exportButton = 'Export';
  // Still a stub after the redesign: no download, only this toast.
  static readonly exportNotImplementedToast = 'Export functionality not implemented yet';
  static readonly addOrganizationButton = 'Add Organization';

  // Row action icons have no text, only a title attribute.
  static readonly editRowTitle = 'Edit Organization';
  // Renamed from "Disable Organization" 2026-12-01; it now opens a confirm dialog with a required reason.
  // Since 2026-12-04 one dialog offers both Suspend (the default) and Deactivate.
  static readonly disableRowTitle = 'Suspend or Deactivate Organization';
  static readonly disableDetailButton = 'Suspend or Deactivate';
  static readonly deleteRowTitle = 'Delete Organization';

  static readonly deactivateDialogTitle = 'Change status of';
  static readonly suspendOption = '#organizationStatusAction-suspend';
  static readonly deactivateOption = '#organizationStatusAction-deactivate';
  static readonly suspendedUntilInput = '#organizationSuspendedUntil';
  static readonly deactivateReasonInput = '#organizationStatusReason';
  static readonly deactivateReasonMaxLength = 500;
  static readonly deactivateButton = 'Deactivate';
  static readonly deactivatedStatus = 'Deactivated';

  // Add / Edit form (same field ids on both)
  static readonly orgNameInput = '#organizationName';
  static readonly legalNameInput = '#legalName';
  static readonly industryTypeSelect = '#industryType';
  static readonly websiteUrlInput = '#websiteUrl';
  static readonly primaryEmailInput = '#primaryEmail';
  static readonly primaryPhoneInput = '#primaryPhone';
  static readonly organizationTypeSelect = '#organizationType';
  static readonly orgNameMaxLength = 200;
  // Redesigned 2026-12-01: 15 industry types, shown by label but posted as enum values
  // (e.g. "Property Management" = Property, "Energy & Fuel" = Propane). The #isActive checkbox
  // was removed, Organization Type was added, and Primary Email became required.
  static readonly industryTypes = [
    'Automotive & Fleet', 'Construction & Contracting', 'Education & Childcare', 'Energy & Fuel',
    'Equipment Rental & Leasing', 'Government & Municipal Services', 'Healthcare & Medical',
    'Home & Field Services', 'Insurance', 'Professional Services', 'Property Management', 'Utilities',
    'Waste Management', 'Wholesale & Distribution', 'Other',
  ];
  static readonly defaultIndustryType = 'Property Management';
  static readonly organizationTypes = ['Merchant', 'ISO (Independent Sales Organization)'];
  static readonly defaultOrganizationType = 'Merchant';
  static readonly fieldError = '.invalid-feedback';
  static readonly invalidUrlError = 'Enter a valid URL starting with http:// or https://.';
  static readonly invalidEmailError = 'Enter a valid primary email address.';

  static readonly createOrganizationButton = 'Create Organization';
  static readonly saveChangesButton = 'Save Changes';
  static readonly cancelButton = 'Cancel';
  static readonly backToOrganizationsButton = 'Back to Organizations';
  static readonly organizationSetupButton = 'Organization Setup';
  static readonly createdToast = 'Organization created successfully.';

  static readonly deleteDialogHeading = 'Confirm Delete';
  static readonly toast = 'app-toasts ngb-toast';

  // API (gateway host differs per env, so match on the path only)
  static readonly organizationsApi = '**/api/v1/tenants/organizations';
  static readonly organizationApiPattern = /\/api\/v1\/tenants\/organizations\/\d+/;
  static readonly brandingsApi = '**/api/v1/tenants/brandings';
}
