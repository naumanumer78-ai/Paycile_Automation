// Locators for /account-setup/support-requests ("Support Requests" card on the Account Setup
// hub). Confirmed live 2026-10-29.
export class SupportRequestsLocators {
  static readonly helperText = 'Review and reply to customer support requests for this organization.';
  static readonly statusOptions = ['All', 'Open', 'In Progress', 'Resolved', 'Closed', 'Declined'];
  static readonly allAccountsOption = 'All accounts';
  static readonly refreshButton = 'Refresh';
  static readonly searchPlaceholder = 'Type name or email (min 2 characters)...';
  static readonly tableColumns = ['Customer', 'Account', 'Description', 'Status', 'Created', 'Last Activity', 'Actions'];
  static readonly noRequestsText = 'No support requests found.';
  static readonly supportRequestsApi = '/portal/api/v1/support/organization/support-requests';
  static readonly writeGlob = '**/api/v1/support/organization/support-requests/**';
  static readonly customersApi = '/portal/api/v1/customers';
  static readonly rowMenuItems = ['Manage', 'Chat', 'History', 'Assign to System Admin'];
  // Row "⋯" button. Title "More actions", or "New ticket — more actions" with a new-ticket dot.
  static readonly rowActionsButton = 'button.actions-menu-btn';
  static readonly newTicketDot = '.actions-new-dot';
  // A new ticket's menu shows "Manage New" (badge on Manage).
  static readonly newBadge = 'New';
  static readonly manageModalTitle = 'Support Request';
  static readonly manageStatusOptions = ['Open', 'In Progress', 'Resolved', 'Closed', 'Declined'];
  static readonly chatModalTitle = 'Support Chat';
  static readonly chatPlaceholder = 'Type a message...';
  static readonly chatSendButton = 'Send';
  static readonly historyModalTitle = 'Support Request History';
  static readonly historyColumns = ['Event', 'By', 'When'];
  static readonly updatedToast = 'Support request updated.';
  static readonly assignedToSystemAdminToast = 'Support request assigned to System Administration.';
  static readonly searchClearButton = 'Clear';
}
