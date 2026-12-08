// Locators for /customers ("Customers" under the sidebar's ACCT MANAGEMENT section). Org-scoped.
// Left card: account picker. Right card: the account's customers, then a customer workspace
// with 7 tabs. Confirmed live 2026-11-02.
export class CustomersLocators {
  static readonly pageUrl = '/customers';
  static readonly sidebarLinkText = 'Customers';
  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Customers';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';

  // ── Account picker (left card) ───────────────────────────────────────────
  static readonly pickerCard = 'app-customers .col-lg-4';
  static readonly pickerHint = 'Pick an account to see its customers.';
  static readonly pickerSearchPlaceholder = 'Search by name or code...';
  static readonly pickerNoMatch = 'No containers with income accounts found.';
  static readonly noAccountSelected = 'Select an account to see its customers.';

  // ── Workspace (right card): customer list ────────────────────────────────
  static readonly workspace = 'app-customers .col-lg-8';
  static readonly inviteButton = 'Invite customer';
  static readonly changeAccountButton = 'Change account';
  static readonly customerSearchPlaceholder = 'Search customers...';
  static readonly customersSummary = (n: number) => `Showing 1 to ${n} of ${n} customers`;
  static readonly noCustomerMatch = 'No customers match your search.';
  static readonly inactiveBadge = 'Inactive';
  static readonly pendingHeading = 'Invited awaiting acceptance';
  static readonly pendingBadge = 'Pending';
  static readonly pendingHint = 'They become a customer here once they accept the invitation and set a password.';
  static readonly declineButton = 'Decline';
  static readonly declineTitle = 'Decline invitation';
  static readonly declineText = (email: string) => `Withdraw the invitation sent to ${email}? The link in their email stops working.`;
  static readonly declinedToast = (email: string) => `Invitation to ${email} declined.`;

  // ── Invite modal ─────────────────────────────────────────────────────────
  static readonly inviteTitle = 'Invite customer';
  static readonly inviteEmail = '#invite-email';
  static readonly inviteEmailPlaceholder = 'resident@example.com';
  static readonly inviteHint = 'The invitee gets a one-time link that expires in 7 days. They will choose their display name and set their password.';
  static readonly sendInvitationButton = 'Send invitation';
  static readonly emailRequiredError = 'An email address is required.';
  static readonly emailInvalidError = 'Enter a valid email address.';
  static readonly invitedToast = (email: string) => `Invitation sent to ${email}.`;

  // ── Customer header ──────────────────────────────────────────────────────
  static readonly tabs = ['Contracts', 'Charges', 'Invoices', 'Payments', 'Receipts', 'Payment Methods', 'Customer Information'];
  static readonly reactivateSignInButton = 'Reactivate sign-in';
  static readonly reactivateSignInTitle = 'Let this customer sign in again after their account was deactivated for inactivity';
  static readonly deactivateButton = 'Deactivate';
  static readonly deactivateTitle = 'Remove this customer\'s access to the customer portal for this organization until activated again';
  static readonly activateButton = 'Activate';
  static readonly activateTitle = 'Let this customer use the customer portal again';
  static readonly changeCustomerButton = 'Change customer';
  static readonly deactivateModalTitle = 'Deactivate customer';
  static readonly deactivateModalText = (name: string) => `${name} will lose access to the customer portal for this organization until you activate them again. Their records are kept.`;
  static readonly deactivatedToast = (name: string) => `${name} is deactivated.`;
  static readonly activatedToast = (name: string) => `${name} is active again.`;

  // ── Shared ───────────────────────────────────────────────────────────────
  static readonly modal = '.modal.show';
  static readonly activePane = '.tab-pane.active';
  static readonly openMenuItem = '.dropdown-menu.show .dropdown-item';
  static readonly toast = 'app-toasts ngb-toast';
  static readonly emptyValue = '—';

