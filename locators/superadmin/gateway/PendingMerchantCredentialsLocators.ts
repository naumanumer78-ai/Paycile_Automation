// Locators for /gateway/pending-merchant-credentials (Gateway › Pending Merchant Credentials).
// Captured merchant-boarding credentials that can be linked to an organization's gateway. Linking
// or unlinking changes which merchant account real payments use, so both are always mocked.
// Confirmed live 2026-11-06 (no credentials on dev); rows, modal and messages from the source.
export class PendingMerchantCredentialsLocators {
  static readonly cardTitle = 'Pending Merchant Credentials';
  static readonly pageUrl = '/gateway/pending-merchant-credentials';
  static readonly api = '/portal/api/v1/gateways/pending-merchant-credentials';
  static readonly tenantGatewaysApi = '/portal/api/v1/gateways/tenant';
  static readonly linkPath = (id: number) => `/portal/api/v1/gateways/pending-merchant-credentials/${id}/link`;
  static readonly unlinkPath = (id: number) => `/portal/api/v1/gateways/pending-merchant-credentials/${id}/unlink`;

  static readonly unlinkedButton = 'Unlinked';
  static readonly allButton = 'All';
  static readonly columns = ['Provider', 'DBA Name', 'Merchant ID', 'Retailer ID', 'Received', 'Status', 'Actions'];
  static readonly emptyText = 'No pending merchant credentials found.';
  static readonly linkTitle = 'Link to an organization gateway';
  static readonly unlinkTitle = 'Unlink from its organization gateway';
  static readonly linkedStatus = (gatewayId: number) => `Linked (Gateway #${gatewayId})`;
  static readonly unlinkedStatus = 'Unlinked';

  static readonly linkModalTitle = 'Link Merchant Credential';
  static readonly gatewayPlaceholder = '-- Select Organization Gateway --';
  static readonly noGateways = 'This organization has no activated gateways yet — create one first under Organization Gateways.';
  static readonly linkButton = 'Link';
  static readonly linkedToast = 'Merchant credential linked successfully.';

  static readonly unlinkConfirmTitle = 'Unlink Merchant Credential';
  static readonly unlinkConfirmMessage = (gatewayId: number) =>
    `Unlink this credential from Gateway #${gatewayId}? The organization's gateway will stop working until a correct credential is linked.`;
  static readonly unlinkButton = 'Unlink';
  static readonly unlinkedToast = 'Merchant credential unlinked successfully.';
}
