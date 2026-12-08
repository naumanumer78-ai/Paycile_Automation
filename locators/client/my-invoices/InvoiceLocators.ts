export class InvoiceLocators {
  static readonly invoicesHeading = 'My Invoices';
  static readonly invoicesUrl = '/yardi/my-invoices';

  // ── Redesigned My Invoices page (confirmed live 2026-10-26, dev) ────────
  // Only reachable from the sidebar after a specific account is selected in the
  // header account switcher (see DashboardPage.selectAccount).
  static readonly myInvoicesUrl = '/accounts/invoices';
  static readonly myInvoicesSubtitle = 'Review unpaid balances and paid invoice history';
  static readonly unpaidTab = /^Unpaid \d+$/;
  static readonly paidTab = /^Paid \d+$/;
  static readonly startDateInput = 'Start Date';
  static readonly endDateInput = 'End Date';
  // Accessible name = placeholder. Must not be a plain placeholder^="Search" CSS match:
  // that also hits the header account switcher's "Search accounts..." box.
  // 2026-11-17: the accessible name became "Search invoices" (placeholder still says unpaid/paid).
  static readonly searchBox = /^Search (unpaid |paid )?invoices/;
  static readonly unpaidSearchPlaceholder = 'Search unpaid invoices...';
  static readonly paidSearchPlaceholder = 'Search paid invoices...';
  static readonly showingText = /Showing\s+\d+\s+to\s+\d+\s+of\s+\d+\s+invoices/;
  static readonly unpaidColumns = ['Invoice #', 'Invoice Date', 'Due Date', 'Subtotal', 'Balance', 'Status'];
  static readonly paidColumns = ['Invoice #', 'Invoice Date', 'Due Date', 'Subtotal', 'Paid', 'Status'];
  static readonly chargesColumns = ['Date', 'Description', 'Qty', 'Unit Price', 'Amount'];
  static readonly invoiceChargesTitle = 'Invoice Charges';
  static readonly invoiceTotalLabel = 'Invoice Total';
  static readonly expandRowButton = 'button.expand-btn';
  static readonly pdfButton = 'PDF';
  static readonly noUnpaidInvoicesText = 'No unpaid invoices right now.';
  static readonly noPaidInvoicesText = 'No paid invoices found.';
  static readonly pageSizeSelect = 'select.page-size-select';
  static readonly loadingText = 'Loading invoices...';
  static readonly paginationNav = 'Invoices pagination';
  static readonly nextPageButton = 'Next page';
  static readonly previousPageButton = 'Previous page';
  static readonly payInvoiceUrl = '/accounts/pay-rent';
  static readonly payInvoiceHeading = 'Pay Invoice';
  static readonly payInvoiceBackButton = 'Back';

  static readonly invoiceTable = '//table | //div[contains(@class,"invoice-list")]';
  static readonly invoiceRow = '//tr[contains(@class,"invoice-row")] | //div[contains(@class,"invoice-item")]';
  static readonly invoiceStatus = '//span[contains(@class,"status")] | //td[contains(@class,"status")]';
  static readonly invoiceAmount = '//td[contains(@class,"amount")] | //span[contains(@class,"amount")]';
  static readonly invoiceDate = '//td[contains(@class,"date")] | //span[contains(@class,"date")]';

  static readonly viewInvoiceButton = 'View';
  static readonly downloadInvoiceButton = 'Download';
  static readonly payNowButton = 'Pay Now';

  static readonly paidStatus = 'Paid';
  static readonly unpaidStatus = 'Unpaid';
  static readonly overdueStatus = 'Overdue';

  static readonly noInvoicesMessage = '//p[contains(text(),"No invoices")] | //div[contains(text(),"No invoices found")]';

  static readonly filterLabel = 'Invoice Type';
  static readonly searchInput = '//input[contains(@placeholder,"Search invoices")]';

  // ── Invoice type filter / view button ───────────────────────────────────
  static readonly currentInvoicesFilter = '//*[contains(text(),"Current Invoices")]';
  // Button contains a visibility icon node + "View" text node
  static readonly viewButton = '//button[contains(.,"View")]';

  // ── Payment flow locators ────────────────────────────────────────────────
  static readonly unpaidInvoiceIndicator = '//*[contains(text(),"Unpaid")]';
  static readonly payNowButtonRole = 'Pay Now';
  // Matches dynamic "Pay $X.XX Now" button on the invoice detail page
  static readonly payNowDetailButton = '//button[contains(.,"Pay") and contains(.,"Now")]';
  static readonly paymentFormHeading = '//h2[contains(.,"Complete Your Payment") or contains(.,"Enter Payment Information") or contains(.,"Pay Invoice")]';
  static readonly confirmPaymentButton = '//button[contains(text(),"Confirm") or contains(text(),"Pay Now") or contains(text(),"Submit Payment")]';
  // ngx-toastr toast: title "Submitted", message "Your rent payment has been submitted."
  static readonly paymentSuccessToastTitle = '//div[contains(@class,"toast-title") and normalize-space(text())="Submitted"]';
  static readonly paymentSuccessToastMessage = '//div[contains(@class,"toast-message") and contains(text(),"Your rent payment has been submitted")]';
  static readonly paymentSuccessMessage = '//div[contains(@class,"toast-title") and normalize-space(text())="Submitted"] | //div[contains(@class,"toast-message") and contains(text(),"Your rent payment has been submitted")]';
  // Fallback: after redirect to Past Invoices, invoice status shows Paid
  static readonly paidStatusBadge = '//span[contains(@class,"status-badge") and contains(@class,"paid")]';
}
