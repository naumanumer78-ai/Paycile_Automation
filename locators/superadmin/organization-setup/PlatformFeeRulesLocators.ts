export class PlatformFeeRulesLocators {
  static readonly pageUrl = '/tenant-setup/platform-fee-rules';
  static readonly addPageUrl = '/tenant-setup/platform-fee-rules/add';
  static readonly pageHeading = 'Platform Fee Rules';

  // Redesigned by 2026-11-03: "Gateway" column replaced by "Fee Label" + "Account", and
  // Payment Method now reads "{Gateway} — {Method}".
  static readonly tableColumnHeaders = [
    'Fee Label',
    'Payment Method',
    'Account',
    'Fee Type',
    'Fee Amount',
    'Effective Date',
    'Expiration Date',
    'Status',
    'Actions',
  ];
  static readonly col = { feeLabel: 0, paymentMethod: 1, account: 2, feeType: 3, feeAmount: 4, effectiveDate: 5, expirationDate: 6, status: 7 };
  static readonly feeTypeValues = ['Fixed', 'Percentage'];
  static readonly statusValues = ['Active', 'Inactive'];
  static readonly paymentMethodSeparator = ' — ';

  // Add is a full page now (was a modal), at /platform-fee-rules/add.
  static readonly addRuleButton = 'Add Platform Fee Rule';
  static readonly addRuleHeading = 'Add Platform Fee Rule';
  static readonly createRuleButton = 'Create Rule';
  static readonly cancelButton = 'Cancel';
  static readonly backToListButton = 'Back to Platform Fee Rules';
  static readonly applyToDefault = 'All Accounts (Organization-Wide Rule)';
  static readonly orgWideNote = 'Organization-Wide Rule: This fee applies to all accounts for this organization.';

  // Form controls (id == formcontrolname, confirmed live 2026-11-03). The Gateway select is
  // gone: Payment Method lists every gateway's methods directly.
  static readonly applyToSelect = '#accountId';
  static readonly paymentMethodSelect = '#gatewayPaymentMethodId';
  static readonly feeLabelField = '#feeLabel';
  static readonly isActiveCheckbox = '#isActive';
  static readonly feeTypeSelect = '#feeType';
  static readonly feeAmountField = '#feeAmount';
  static readonly effectiveDateField = '#effectiveDate';
  static readonly expirationDateField = '#expirationDate';
  static readonly feeTypeFixed = 'Fixed Amount';
  static readonly feeTypePercentage = 'Percentage';

  static readonly percentageOver100Error = 'Percentage cannot exceed 100%';
  static readonly expirationBeforeEffectiveError = 'Expiration date must be on or after the effective date';

  // Row actions, by title. "Disable Platform Fee" fires its PUT immediately with NO
  // confirmation (the July version had a "Confirm" dialog) — never click it unmocked.
  static readonly editRuleActionTitle = 'Edit Rule';
  static readonly disableRuleActionTitle = 'Disable Platform Fee';
  static readonly deleteRuleActionTitle = 'Delete Rule';

  // Detail page (/platform-fee-rules/{id}?edit=true opens straight into the edit form)
  static readonly detailPageHeading = 'Platform Fee Rule Detail';
  static readonly saveChangesButton = 'Save Changes';
  static readonly detailDeleteButton = 'Delete Platform Fee Rules';
  static readonly detailDisableButton = 'Disable Platform Fee Rules';
  static readonly detailEditButton = 'Edit Platform Fee Rules';

  static readonly deleteConfirmHeading = 'Confirm Delete';
  static readonly deleteConfirmMessage = (feeLabel: string) => `Are you sure you want to delete "${feeLabel}"?`;
  static readonly deleteConfirmButton = 'Delete';

  static readonly toastCreated = 'Platform fee rule created successfully.';
  static readonly toastUpdated = 'Platform fee rule updated successfully.';
  static readonly toastDeleted = 'Platform fee rule deleted successfully.';
  static readonly toast = 'app-toasts ngb-toast';

  // POST /tenants/partner-fees, PUT|DELETE /tenants/partner-fees/{id}. List GET is
  // /tenants/organizations/{orgId}/partner-fees, also matched, so GETs fall through.
  static readonly feesApiGlob = '**/api/v1/tenants/**partner-fees**';
}
