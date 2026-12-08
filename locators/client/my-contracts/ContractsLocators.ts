export class ContractsLocators {
  // ── My Contracts page (confirmed live 2026-10-27, dev) ──────────────────
  // The sidebar link only appears once a specific account is selected, but the URL
  // also works in "All Accounts" mode and then lists every linked account's contracts.
  static readonly contractsHeading = 'My Contracts';
  static readonly contractsUrl = '/accounts/contracts';
  static readonly contractsSubtitle = 'View contracts linked to your accounts';
  static readonly allTab = /^All \d+$/;
  static readonly activeTab = /^Active \d+$/;
  static readonly suspendedTab = /^Suspended \d+$/;
  static readonly terminatedTab = /^Terminated \d+$/;
  static readonly statuses = ['Active', 'Suspended', 'Terminated'] as const;
  static readonly startDateInput = 'Start Date';
  static readonly endDateInput = 'End Date';
  static readonly filtersButton = 'Filters';   // toggles the search/date row (2026-12-01)
  static readonly searchBox = 'input[placeholder="Search contracts..."]';
  static readonly searchPlaceholder = 'Search contracts...';
  // Paged list: "Showing 1 to 3 of 3 contracts"; contractId deep link: "Showing all 4 contracts"
  static readonly showingText = /Showing\s+(\d+\s+to\s+\d+\s+of|all)\s+\d+\s+contracts/;
  static readonly columns = ['Contract', 'Account', 'Code', 'Relationship', 'Billing', 'Lines', 'Total', 'Status', 'Effective'];
  static readonly contractRow = 'tr.contract-row';
  static readonly expandRowButton = 'button.expand-btn';
  // Expanded detail is the next sibling <tr class="lines-row">
  static readonly linesRow = 'xpath=following-sibling::tr[1][contains(@class,"lines-row")]';
  static readonly linesTitle = 'Contract Lines';
  static readonly linesColumns = ['Service', 'Description', 'UOM', 'Qty', 'Unit Price', 'Total', 'Status'];
  static readonly documentsTitle = 'Documents';
  static readonly noDocumentsText = 'No documents on this contract.';
  // Also shown when a search/date filter matches nothing
  static readonly emptyStateText = 'No contracts linked to your account yet.';
  static readonly noEndDateText = 'No end Date';
  static readonly pageSizeSelect = 'select.page-size-select';
  static readonly paginationNav = 'Contracts pagination';
  static readonly nextPageButton = 'Next page';
  static readonly previousPageButton = 'Previous page';
  static readonly lastPageButton = 'Last page';
  static readonly dashboardViewButton = 'View';
}
