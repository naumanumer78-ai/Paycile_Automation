// Locators for /gateway/chargeback-status-mappings (Gateway › Chargeback Status Mappings).
// Confirmed live 2026-11-06: the page uses an old generated API client whose routes no longer
// exist (GET /api/chargeback-status-mappings and /api/gateways/gateway both 404), so it can't load.
export class ChargebackStatusMappingsLocators {
  static readonly cardTitle = 'Chargeback Status Mappings';
  static readonly pageUrl = '/gateway/chargeback-status-mappings';
  static readonly mappingsApi = /\/chargeback-status-mappings$/;
  static readonly legacyGatewaysApi = /\/api\/gateways\/gateway$/;

  static readonly addButton = 'Add Mapping';
  static readonly filterGateway = '#filterGateway';
  static readonly allGateways = 'All Gateways';
  static readonly resetFilters = 'Reset Filters';
  static readonly columns = ['Gateway', 'Status', 'Reference Field', 'Reference Value', 'Actions'];
  static readonly emptyText = 'No chargeback status mappings found.';

  static readonly modalTitle = 'Create Chargeback Status Mapping';
  static readonly gatewayPlaceholder = 'Select a gateway';
  static readonly statuses = ['In Progress', 'Merchant Response Needed', 'Represented', 'Resolved to Merchant', 'Resolved to Other'];

  static readonly loadMappingsError = 'Failed to load chargeback status mappings';
  static readonly loadGatewaysError = 'Failed to load gateways. Please try again.';
}
