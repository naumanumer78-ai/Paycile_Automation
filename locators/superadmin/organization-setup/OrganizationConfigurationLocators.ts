export class OrganizationConfigurationLocators {
  static readonly pageUrl = '/tenant-setup/tenant-configuration';
  static readonly pageHeading = 'Organization Configuration';
  static readonly emptyText = 'No Yardi configuration found.';

  static readonly tableColumnHeaders = [
    'API Base Address',
    'API Token',
    'Creation Time',
    'Actions',
  ];

  // "Add"/"Edit Organization Configuration" modal
  static readonly addConfigButton = 'Add Configuration';
  static readonly addConfigModalHeading = 'Add Organization Configuration';

  static readonly apiBaseAddressField = 'input[formcontrolname="apiBaseAddress"]';
  static readonly apiTokenField = 'input[formcontrolname="apiToken"]';

  static readonly modalCloseButton = 'Close';
  static readonly modalCancelButton = 'Cancel';
  static readonly modalCreateButton = 'Create';

  // Row actions — confirmed live 2026-07-28: each row has a "Toggle visibility" icon
  // next to the masked API Token, plus a single "Edit" action. Unlike Platform Fee
  // Rules, there is NO Delete/Deactivate action on this page.
  static readonly toggleVisibilityTitle = 'Toggle visibility';
  static readonly editActionTitle = 'Edit';
}
