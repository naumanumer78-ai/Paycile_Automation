// Locators for /gateway/gateways (Gateway › Gateways). System-wide payment gateways: every write
// is mocked. Confirmed live 2026-11-06 (list, Add/Edit modal); messages from the page's source.
export class GatewaysLocators {
  static readonly cardTitle = 'Gateways';
  static readonly pageUrl = '/gateway/gateways';
  static readonly api = '/portal/api/v1/gateways';
  static readonly providersApi = '/portal/api/v1/gateways/providers';

  static readonly addButton = 'Add Gateway';
  static readonly columns = ['ID', 'Identifier', 'Name', 'Env', 'Base URL', 'Provider', 'Default', 'Actions'];
  static readonly emptyText = 'No gateways found. Click "Add Gateway" to create one.';
  static readonly editTitle = 'Edit';

  static readonly addModalTitle = 'Add Gateway';
  static readonly editModalTitle = 'Edit Gateway';
  static readonly field = (name: string) => `[formcontrolname="${name}"]`;
  static readonly providerPlaceholder = '-- Select Provider --';
  static readonly maxLengths: Record<string, string> = { gatewayIdentifier: '50', gatewayName: '100', gatewayEnv: '50', baseUrl: '300' };
  static readonly providerRequired = 'Gateway provider is required.';
  static readonly identifierRequired = 'Gateway identifier is required.';
  static readonly nameRequired = 'Gateway name is required.';
  static readonly invalidUrl = 'Enter a valid URL starting with http:// or https://.';
  static readonly providersFailed = 'Failed to load providers.';

  static readonly createdToast = 'Gateway created successfully.';
  static readonly updatedToast = 'Gateway updated successfully.';
  static readonly loadErrorFallback = 'Failed to load gateways.';
  static readonly providersErrorFallback = 'Failed to load gateway providers.';
}
