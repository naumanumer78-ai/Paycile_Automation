export class CustomerInfoLocators {
  // ── Customer Information page (confirmed live 2026-10-28, dev) ──────────
  // Editable form for the logged-in customer (not the selected account): every
  // account and All Accounts mode show the same data. The sidebar link only
  // appears with a specific account selected, but the URL opens in All Accounts mode.
  static readonly sidebarLink = 'Customer Information';
  static readonly heading = 'Customer Information';
  static readonly url = '/accounts/customer-information';
  static readonly subtitle = 'Update your contact details, address, emergency contacts, and vehicle information.';
  static readonly pageRoot = 'app-customer-information';
  static readonly pageContext = '.page-context';
  static readonly sidebarFirstName = '.user-fullname-text';
  static readonly sectionTitles = ['Contact Information', 'Address', 'Emergency Contact', 'Vehicle Information'];
  static readonly saveButton = 'Save Changes';
  static readonly savingButton = 'Saving...';

  // Contact Information / Address. Phone is a custom app-phone-input, not a mat-form-field.
  static readonly customerPhone = '#customerPhone';
  static readonly requiredTextboxes = ['Email Address', 'Address 1', 'City', 'State / Province', 'Zip Code'];
  static readonly optionalTextboxes = ['Address 2'];
  static readonly countryOptions = ['United States'];

  // Zip Code: only "required" is checked (no pattern or max length). Expected
  // rule assumed from the US-only Country: 5 digits or ZIP+4.
  static readonly validZips = ['10001', '01234', '10001-1234'];
  static readonly invalidZips = {
    lettersAndSymbols: ['ABCDE', '12A45', 'K1A 0B1', '!@#$%', '-----', '100.01', '1000😀', '<b>10001</b>', "' OR 1=1 --"],
    wrongLength: ['1', '1234', '123456', '1542333333333', '9'.repeat(500)],
    malformedZipPlus4: ['100011234', '10001-12', '100 01', '-1000'],
  };

  // Phone country selector (custom dropdown; Escape does not close it, picking a country does)
  static readonly phoneInput = 'app-phone-input';
  static readonly countrySelector = '.country-selector';
  static readonly countryDialCode = '.country-selector .country-dial-code';
  static readonly countryFlag = '.country-selector .country-flag-img';
  static readonly countryOption = '.country-option';
  static readonly countrySearchPlaceholder = 'Search country or code';

  // Emergency Contact / Vehicle Information repeat cards
  static readonly repeatCard = '.repeat-card';
  static readonly repeatLabel = '.repeat-label';
  static readonly addContact = 'Add Contact';
  static readonly addVehicle = 'Add Vehicle';
  static readonly removeContact = /^Remove emergency contact \d+$/;
  static readonly removeVehicle = /^Remove vehicle \d+$/;
  static readonly maxContacts = 5;
  static readonly maxVehicles = 5;
  static readonly contactsLimitText = 'You can add up to 5 emergency contacts.';
  static readonly vehiclesLimitText = 'You can add up to 5 vehicles linked to this customer.';
  static readonly vehicleFields = ['Make', 'Model', 'Color', 'License Number', 'Year'];
  static readonly relationshipOptions = ['Spouse', 'Partner', 'Parent', 'Child', 'Sibling', 'Relative', 'Friend', 'Neighbor', 'Coworker', 'Other'];

  // Validation errors appear on blur or on Save; the Save button is never disabled
  static readonly fieldError = 'mat-error';
  static readonly requiredError = (label: string) => `${label} is required`;
  static readonly invalidEmailError = 'Enter a valid email address';
  static readonly yearError = 'Year must be 4 digits';

  // Save API and toasts
  static readonly apiPath = '/api/v1/customers/customer-information';
  static readonly saveApi = `**${CustomerInfoLocators.apiPath}`;
  static readonly toast = 'app-toasts ngb-toast';
  static readonly successToastTitle = 'Success';
  static readonly successToastText = 'Customer information saved successfully';
  static readonly errorToastTitle = 'Error';

  static readonly myAccountUrl = '/accounts/my-account';
}