  // ── Contracts tab ────────────────────────────────────────────────────────
  static readonly contractsIntro = 'Contracts linked to this customer.';
  static readonly contractTemplatesButton = 'Contract Templates';
  static readonly newContractButton = 'New Contract';
  static readonly contractSearchPlaceholder = 'Search contracts...';
  static readonly contractColumns = ['', 'Contract', 'Account', 'Code', 'Relationship', 'Billing', 'Lines', 'Total', 'Status', 'Actions'];
  static readonly contractMenu = ['Edit contract', 'View Document', 'Unlink contract'];
  static readonly noContracts = 'No contracts linked to this customer yet.';
  static readonly contractLineColumns = ['Service', 'Description', 'UOM', 'Qty', 'Unit Price', 'Total', 'Status', 'Next Accrual', 'Actions'];
  static readonly accrueNowButton = 'Accrue Now';
  static readonly backToContracts = 'Back to contracts';
  static readonly relationships = ['Primary'];
  static readonly contractStatuses = ['Draft', 'Active', 'Suspended', 'Terminated', 'Expired'];
  static readonly billingFrequencies = ['Monthly', 'Quarterly', 'Semi-Annual', 'Annual'];
  static readonly wizardSteps = ['Contract Details', 'Contract Lines', 'Document Upload', 'Link Customer'];
  static readonly accountLockedHint = 'A contract cannot be moved to a different account.';
  static readonly nameRequired = 'Name is required';
  static readonly effectiveFromRequired = 'Effective from date is required';
  static readonly addLineFirst = 'Add at least one contract line to continue.';
  static readonly noLinesYet = 'No lines added yet.';
  static readonly templatesHint = (name: string) => `Pick an organization-defined contract. You can change its values and lines before linking it to ${name}.`;
  static readonly docsHint = 'PDF, DOCX, XLSX, JPG, or PNG — max 25 MB each.';
  static readonly noContractDocs = 'No documents on this contract yet.';

  // ── Charges tab ──────────────────────────────────────────────────────────
  static readonly chargeColumns = ['ID', 'Date', 'Service', 'Description', 'Qty', 'Unit Price', 'Amount', 'Status', 'Payment', 'Actions'];
  static readonly unpaidChargeMenu = ['Go to invoice', 'Reverse charge', 'Record adjustment'];
  static readonly paidChargeMenu = ['Go to invoice', 'Refund & reverse charge', 'Record adjustment'];
  static readonly newChargeButton = 'New Charge';
  static readonly newCreditButton = 'New Credit';
  static readonly createChargeButton = 'Create Charge';
  static readonly createCreditButton = 'Create Credit';
  static readonly servicePlaceholder = 'Select a service...';
  static readonly serviceRequired = 'An account service is required.';
  static readonly chargeCreatedToast = 'Charge created.';
  static readonly creditAmountError = 'Amount must be greater than zero.';
  static readonly creditReasonError = 'A description is required so the adjustment is self-explanatory on the invoice.';
  static readonly creditCreatedToast = 'Adjustment charge created.';
  static readonly reversalToast = 'Reversal charge created.';
  static readonly adjustmentTitle = (id: number) => `Record Adjustment — Charge #${id}`;
  static readonly adjustmentTypes = ['Credit', 'Correction'];
  static readonly adjustmentReduceHint = 'Enter a positive amount — it will reduce what\'s owed by this charge.';
  static readonly adjustmentIncreaseHint = 'Enter a positive amount — it will increase what\'s owed by this charge.';
  static readonly adjustmentAmountError = 'Amount is required and must be greater than zero.';
  static readonly adjustmentReasonError = 'A reason is required so the adjustment is self-explanatory in the ledger.';
  static readonly adjustmentToast = 'Adjustment recorded.';
  static readonly refundReverseTitle = 'Refund & Reverse Charge';
  static readonly refundReverseText = (amount: string) => `Refund the ${amount} paid against this charge and reverse it? This cannot be undone.`;

