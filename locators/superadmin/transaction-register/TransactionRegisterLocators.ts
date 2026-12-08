// Locators for /reports/transaction-register ("Transaction Register" under the sidebar's Reports
// section). Org-scoped. Redesigned page (gateway transactions), confirmed live 2026-11-04 and
// against the page's own source; the table, detail modal and actions only render with data.
export class TransactionRegisterLocators {
  static readonly pageUrl = '/reports/transaction-register';
  static readonly sidebarLinkText = 'Transaction Register';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Transaction Register';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'Transaction Register'];

  // ── Date range ───────────────────────────────────────────────────────────
  // No GO button: changing either date reloads at once.
  static readonly quickRanges = ['Today', 'Yesterday', 'This Week', 'Last Week', 'This Month', 'Last Month'];
  static readonly quickRangeGroup = '[aria-label="Quick Date Selection"]';
  static readonly startDate = '#startDate';
  static readonly endDate = '#endDate';

  // ── Summary cards ────────────────────────────────────────────────────────
  static readonly cards = ['Transactions', 'Payments', 'Refunds', 'Net Volume', 'Processing Fees'];

  // ── States ───────────────────────────────────────────────────────────────
  static readonly noTransactionsText = 'No transactions found for the selected date range.';
  static readonly noSearchMatchText = 'No transactions match your search.';
  static readonly loadErrorFallback = 'Failed to load the transaction register from the gateway.';
  static readonly toast = 'app-toasts ngb-toast';

  // ── Toolbar ──────────────────────────────────────────────────────────────
  static readonly searchPlaceholder = 'Search transactions...';
  static readonly clearSearchTitle = 'Clear search';
  static readonly filterButton = 'Filter';
  static readonly filterFieldPlaceholder = 'Field...';
  static readonly filterValuePlaceholder = 'Value...';
  static readonly filterFields = ['Status', 'Type', 'Settlement Status'];
  static readonly filterAddButton = 'Add';
  static readonly filterCancelButton = 'Cancel';
  static readonly filterChip = 'span.badge.bg-primary.d-inline-flex';
  static readonly clearAllFilters = 'Clear all';

  // ── Table ────────────────────────────────────────────────────────────────
  static readonly columns = ['Date', 'Transaction ID', 'Type', 'Amount', 'Fee', 'Status', 'Settlement Status', 'Actions'];
  static readonly sortableColumns = ['Date', 'Amount', 'Settlement Status'];
  static readonly pageSize = 10;
  // Matched against the header's markup (Font Awesome svg data-icon / class).
  static readonly sortAsc = 'sort-up';
  static readonly sortDesc = 'sort-down';
  static readonly paginationFirst = 'First';
  static readonly paginationPrevious = 'Previous';
  static readonly paginationNext = 'Next';
  static readonly paginationLast = 'Last';
  // Settlement badge -> class.
  static readonly settlementBadge: Record<string, RegExp> = { 'Settled': /bg-success/, 'Pending': /bg-warning/, 'Not Applicable': /bg-light/ };
  static readonly rowActionsButton = 'More actions';
  static readonly refundAction = 'Refund transaction';
  static readonly cancelAction = 'Cancel transaction';

  // ── Detail modal ─────────────────────────────────────────────────────────
  static readonly detailTitle = 'Transaction Detail';
  static readonly detailSections = ['General', 'Amounts', 'Payment Instrument', 'Billing Address', 'Additional Data'];
  static readonly copyIdTitle = 'Copy transaction ID';
  static readonly copiedToast = 'Transaction ID copied.';
  static readonly closeButton = 'Close';

  // ── Cancel / Refund confirmations ────────────────────────────────────────
  static readonly cancelConfirmTitle = 'Cancel Transaction';
  static readonly cancelConfirmMessage = (id: string) => `Cancel transaction "${id}"? This cannot be undone.`;
  static readonly cancelConfirmButton = 'Cancel Transaction';
  static readonly cancelledToast = 'Transaction cancelled.';
  static readonly refundConfirmTitle = 'Refund Transaction';
  static readonly refundConfirmMessage = (id: string, amount: string) => `Refund this transaction "${id}" in full (${amount})?`;
  static readonly refundConfirmButton = 'Refund';
  static readonly refundedToast = 'Transaction refunded.';
  static readonly modal = '.modal.show';

  // ── API ──────────────────────────────────────────────────────────────────
  static readonly transactionsApi = '/portal/api/v1/payments/gateway-transactions';
  static readonly transactionsApiGlob = '**/api/v1/payments/gateway-transactions?**';
  static readonly cancelApi = (id: string) => `/portal/api/v1/payments/gateway-transactions/${id}/cancel`;
  static readonly refundApi = (id: string) => `/portal/api/v1/payments/gateway-transactions/${id}/refund`;
  static readonly writeGlob = '**/api/v1/**';
}
