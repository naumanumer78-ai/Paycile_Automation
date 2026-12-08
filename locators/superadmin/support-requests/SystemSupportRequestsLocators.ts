// Locators for /system-support-requests (sidebar: SYS ADMINISTRATION › Support Requests).
// The System Admin queue: the same support-request component as Account Setup › Support
// Requests, but every call carries ?assignedToSystemAdmin=true and the row menu offers
// "Return to Organization Admin" instead of "Assign to System Admin". Confirmed live 2026-11-12.
export class SystemSupportRequestsLocators {
  static readonly pageUrl = '/system-support-requests';
  static readonly sidebarLinkText = 'Support Requests';
  static readonly heading = 'Support Requests';
  static readonly breadcrumb = ['Home', 'Support Requests'];
  // The card has its own h4.page-title, so the breadcrumb title must be scoped.
  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly breadcrumbNav = 'app-breadcrumb nav[aria-label="breadcrumb"]';
  static readonly helperText = 'Review and reply to support requests assigned to System Administration.';
  static readonly searchHint = 'Optional — search a customer to filter the list. On load, status follows the newest activity in this queue.';
  static readonly sidebarNotifyDot = '.menu-notify-dot';
  static readonly unreadDot = '.unread-dot';
  static readonly pagination = '.support-requests-page ngb-pagination';
  static readonly suggestionPanel = '.customer-search-panel';
  static readonly selectedCustomerClear = 'Clear customer filter';
  static readonly searchClearTitle = 'Clear';
  static readonly refreshTitle = 'Refresh';

  static readonly rowMenuItems = ['Manage', 'Chat', 'History', 'Return to Organization Admin'];
  static readonly chatClosedNotice = 'Chat is only available when the request is Open or In Progress.';
  static readonly chatMaxLength = '300';

  static readonly api = {
    list: '/portal/api/v1/support/organization/support-requests',
    summary: '/portal/api/v1/support/organization/support-requests/notification-summary',
    customers: '/portal/api/v1/customers',
    writeGlob: '**/api/v1/support/organization/support-requests/**',
  };

  static readonly toasts = {
    updated: 'Support request updated.',
    returned: 'Support request returned to Organization Admin.',
    loadFailed: 'Failed to load support requests.',
    updateFailed: 'Failed to update support request.',
    returnFailed: 'Failed to return support request.',
    sendFailed: 'Failed to send message.',
  };
}
