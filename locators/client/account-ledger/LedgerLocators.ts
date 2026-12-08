export class LedgerLocators {
  // ── Account Ledger page (confirmed live 2026-10-27, dev) ────────────────
  // Sidebar link only with a specific account selected; the URL also works in
  // "All Accounts" mode and then lists every linked account's transactions.
  static readonly ledgerHeading = 'Account Ledger';
  static readonly ledgerUrl = '/accounts/ledger';
  static readonly ledgerSubtitle = 'All invoice transactions for the selected account';
  static readonly columns = ['Date', 'Description', 'Paid By', 'Paid Date', 'Charge', 'Payment', 'Balance'];
  static readonly ledgerRow = 'table.ledger-table > tbody > tr';
  static readonly filtersButton = 'Filters';   // toggles the search/date/Paid By row (2026-12-01)
  static readonly searchBox = 'input[placeholder="Description or Paid By..."]';
  // Date inputs are readonly here - dates can only be picked from the calendar.
  static readonly startDateInput = 'Start Date';
  static readonly endDateInput = 'End Date';
  static readonly openCalendarButton = 'Open calendar';
  static readonly clearStartDateButton = 'Clear start date';
  static readonly clearEndDateButton = 'Clear end date';
  static readonly paidByFilter = 'Paid By';
  static readonly paidByAll = 'All';
  static readonly startingBalanceLabel = 'Starting Balance';
  static readonly closingBalanceLabel = 'Closing Balance';
  // Payment not applied to an invoice: Payment column only, lowers the balance (seen 2026-11-17)
  static readonly unallocatedCreditDescription = 'Unallocated payment credit';
  static readonly showingText = /Showing\s+\d+\s+to\s+\d+\s+of\s+\d+\s+transactions/;
  static readonly emptyStateText = 'No ledger transactions found.';
  static readonly emptyStateHint = 'Try adjusting the date range, search, or Paid By filter.';
  static readonly noValue = '—';
  static readonly pageSizeSelect = 'select.page-size-select';
  static readonly paginationNav = 'Ledger pagination';
  static readonly nextPageButton = 'Next page';
  static readonly previousPageButton = 'Previous page';
  static readonly lastPageButton = 'Last page';
}
