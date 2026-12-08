// Locators for /gateway/providers (Gateway › Gateway Providers). System-wide settings: every write
// is mocked. Confirmed live 2026-11-06 (list, Add/Edit modal); messages from the page's source.
export class GatewayProvidersLocators {
  static readonly cardTitle = 'Gateway Providers';
  static readonly pageUrl = '/gateway/providers';
  static readonly api = '/portal/api/v1/gateways/providers';

  static readonly addButton = 'Add Gateway Provider';
  static readonly columns = ['ID', 'Provider Code', 'Provider Name', 'Description', 'Status', 'Actions'];
  static readonly emptyText = 'No gateway providers found. Click "Add Gateway Provider" to create one.';
  static readonly editTitle = 'Edit';

  static readonly addModalTitle = 'Add Gateway Provider';
  static readonly editModalTitle = 'Edit Gateway Provider';
  static readonly field = (name: string) => `[formcontrolname="${name}"]`;
  static readonly maxLengths: Record<string, string> = { providerCode: '100', providerName: '100', description: '500' };
  static readonly codeHint = 'Must match the adapter\'s registered code (case-insensitive), e.g. "Deluxe".';
  static readonly codeRequired = 'Provider code is required.';
  static readonly nameRequired = 'Provider name is required.';
  static readonly createButton = 'Create';
  static readonly updateButton = 'Update';

  static readonly createdToast = 'Gateway provider created successfully.';
  static readonly updatedToast = 'Gateway provider updated successfully.';
  static readonly loadErrorFallback = 'Failed to load gateway providers.';
  static readonly createErrorFallback = 'Failed to create gateway provider.';
}
