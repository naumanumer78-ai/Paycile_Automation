export class PaymentDeductionLocators {
  // ── Auto Payment page (confirmed live 2026-10-28, dev) ──────────────────
  // Account-scoped: sidebar link "Auto Payment" only with a specific account
  // selected, though the URL still opens the form in All Accounts mode (Save
  // then asks for an account). The old /payment-deduction URL redirects to the dashboard.
  static readonly sidebarLink = 'Auto Payment';
  static readonly paymentDeductionUrl = '/accounts/payment-deduction';
  static readonly pageRoot = 'app-payment-deduction';
  static readonly heading = 'Auto Payment';
  static readonly subtitle = 'Manage automatic invoice payments for your account';
  static readonly featureTitle = 'Automated Payments';
  static readonly featureText = 'Payments will be automatically deducted as soon as the invoice is generated.';
  static readonly howItWorksTitle = 'How it works';
  static readonly howItWorksText = 'Once your organization uploads an invoice, our system will process the payment immediately using your default payment method. This ensures no late fees and complete peace of mind.';

  // ── Form ────────────────────────────────────────────────────────────────
  // The switch is a bare checkbox (id="autoSwitch"); its label reads
  // "Enabled"/"Disabled". The date fields are disabled while it is off.
  static readonly autoPaymentToggle = '#autoSwitch';
  static readonly toggleLabel = '.toggle-label';
  static readonly enabledLabel = 'Enabled';
  static readonly disabledLabel = 'Disabled';
  static readonly startDateLabel = 'Start Date';
  static readonly endDateLabel = 'End Date';
  static readonly openCalendar = 'Open calendar';
  static readonly saveButton = 'Save Changes';

  // mat-datepicker popup
  static readonly calendar = 'mat-calendar';
  static readonly calendarCell = '.mat-calendar-body-cell';
  static readonly calendarDisabledCell = '.mat-calendar-body-disabled';
  static readonly calendarToday = '.mat-calendar-body-today';

  // ── Toasts (validation is shown as toasts, not field errors) ────────────
  static readonly toast = 'app-toasts ngb-toast';
  static readonly validationTitle = 'Validation Error';
  static readonly startDateRequired = 'Please select a start date';
  static readonly endBeforeStart = 'End date cannot be earlier than start date';
  static readonly selectAccountFirst = 'Select an account before saving changes';
  static readonly successTitle = 'Success';
  static readonly savedText = 'Changes saved successfully';
  static readonly errorTitle = 'Error';

  // ── API ─────────────────────────────────────────────────────────────────
  // GET  …/payment-schedules/by-customer?accountId&customerId (404 = no schedule)
  // POST …/payment-schedules { accountId, customerId, startDate, endDate, isEnable }
  static readonly scheduleApi = '**/api/v1/customers/payment-schedules**';
  static readonly scheduleGetPath = '/api/v1/customers/payment-schedules/by-customer';

  // ── Dashboard autopay card ──────────────────────────────────────────────
  static readonly dashboardDisableAutopay = 'Disable Autopay';
}
