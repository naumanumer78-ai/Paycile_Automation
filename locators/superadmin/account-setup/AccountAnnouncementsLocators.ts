// Locators for /account-setup/announcements ("Announcements" card on the Account Setup hub;
// the page itself is titled "Account Announcements"). Confirmed live 2026-10-29.
// Not the same page as locators/superadmin/AnnouncementsLocators.ts.
export class AccountAnnouncementsLocators {
  static readonly addButton = 'Add Announcement';
  static readonly emptyText = 'Select an account above to manage its announcements.';
  static readonly heading = 'Announcements';
  static readonly helperText = 'Pick any level of the organization hierarchy';
  static readonly tableColumns = ['Message', 'Type', 'Active', 'Start Date', 'End Date', 'Created', 'Actions'];
  // API type value -> label shown in the table and the Type select.
  static readonly typeLabels: Record<string, string> = { info: 'Informational', warning: 'Important', danger: 'Critical' };
  static readonly typeOptions = ['Informational', 'Important', 'Critical'];
  static readonly editRowTitle = 'Edit';
  static readonly deleteRowTitle = 'Delete';
  static readonly modal = '.modal.show';
  static readonly addTitle = 'Add Announcement';
  static readonly editTitle = 'Edit Announcement';
  static readonly fields = {
    message: '[formcontrolname="message"]',
    type: '[formcontrolname="type"]',
    active: '#isActiveSwitch',
    startDate: '[formcontrolname="startDate"]',
    endDate: '[formcontrolname="endDate"]',
  };
  static readonly messageMaxLength = 1000;
  static readonly createButton = 'Create';
  static readonly saveChangesButton = 'Save Changes';
  static readonly cancelButton = 'Cancel';
  static readonly closeButton = 'Close';
  static readonly deleteTitle = 'Delete Announcement';
  static readonly deleteMessage = 'Are you sure you want to delete this announcement? This action cannot be undone.';
  static readonly deleteButton = 'Delete';
  static readonly requiredFieldsToast = 'Please fill in all required fields.';
  static readonly endBeforeStartToast = 'End date cannot be before the start date.';
  static readonly createdToast = 'Announcement created.';
  static readonly updatedToast = 'Announcement updated.';
  static readonly deletedToast = 'Announcement deleted.';
  static readonly announcementsApi = (accountId: number) => `/portal/api/v1/system/announcements/${accountId}`;
  static readonly writeGlob = '**/api/v1/system/announcements**';
}
