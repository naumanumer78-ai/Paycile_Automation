// Locators for /high-yield-savings (sidebar Banking › "High Yield Account"). The page gets a token
// from POST /api/v1/finopti/embed-token, loads the FinOpti SDK and mounts FinOpti's banking app in
// an iframe. Everything inside the iframe is a live third-party bank account (real money).
// Confirmed live 2026-11-06; error paths read from the page's source.
export class HighYieldSavingsLocators {
  // Route renamed from /high-yield-savings on 2026-12-01.
  static readonly pageUrl = '/high-yield-account';
  static readonly sidebarLinkText = 'High Yield Account';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'High Yield Account';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'High Yield Account'];

  static readonly root = '.high-yield-savings-page';
  static readonly spinner = 'app-spinner[text="Loading High Yield Account..."]';
  static readonly embedContainer = '.finopti-embed-container';
  static readonly iframe = 'iframe[title="Finopti embed"]';
  static readonly iframeSandbox = 'allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-storage-access-by-user-activation';
  static readonly iframeOrigin = 'https://paycile.finopti.co';
  static readonly iframePath = '/embedded/session';
  static readonly errorAlert = '.alert.alert-danger';
  static readonly comingSoonAlert = '.alert.alert-info';
  static readonly unavailableMessage = 'High Yield Account is unavailable right now. Please try again shortly.';

  // Read-only labels of the embedded app's dashboard (never click inside the iframe).
  static readonly embeddedLabels = ['Total Balance', 'Paycile Balance'];

  // ── API ──────────────────────────────────────────────────────────────────
  static readonly embedTokenApi = '/portal/api/v1/finopti/embed-token';
  static readonly sdkUrl = 'https://minjs.finopti.co/sdk.min.js';
}
