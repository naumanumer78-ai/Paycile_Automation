// Locators for /audit-logs (sidebar: SYSTEM › Audit Logs). Confirmed live 2026-11-12.
// Read-only page: a server-paged list of audit entries for the organization picked in the
// header (x-organization-id), a Filters modal and a details modal.
export class AuditLogsLocators {
  static readonly pageUrl = '/audit-logs';
  static readonly sidebarLinkText = 'Audit Logs';
  static readonly heading = 'Audit Logs';
  static readonly breadcrumb = ['Home', 'Audit Logs'];
  static readonly cardTitle = 'Audit History';
  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly breadcrumbNav = 'app-breadcrumb nav[aria-label="breadcrumb"]';
  static readonly root = 'app-audit-logs';
  static readonly table = 'app-audit-logs table.audit-logs-table';
  static readonly pageSizeSelect = 'app-audit-logs select[aria-label="Page size"]';
  static readonly pager = 'app-audit-logs ngb-pagination';
  static readonly resultSummary = 'app-audit-logs .card-body small.text-muted';
  static readonly modal = '.modal.show';
  static readonly toast = 'app-toasts ngb-toast';

  static readonly columns = ['Action', 'Module', 'Entity Type', 'Entity ID', 'User', 'Summary', 'Status', 'HTTP Method',
    'Request Path', 'Severity', 'IP Address', 'User Agent', 'Created At', 'Details'];
  static readonly pageSizes = ['10', '20', '50', '100'];
  static readonly defaultPageSize = '20';
  static readonly viewButtonTitle = 'View details';
  static readonly emptyText = 'No audit logs found for this period.';
  static readonly loadErrorToast = 'An error occurred while fetching audit logs.';

  static readonly filters = {
    title: 'Audit Log Filters',
    startDate: '#auditStartDate',
    endDate: '#auditEndDate',
    user: '#auditOrganizationUser',
    entityType: '#auditEntityType',
    entityId: '#auditEntityId',
    action: '#auditAction',
    module: '#auditModule',
    outcome: '#auditSuccessFilter',
    severity: '#auditSeverity',
    search: '#auditSearchText',
    includeRequestLogs: '#auditIncludeRequestLogs',
    labels: ['Start Date', 'End Date', 'Organization User', 'Entity Type', 'Entity ID', 'Action', 'Module',
      'Success / Failure', 'Severity', 'Search Text'],
    actionOptions: ['All actions', 'Create', 'Update', 'Delete', 'Restore', 'Login', 'Logout', 'Export', 'Import', 'Assign',
      'Unassign', 'Activate', 'Deactivate', 'View', 'Request', 'Other'],
    moduleOptions: ['All modules', 'Tenant', 'Customer', 'Accounts', 'Users', 'Gateways', 'System', 'Contract', 'Account Service'],
    outcomeOptions: ['All outcomes', 'Success', 'Failure'],
    severityOptions: ['All severities', 'Info', 'Warning', 'Critical'],
    allUsers: 'All users',
    allEntityTypes: 'All entity types',
    searchPlaceholder: 'Search summary, entity, path...',
    searchHint: 'Search across summary, entity type, and request path.',
    entityIdMaxLength: '100',
    buttons: ['Clear All', 'Cancel', 'Apply Filters'],
  };

  static readonly details = {
    columns: ['Property', 'Old Value', 'New Value'],
    changedRow: 'tr.row-changed',
  };

  static readonly api = {
    list: '/portal/api/v1/audit-logs',
    detail: (id: number) => `/portal/api/v1/audit-logs/${id}`,
  };
}
