// Locators for /dashboard - redesigned (seen 2026-11-12, re-automated 2026-11-18) as an org
// metrics dashboard fed by one call: GET /api/v1/dashboard/metrics?accountId=..&days=..&months=12
// (or &fromUtc=..&toUtc=.. for a custom range). Read-only page.
export class SuperAdminDashboardLocators {
  static readonly pageUrl = '/dashboard';
  static readonly pageTitle = 'Dashboard';
  static readonly metricsApi = '/portal/api/v1/dashboard/metrics';
  static readonly accountTreeApi = '/portal/api/v1/accounts/tree';

  // Header card: org name + "Viewing metrics for" (account) + "Trend lookback" pickers
  static readonly orgHeaderCard = '.org-header-card';
  static readonly orgHeaderName = '.org-header-card h4, .org-header-card h5, .org-header-card h3';
  static readonly viewingMetricsLabel = 'Viewing metrics for';
  static readonly trendLookbackLabel = 'Trend lookback';
  static readonly lookbackOptions = ['Last 7 days', 'Last 30 days', 'Last 90 days', 'Custom range...'];
  static readonly defaultLookback = 'Last 30 days';
  static readonly customRangeOption = 'Custom range...';
  static readonly startDateLabel = 'Start date';
  static readonly endDateLabel = 'End date';
  static readonly applyButton = 'Apply';
  // Sub-accounts are listed under the org root, indented with one "— " per tree level
  static readonly treeIndent = '— ';

  // Metric cards (label, value, optional caption)
  static readonly metricCard = '.metric-card';
  static readonly metricLabels = ['TOTAL CUSTOMERS', 'ACTIVE CONTRACTS', 'REVENUE', 'SETTLEMENT RATE'];

  // Alert cards: overdue invoices / payment trends / failed rate
  static readonly alertCard = '.alert-card';
  static readonly overdueInvoices = (n: number) => `${n} Overdue Invoices`;
  static readonly totalOutstanding = (amount: string) => `Total outstanding: ${amount}`;
  static readonly paymentTrendsTitle = 'Payment Trends';
  static readonly failedRateTitle = 'Failed Rate';
  static readonly failedRateCaption = 'Declined/returned gateway payments';
  static readonly notAvailable = 'N/A';

  // Chart / list cards (titles; "(last N days)" is appended where the lookback applies)
  static readonly cardTitle = '.card-header .card-title';
  static readonly chartTitles = ['Revenue Trend', 'Revenue by Service', 'Contract Status', 'Payment Status', 'Payment Method Mix'];
  static readonly agingTitle = 'Overdue Invoice Aging';
  static readonly recentPaymentsTitle = 'Recent Payments';
  static readonly recentPaymentsColumns = ['Date', 'Customer', 'Amount', 'Status'];
  static readonly topAccountsTitle = 'Top Accounts by Revenue';
  static readonly topAccountsEmpty = 'No revenue recorded yet.';

  // ── Org context switch (top-right header) - used by every superadmin spec ──────────────
  static readonly orgSwitcherTrigger = 'a[title="Switch Organization"]';
  // Not scoped to the trigger on purpose: in single-tenant mode the org name renders inside a
  // plain, non-interactive `<span title="Organization">`, but `.tenant-name` is present either way.
  static readonly orgSwitcherTenantName = '.tenant-name';
  static readonly orgSwitcherDropdownItem = '.tenant-list .message-item';
  // Legacy fallback (pre-redesign dashboard cards) kept for switchToOrganization().
  static readonly tenantCard = '.tenant-card';
  static readonly tenantCardViewButton = 'View';

  // Sidebar
  static readonly organizationSetupLink = 'Organization Setup';
}
