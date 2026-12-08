// Locators for /gateway/payment-methods[/{gatewayId}[/add | /{paymentMethodId}]] (Gateway › Payment
// Methods). Which payment methods each gateway offers: system-wide, so every write is mocked.
// Confirmed live 2026-11-06 (picker, list, add form); messages from the page's source.
export class GatewayPaymentMethodsLocators {
  static readonly cardTitle = 'Payment Methods';
  static readonly pageUrl = '/gateway/payment-methods';
  static readonly pageTitle = 'Gateway Payment Methods';
  static readonly gatewaysApi = '/portal/api/v1/gateways';
  static readonly methodsApi = /\/api\/v1\/gateways\/\d+\/payment-methods$/;
  static readonly methodsPath = (gatewayId: number) => `/portal/api/v1/gateways/${gatewayId}/payment-methods`;

  static readonly gatewaySelect = '#headerGatewaySelect';
  static readonly gatewayPlaceholder = 'Select a gateway';
  static readonly addButton = 'Add Payment Method';
  static readonly addFirstButton = 'Add First Payment Method';
  static readonly noGatewayTitle = 'No Gateway Selected';
  static readonly noGatewayText = 'Please select a gateway from the dropdown above to view and manage its payment methods.';
  static readonly managingText = (label: string) => `Managing payment methods for gateway: ${label}`;
  static readonly emptyTitle = 'No Payment Methods';
  static readonly emptyText = 'This gateway doesn\'t have any payment methods configured yet.';
  static readonly columns = ['ID', 'Display Name', 'Type', 'Subtype', 'Status', 'Sort Order', 'Actions'];
  static readonly editTitle = 'Edit Payment Method';
  static readonly deleteTitle = 'Delete';
  static readonly toggleTitle = (active: boolean) => active ? 'Disable Payment Method' : 'Enable Payment Method';

  static readonly typeLabels: Record<string, string> = { Ach: 'ACH', CreditCard: 'Credit Card', DebitCard: 'Debit Card', DigitalWallet: 'Digital Wallet' };
  static readonly subtypeLabels: Record<string, string> = {
    Visa: 'Visa', MasterCard: 'MasterCard', AmericanExpress: 'American Express', Discover: 'Discover',
    Checking: 'Checking Account', Savings: 'Savings Account', Business: 'Business Account',
  };

  // ── Add / detail page ────────────────────────────────────────────────────
  static readonly addPageTitle = 'Add Payment Method';
  static readonly gatewayLine = (label: string) => `Gateway: ${label}`;
  static readonly field = (id: string) => `#${id}`;
  static readonly typePlaceholder = 'Select a payment method type';
  static readonly subtypePlaceholder = 'Select a subtype (optional)';
  static readonly createButton = 'Create Payment Method';
  static readonly invalidJson = 'Configuration Data must be valid JSON';
  static readonly typeRequired = 'Payment Method Type is required';
  static readonly typeRequiredActual = 'paymentMethodType is required';

  static readonly createdToast = 'Payment method created successfully.';
  static readonly deletedToast = 'Payment method deleted successfully.';
  static readonly toggledToast = (state: 'activated' | 'deactivated') => `Payment method ${state} successfully.`;
  static readonly deleteConfirmTitle = 'Confirm Delete';
  static readonly deleteConfirmMessage = (name: string) => `Are you sure you want to delete "${name}"?`;
}
