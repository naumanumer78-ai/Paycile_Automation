export class PaymentMethodsLocators {
  // ── Payment Methods page (confirmed live 2026-10-28, dev) ───────────────
  // Account-scoped: the sidebar link only appears with a specific account
  // selected. In All Accounts mode the URL shows the heading but no list.
  // The old /yardi/my-payments URL now redirects to the dashboard.
  static readonly sidebarLink = 'Payment Methods';
  static readonly paymentMethodsUrl = '/accounts/payments';
  static readonly heading = 'My Payment Methods';
  static readonly subtitle = 'Payment methods saved for your account.';
  static readonly panel = 'app-payment-methods-panel';
  static readonly emptyText = 'No saved payment methods yet.';
  static readonly paymentMethodsApi = '/api/v1/payments/me/payment-methods';
  static readonly partnerFeesApi = '/api/v1/tenants/me/partner-fees/resolved';

  // ── List ────────────────────────────────────────────────────────────────
  static readonly addCardButton = 'Add New Payment Method';
  static readonly tableColumns = ['Payment Type', 'Number', 'Expiry', 'Actions'];
  static readonly cardListTable = '//app-payment-methods-panel//table';
  static readonly noExpiry = 'N/A';
  static readonly maskPrefix = '•••• ';

  // Default / Remove actions. Set Default has no confirmation; Remove opens a modal.
  static readonly removeCardButton = 'Remove';
  static readonly deleteCardButton = 'Remove';
  static readonly setDefaultButton = 'Set Default';
  static readonly defaultIndicator = 'Default';
  static readonly defaultBadge = '.badge';
  static readonly removeDefaultTooltip = 'Set another payment method as default before removing this one.';
  static readonly tooltip = '.mat-mdc-tooltip';

  // Remove confirmation modal
  static readonly removeModalTitle = 'Remove Payment Method';
  static readonly removeModalMessage = (label: string) => `Are you sure you want to remove ${label}?`;
  static readonly modalCancel = 'Cancel';
  static readonly modalClose = 'Close';

  // ── Add view: Back, Platform Fees panel and the Deluxe hosted form ──────
  static readonly backButton = '← Back';
  static readonly feesTitle = 'Platform Fees';
  static readonly feesSubtitle = 'Per-transaction fee by payment method';
  static readonly feeItem = 'app-fee-disclosure .fee-item';
  static readonly feeItemLabel = '.fee-item-label';
  static readonly feeItemAmount = '.fee-item-amount';
  static readonly feeAuthorization = 'app-fee-disclosure .fee-authorization';
  static readonly feeAuthorizationText = 'By submitting payment, I agree that each transaction will include the applicable Platform Fee based on my selected payment method, applied to this and all future payments.';
  static readonly hostedFormIframe = 'iframe#dppjssdk';
  // Was q-hostedform.deluxe.com (dead since 2026-10-28); hostedform2 loads again on 2026-11-18.
  static readonly hostedFormUrl = 'https://hostedform2.deluxe.com/v3/PaymentForm.html';

  // ── Inside the hosted form (not reachable on dev since 2026-10-28) ──────
  static readonly EBD_Method = 'Enter Payment Information';
  static readonly cardTab = "//input[@id='btncard']";
  static readonly bankTab = "//input[@id='btnbank']";
  static readonly cardNumberInput = "//input[@id='ccNum']";
  static readonly expiryDateInput = "//input[@id='ccExpry']";
  static readonly cvvInput = "//input[@id='ccCvv']";
  static readonly nextButton = "//button[@id='dpphpfsubmittere']";
  static readonly cardNumberError = "//div[@id='errCCNum']";
  static readonly expiryDateError = "//div[@id='errExpry']";
  static readonly cvvError = "//div[@id='errCVV']";

  static readonly routingNumberInput = "//input[@id='aba']";
  static readonly verifyRoutingNumberInput = "//input[@id='abaChk']";
  static readonly accountNumberInput = "//input[@id='dda']";
  static readonly verifyAccountNumberInput = "//input[@id='ddaChk']";
  static readonly accountTypeCheckingRadio = "//input[@id='chktype']";
  static readonly accountTypeSavingRadio = "//input[@id='savetype']";
  static readonly routingNumberError = "//div[@id='errABA']";
  static readonly verifyRoutingNumberError = "//div[@id='errABAChk']";
  static readonly accountNumberError = "//div[@id='errDDA']";
  static readonly verifyAccountNumberError = "//div[@id='errDDAChk']";

  // ── Billing step after the hosted form (pre-redesign; not re-verified) ──
  static readonly myPaymentMethodsHeading = 'My Payment Methods';
  static readonly firstNameInput = "//input[@id='firstName']";
  static readonly lastNameInput = "//input[@id='lastName']";
  static readonly billingAddressInput = "//input[@id='address']";
  static readonly billingAddress2Input = "//input[@id='address2']";
  static readonly billingCityInput = "//input[@id='city']";
  static readonly billingStateSelect = "//select[@id='state']";
  static readonly billingZipInput = "//input[@id='postalCode']";
  static readonly cancelButton = "//button[normalize-space(text())='Cancel']";
  // Renamed from "Save Payment Method" to "Continue" (2026-11-18); disabled until the required fields are filled.
  static readonly saveButton = "//button[normalize-space(text())='Continue']";
  static readonly saveButtonText = 'Continue';
  static readonly firstNameRequiredError = "//div[normalize-space(text())='First name is required.']";
}
