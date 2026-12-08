// Locators for /reports/platform-fee-report ("Platform Fee Report" under the sidebar's Reports
// section). Org-scoped. Built on the same report shell as Transaction Register (quick ranges,
// auto refresh, Filter, Search, Show/Hide Columns, Export to CSV, sortable paged table).
// Confirmed live 2026-11-04.
export class PlatformFeeReportLocators {
  static readonly pageUrl = '/reports/platform-fee-report';
  static readonly sidebarLinkText = 'Platform Fee Report';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Platform Fee Report';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'Platform Fee Report'];

  // ── Date range ───────────────────────────────────────────────────────────
  static readonly quickRanges = ['Today', 'Yesterday', 'This Week', 'Last Week', 'This Month', 'Last Month'];
  static readonly quickRangeGroup = '[aria-label="Quick Date Selection"]';
  static readonly startDate = '#startDate';
  static readonly endDate = '#endDate';
  static readonly dateError = '.date-filter-field__error';
  static readonly startRequiredError = 'Start date required';
  // GO and Auto Refresh were removed by 2026-12-04: changing a date reloads the report by itself.
  static readonly goButton = 'GO';
  static readonly autoRefreshSelect = 'Choose auto refresh interval';

  // ── Summary cards ────────────────────────────────────────────────────────
  static readonly totalCardTitle = 'Total Platform Fees';
  static readonly totalCardNote = 'Total platform fees collected for all transactions in the selected date range.';
  static readonly averageCardTitle = 'Average Platform Fees';
  static readonly averageCardNote = 'Average platform fee amount per transaction in the selected date range.';
  // Card label -> API appliedPaymentMethodType.
  static readonly methodLabels: Record<string, string> = { 'Credit Card': 'CreditCard', 'Debit Card': 'DebitCard', 'ACH': 'ACH', 'Other': 'Other' };
  static readonly statusLabels = ['Pending', 'Approved', 'Declined'];

  // ── Table ────────────────────────────────────────────────────────────────
  static readonly noDataText = 'No data found for the selected filters';
  static readonly columns = ['Customer Email', 'Transaction ID', 'Fee Label', 'Payment Method', 'Fee Type', 'Fee Amount', 'Transaction Status', 'Date'];
  static readonly pageSize = 10;
  static readonly resultsSummary = /Showing \d+ to \d+ of \d+ results/;
  static readonly sortAsc = 'fa-sort-up';
  static readonly sortDesc = 'fa-sort-down';
  static readonly paginationFirst = 'First';
  static readonly paginationPrevious = 'Previous';
  static readonly paginationNext = 'Next';
  static readonly paginationLast = 'Last';

  static readonly searchInput = 'Search for text';
  static readonly filterButton = 'Filter';
  static readonly filterFieldPlaceholder = 'Field...';
  static readonly filterValuePlaceholder = 'Value...';
  static readonly filterFields = ['Fee Label', 'Fee Type', 'Payment Method'];
  static readonly filterAddButton = 'Add';
  static readonly filterCancelButton = 'Cancel';
  static readonly clearAllFilters = 'Clear all';
  // Applied filter chip: "<Field>: <Value>" with a remove icon.
  static readonly filterChip = 'span.badge.bg-primary.d-inline-flex';

  static readonly showHideColumnsButton = 'Show/Hide Columns';
  static readonly columnCheckbox = 'input[name="columnSelection"]';
  static readonly columnResetLink = 'Reset';

  static readonly exportButton = 'Export to CSV';
  static readonly exportFileName = (isoDate: string) => `partner-fee-report-${isoDate}.csv`;

  // ── API ──────────────────────────────────────────────────────────────────
  static readonly reportApi = '/portal/api/v1/payments/partner-fees/report';
  static readonly reportApiGlob = '**/api/v1/payments/partner-fees/report**';
  static readonly gatewayTransactionsApi = '/portal/api/v1/payments/gateway-transactions';
}
