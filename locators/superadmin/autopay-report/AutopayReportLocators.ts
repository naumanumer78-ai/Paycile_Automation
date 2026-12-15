// Locators for /reports/autopay ("Autopay Report" under the sidebar's Reports section).
// Org-scoped and read-only (two GETs, no writes). Table, outcome badges and the detail modal only
// render with data, which dev doesn't have, so they were read from the page's source on 2026-11-06.
export class AutopayReportLocators {
  static readonly pageUrl = '/reports/autopay';
  static readonly sidebarLinkText = 'Autopay Report';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Autopay Report';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'Autopay Report'];
  static readonly root = '.autopay-report-page';

  // ── Date range and outcome ───────────────────────────────────────────────
  static readonly quickRanges = ['Today', 'Yesterday', 'This Week', 'Last Week', 'This Month', 'Last Month'];
  static readonly quickRangeGroup = '[aria-label="Quick Date Selection"]';
  static readonly startDate = '#autopayStartDate';
  static readonly endDate = '#autopayEndDate';
  static readonly dateError = '.date-filter-field__error';
  static readonly startRequiredError = 'Start Date is required';
  static readonly endRequiredError = 'End Date is required';
  // Since 2026-12-15 Outcome is a dropdown (toggle button + menu of buttons), no longer a native <select>.
  static readonly outcomeSelect = '#autopayOutcome';
  static readonly outcomeMenuItem = '.outcome-menu .dropdown-item';
  static readonly outcomeOptions = ['All outcomes', 'Succeeded', 'Failed', 'Skipped', 'Disabled'];

  // ── Summary cards (label -> API summary field) ───────────────────────────
  static readonly cards: [string, string][] = [
    ['Autopay Enabled', 'enabledSchedulesCount'], ['Succeeded', 'succeededCount'], ['Failed', 'failedCount'],
    ['Skipped', 'skippedCount'], ['Disabled', 'disabledCount'], ['Success Amount', 'totalAmountSucceeded'],
  ];
  static readonly cardValueClass: Record<string, string> = {
    'Autopay Enabled': 'text-primary', 'Succeeded': 'text-success', 'Failed': 'text-danger', 'Success Amount': 'text-success',
  };

  // ── Toolbar and table ────────────────────────────────────────────────────
  static readonly searchPlaceholder = 'Search customer, invoice #, failure...';
  static readonly clearSearchTitle = 'Clear search';
  static readonly noDataText = 'No auto-pay matches the selected filters.';
  static readonly columns = ['Date', 'Customer', 'Account', 'Invoice #', 'Amount', 'Outcome', 'Attempt #', 'Failure Code', 'Message'];
  static readonly pageSize = 10;
  static readonly resultsSummary = (from: number, to: number, total: number) => `Showing ${from} to ${to} of ${total} Records`;
  static readonly outcomeBadgeClass: Record<string, string> = {
    Succeeded: 'bg-success', Failed: 'bg-danger', Disabled: 'bg-dark', Skipped: 'bg-light text-dark border',
  };
  static readonly paginationFirst = 'First';
  static readonly paginationPrevious = 'Previous';
  static readonly paginationNext = 'Next';
  static readonly paginationLast = 'Last';

  // ── Detail modal ─────────────────────────────────────────────────────────
  static readonly modal = '.modal.show';
  static readonly detailTitle = 'AutoPay Detail';
  static readonly detailSection = '.detail-section';
  static readonly detailSectionTitle = '.detail-section-title';
  static readonly detailField = '.detail-field';
  static readonly detailLabel = '.detail-label';
  static readonly copyScheduleIdTitle = 'Copy schedule ID';
  static readonly copyPaymentIdTitle = 'Copy payment ID';
  static readonly scheduleIdCopiedToast = 'Schedule ID copied.';
  static readonly paymentIdCopiedToast = 'Payment ID copied.';

  // ── Toasts ───────────────────────────────────────────────────────────────
  static readonly toast = 'app-toasts ngb-toast';
  static readonly reportErrorFallback = 'Failed to load the auto-pay report.';
  static readonly detailErrorFallback = 'Failed to load the auto-pay attempt detail.';

  // ── API ──────────────────────────────────────────────────────────────────
  static readonly reportApi = '/portal/api/v1/payments/autopay-attempts';
}
