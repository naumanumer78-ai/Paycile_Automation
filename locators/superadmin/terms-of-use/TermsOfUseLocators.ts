// Locators for Terms of Use (/terms-of-use-management, sidebar System › Terms of Use).
// Checked live 2026-11-13.
export class TermsOfUseLocators {
  static readonly pageUrl = '/terms-of-use-management';
  static readonly sidebarLinkText = 'Terms of Use';
  static readonly root = 'app-terms-admin';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Terms of Use Management';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'Terms of Use Management'];
  static readonly cardHeader = 'app-terms-admin .card-header';
  static readonly cardTitle = 'app-terms-admin .card-header h5';
  static readonly publishNewButton = 'Publish New Version';

  // ── Versions table (grouped by audience) ────────────────────────────────
  static readonly table = 'app-terms-admin table';
  static readonly headers = ['Version', 'Published', 'Effective', 'Acceptance', 'Status'];
  static readonly audiences = ['InternalUser', 'OrganizationUser', 'Customer'];
  static readonly groupRow = 'tr.table-light';
  static readonly versionRow = 'tr[title="View content"]';
  static readonly acceptance = { required: 'Required', notRequired: '—' };
  static readonly status = { current: 'Current', archived: 'Archived' };
  static readonly currentBadge = '.badge.bg-success';

  // ── View modal (plain Bootstrap markup, not ngb; Escape / backdrop don't close it) ──
  static readonly viewModal = 'app-terms-admin .modal.d-block';
  static readonly viewTitle = (audience: string, label: string) => `${audience} — v${label}`;
  static readonly viewMeta = '.modal-body .small.text-muted';
  static readonly viewContent = '.modal-body .border.rounded';
  static readonly viewLoading = 'Loading content...';
  static readonly closeButton = 'Close';
  static readonly editAsNewButton = 'Edit as New Version';

  // ── Publish form (inline, replaces the header button while open) ────────
  static readonly form = 'app-terms-admin form';
  static readonly fields = {
    audience: 'app-terms-admin form select[formcontrolname="audience"]',
    versionLabel: 'app-terms-admin form input:not([formcontrolname])',
    effective: 'app-terms-admin form input[formcontrolname="effectiveUtc"]',
    content: 'app-terms-admin form textarea[formcontrolname="contentHtml"]',
    material: 'app-terms-admin form #isMaterialChange',
  };
  static readonly labels = ['Audience', 'Version Label', 'Effective Date', 'Content (HTML)'];
  static readonly materialLabel = 'Material change (requires everyone to re-accept)';
  static readonly help = {
    versionLabel: 'Computed automatically from the audience\'s current version and the material-change toggle below.',
    content: 'Content is sanitized server-side before publishing.',
    material: 'Leave unchecked for a nonmaterial correction (e.g. a typo fix) — new users still must accept, but users who already accepted the prior version are not re-prompted. Ignored for the first version published for an audience, which always requires everyone to accept.',
  };
  static readonly defaultAudience = 'OrganizationUser';
  static readonly publishButton = 'Publish';
  static readonly cancelButton = 'Cancel';

  static readonly toast = 'app-toasts ngb-toast';
  static readonly msg = {
    published: 'Terms version published.',
  };

  // ── API ─────────────────────────────────────────────────────────────────
  static readonly api = {
    list: '/portal/api/v1/terms/versions',
    item: (id: number) => `/portal/api/v1/terms/versions/${id}`,
  };
}
