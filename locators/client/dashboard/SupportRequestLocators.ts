// Customer portal support requests (dashboard "Support Request" card). Confirmed live 2026-11-23.
// - "Support Request" button: disabled in All Accounts mode; opens the create dialog for the
//   selected account.
// - "View" button: opens "My Support Requests" (Description / Status / Account / Submitted / Actions).
// Both are Angular Material dialogs (mat-dialog-container).
export class SupportRequestLocators {
  static readonly dialog = 'mat-dialog-container';
  static readonly createTitle = 'Support Request';
  static readonly descriptionInput = 'textarea[formcontrolname="description"]';
  static readonly descriptionPlaceholder = 'Describe your issue or request...';
  static readonly descriptionMaxLength = '300';
  static readonly submitButton = 'Submit Request';
  static readonly cancelButton = 'Cancel';
  static readonly viewButton = 'View';
  static readonly listTitle = 'My Support Requests';
  static readonly listColumns = ['DESCRIPTION', 'STATUS', 'ACCOUNT', 'SUBMITTED', 'ACTIONS'];
  static readonly closeButton = 'Close';
  static readonly noOpenRequestsText = 'You currently have no open support requests.';
  static readonly api = '/api/v1/support/support-requests';
}