  // ── Invoices tab ─────────────────────────────────────────────────────────
  static readonly invoiceColumns = ['', 'Invoice #', 'Invoice Date', 'Due Date', 'Subtotal', 'Paid', 'Status', 'Payment', 'Actions'];
  static readonly generateInvoiceButton = 'Generate Invoice';
  static readonly draftsButton = 'Drafts';
  static readonly noDrafts = 'No draft invoices for this customer.';
  // Generate Invoice posts straight away (no confirm) and opens the Drafts view. A draft has no
  // invoice number until it is finalized; its row reads "Draft #<invoiceId>". (2026-11-23)
  static readonly draftGeneratedToast = 'Draft invoice generated.';
  static readonly draftLabel = (invoiceId: number) => `Draft #${invoiceId}`;
  static readonly draftMenu = ['Finalize', 'Download PDF', 'Void invoice', 'Delete draft'];
  static readonly finalizeAction = 'Finalize';
  static readonly finalizedToast = 'Invoice finalized.';
  static readonly voidAction = 'Void invoice';
  static readonly voidedToast = 'Invoice voided.';
  static readonly invoiceEmailedToast = 'Invoice emailed to customer.';
  static readonly voidTitle = 'Void Invoice';
  static readonly voidText = (n: string) => `Void ${n}? This cannot be undone.`;
  static readonly payInvoiceTitle = 'Pay Invoice';
  static readonly paySteps = ['Payment Details', 'Payment Method', 'Review & Pay'];
  static readonly payAmountError = 'Enter an amount greater than zero.';
  static readonly continueToPaymentMethod = 'Continue to Payment Method';
  static readonly paymentOptions = ['Manual (test)', 'Card / ACH via Gateway'];
  static readonly paymentsForInvoice = (n: string) => `Showing payments applied to invoice ${n}`;
  static readonly clearFilter = 'Clear filter';

  // ── Payments tab ─────────────────────────────────────────────────────────
  static readonly paymentColumns = ['', 'Date', 'Reference', 'Source', 'Amount', 'Allocated', 'Unallocated', 'Status', 'Actions'];
  static readonly allocationColumns = ['Date', 'Type', 'Charge', 'Invoice #', 'Amount', 'Actions'];
  static readonly receiptEmailedToast = 'Receipt emailed to customer.';
  static readonly refundTitle = 'Refund Payment';
  static readonly refundEntireText = (ref: string) => `Refund the entire payment "${ref}"? This refunds every applied allocation and any unapplied credit.`;

  // ── Receipts tab ─────────────────────────────────────────────────────────
  static readonly receiptColumns = ['', 'Receipt #', 'Payment Date', 'Reference', 'Source', 'Amount', 'Status', 'Actions'];
  static readonly receiptMenu = ['Download PDF', 'Email receipt', 'Correct receipt…'];
  static readonly noReceipts = 'No receipts issued for this customer yet.';
  static readonly correctReceiptTitle = 'Correct Receipt';
  static readonly correctReasonError = 'A reason is required (up to 500 characters).';
  static readonly correctedToast = 'Corrected receipt issued.';

  // ── Payment Methods tab ──────────────────────────────────────────────────
  static readonly paymentMethodColumns = ['Payment Type', 'Number', 'Expiry', 'Actions'];
  static readonly addPaymentMethodButton = 'Add New Payment Method';
  static readonly noPaymentMethods = 'No saved payment methods for this customer yet.';
  static readonly defaultBadge = 'Default';
  static readonly defaultUpdatedToast = 'Default payment method updated.';
  static readonly removePmTitle = 'Remove Payment Method';
  static readonly removedPmToast = 'Payment method removed.';
  static readonly platformFeesHeading = 'Platform Fees';

  // ── Customer Information tab ─────────────────────────────────────────────
  static readonly ci = {
    email: '#ciEmail', phone: '#ciPhone', address1: '#ciAddress1', address2: '#ciAddress2',
    city: '#ciCity', state: '#ciState', zip: '#ciZip', country: '#ciCountry',
  };
  static readonly ciRequiredErrors = ['Phone number is required', 'Address 1 is required', 'City is required', 'State / Province is required', 'Zip Code is required'];
  static readonly ciEmailInvalid = 'Enter a valid email address';
  static readonly ciZipInvalid = 'Enter a valid ZIP code';
  static readonly ciYearInvalid = 'Year must be 4 digits';
  static readonly ciSavedToast = 'Customer information saved successfully.';
  static readonly relationshipOptions = ['Spouse', 'Partner', 'Parent', 'Child', 'Sibling', 'Relative', 'Friend', 'Neighbor', 'Coworker', 'Other'];
  static readonly maxContacts = 5;
  static readonly maxVehicles = 5;

  // ── API ──────────────────────────────────────────────────────────────────
  static readonly treeApi = '/portal/api/v1/accounts/tree';
  static readonly byAccountApi = (accountId: number) => `/portal/api/v1/customers/by-account/${accountId}`;
  static readonly invitesApi = '/portal/api/v1/customer-invites';
  static readonly invitesGlob = '**/api/v1/customer-invites?status=Sent';
  static readonly writeGlob = '**/api/v1/**';
}
