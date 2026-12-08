export class OrganizationSetupLocators {
  // Confirmed live 2026-07-27: the actual route is /tenant-setup, not /organization-setup.
  static readonly pageUrl = '/tenant-setup';
  static readonly sidebarLinkText = 'Organization Setup';

  // Redesigned by 2026-11-03: heading suffix was " - System Setup", subtitle said "system
  // settings", and the breadcrumb had a "System" level.
  static readonly headingSuffix = ' - Organization Setup';
  static readonly subtitleText = 'Configure organization settings and business rules for your organization';
  static readonly breadcrumbHome = 'Home';

  // Redesigned by 2026-11-03: Organization Configuration / Organization Properties / Yardi
  // Audit Logs cards are gone; Hierarchy, Service Catalog and Gateways are new.
  static readonly setupCards = [
    {
      ariaLabel: 'Navigate to Organization Hierarchy setup',
      title: 'Organization Hierarchy',
      description: "Build and manage your organization's account hierarchy",
      route: '/tenant-setup/organization-accounts',
    },
    {
      ariaLabel: 'Navigate to Service Catalog setup',
      title: 'Service Catalog',
      description: 'Define reusable services (parking, late fees, etc.) to enable on income accounts',
      route: '/tenant-setup/service-definitions',
    },
    {
      ariaLabel: 'Navigate to Platform Fee Rules setup',
      title: 'Platform Fee Rules',
      description: 'Configure platform fee calculations and allocation rules',
      route: '/tenant-setup/platform-fee-rules',
    },
    {
      ariaLabel: 'Navigate to Organization Gateways setup',
      title: 'Organization Gateways',
      description: 'Associate gateways with current organization.',
      route: '/tenant-setup/tenant-gateways',
    },
  ];

  static readonly configureLinkText = 'Configure';
  static readonly setupBadgeText = 'Setup';

  // Sub-page breadcrumb renders a link back to this hub.
  static readonly breadcrumbOrgSetupLink = 'Organization Setup';

  // Sub-routes whose cards were removed in the redesign; both now redirect to /dashboard.
  static readonly removedSubRoutes = [
    '/tenant-setup/tenant-properties',
    '/tenant-setup/yardi-audit-logs',
  ];
}
