// Locators for Hangfire Dashboard (/hangfire-dashboard, sidebar System › Hangfire Dashboard).
// The page asks the API for access, then embeds the real Hangfire UI (portal-api /hangfire) in an
// iframe. Checked live 2026-11-13.
export class HangfireDashboardLocators {
  static readonly pageUrl = '/hangfire-dashboard';
  static readonly sidebarLinkText = 'Hangfire Dashboard';
  static readonly root = 'app-hangfire-dashboard';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Hangfire Dashboard';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'Hangfire Dashboard'];

  static readonly iframe = 'app-hangfire-dashboard iframe.hangfire-frame';
  static readonly iframeTitle = 'Hangfire Dashboard';
  static readonly iframePath = '/hangfire';
  static readonly loadingText = 'Loading Hangfire dashboard...';
  static readonly error = 'app-hangfire-dashboard .alert-danger';
  static readonly errorText = 'Could not load the Hangfire dashboard. You may not have access, or it is unavailable for this environment.';
  static readonly retryButton = 'Retry';

  // ── Inside the iframe (Hangfire's own UI) ───────────────────────────────
  // Hangfire's Recurring Jobs page also has "Trigger now" / "Delete": tests must never click them.
  static readonly frame = {
    nav: ['Jobs', 'Retries', 'Recurring Jobs', 'Servers'],
    overviewHeading: 'Overview',
    recurringHeading: 'Recurring Jobs',
    recurringHeaders: ['Id', 'Cron', 'Time zone', 'Job', 'Next execution', 'Last execution', 'Created'],
    table: 'table[aria-describedby="page-title"]',
    jobRow: 'tbody tr.js-jobs-list-row',
  };

  // ── API ─────────────────────────────────────────────────────────────────
  static readonly api = {
    access: '/portal/api/v1/hangfire-access',
    jobs: '/portal/api/v1/system/jobs',
  };
}
