// Locators for the Gateway hub (/gateway, sidebar Sys Administration › Gateway) and the bits its
// five sub-pages share. Re-checked live 2026-11-06: the "Organization Gateways" card moved to
// Organization Setup and "Pending Merchant Credentials" took its place.
export class GatewayLocators {
  static readonly pageUrl = '/gateway';
  static readonly sidebarLink = 'aside a.sidebar-link';
  static readonly sidebarLinkText = /^\s*Gateway\s*$/;

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Gateway';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'Gateway'];
  static readonly subtitleText = 'Configure gateway related settings and providers.';

  // Each card is a div[role="button"]; the "Manage" inside it is a plain badge, so click the card.
  static readonly cards = [
    { title: 'Gateway Providers', description: 'Manage payment gateway providers configured in the system.', url: '/gateway/providers', pageTitle: 'Gateway Providers' },
    { title: 'Gateways', description: 'Manage system payment gateways.', url: '/gateway/gateways', pageTitle: 'Gateways' },
    { title: 'Payment Methods', description: 'Manage gateway payment method configurations.', url: '/gateway/payment-methods', pageTitle: 'Gateway Payment Methods' },
    // Chargeback Status Mappings card removed from the hub 2026-12-01 (its route now redirects to /login).
    { title: 'Pending Merchant Credentials', description: 'Link captured merchant-boarding credentials (e.g. Deluxe Merchant Boarded events) to an organization\'s gateway.', url: '/gateway/pending-merchant-credentials', pageTitle: 'Pending Merchant Credentials' },
  ];
  static readonly cardSelector = (title: string) => `[role="button"][aria-label="${title} configuration"]`;
  static readonly openLinkText = 'Open';
  static readonly manageBadgeText = 'Manage';

  // ── Shared by the sub-pages ──────────────────────────────────────────────
  static readonly modal = '.modal.show';
  static readonly toast = 'app-toasts ngb-toast';
  static readonly dash = '—';
  static readonly requiredToast = 'Please fill all required fields.';
}
