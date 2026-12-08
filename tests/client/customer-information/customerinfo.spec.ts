import { chromium } from '@playwright/test';
import { test, expect } from '../../../fixtures/client/auth';
import { DashboardPage } from '../../../Pages/client/dashboard/DashboardPage';
import { CustomerInfoPage, CustomerInformation } from '../../../Pages/client/customer-information/CustomerInfoPage';
import { CustomerInfoLocators } from '../../../locators/client/customer-information/CustomerInfoLocators';
import config from '../../../config';

const ACCOUNT = 'Smoke Testing';
const OTHER_ACCOUNT = 'child residential · TestCustomer@yopmail.com';

// The sidebar link needs a specific account, and the selected account is
// sticky, so every test resets to All Accounts and re-selects one.
async function openCustomerInfoFor(sharedPage: import('@playwright/test').Page, account: string) {
  const dashboardPage = new DashboardPage(sharedPage);
  const customerInfoPage = new CustomerInfoPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await dashboardPage.selectAccount(account);
  const data = await customerInfoPage.navigateToCustomerInfo();
  return { customerInfoPage, data };
}

test.describe('Customer Information', () => {
  let customerInfoPage: CustomerInfoPage;
  let data: CustomerInformation;
  // Bodies of every save the page sent. Saves are always mocked - see interceptSaves.
  let saves: CustomerInformation[];

  test.beforeEach(async ({ sharedPage }) => {
    saves = await new CustomerInfoPage(sharedPage).interceptSaves();
    ({ customerInfoPage, data } = await openCustomerInfoFor(sharedPage, ACCOUNT));
  });

  // A fresh page object, not customerInfoPage: when beforeEach fails, customerInfoPage is unset
  // (TypeError hiding the real error) and the save mock must still be removed from sharedPage.
  test.afterEach(async ({ sharedPage }) => {
    await new CustomerInfoPage(sharedPage).stopInterceptingSaves();
  });

  test('PCCI001 - Verify that the Customer Information page should load from the sidebar after selecting an account', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
    expect(sharedPage.url()).toContain(CustomerInfoLocators.url);
    await expect(sharedPage.getByRole('heading', { name: CustomerInfoLocators.heading, level: 1 })).toBeVisible();
    await customerInfoPage.waitForText(CustomerInfoLocators.subtitle);
    expect(await customerInfoPage.getContextText()).toBe(`${await customerInfoPage.getSidebarFirstName()}'s information is being shown.`);
  });

  test('PCCI002 - Verify that the page should show the four sections in order and a Save Changes button', { tag: ['@regression'] }, async () => {
    expect(await customerInfoPage.getSectionTitles()).toEqual(CustomerInfoLocators.sectionTitles);
    await expect(customerInfoPage.saveButton()).toHaveText(CustomerInfoLocators.saveButton);
    await expect(customerInfoPage.section('Emergency Contact')).toContainText(CustomerInfoLocators.contactsLimitText);
    await expect(customerInfoPage.section('Vehicle Information')).toContainText(CustomerInfoLocators.vehiclesLimitText);
  });

  test('PCCI003 - Verify that the form should be pre-filled with the saved customer information', { tag: ['@sanity', '@regression'] }, async () => {
    await expect(customerInfoPage.textbox('Email Address')).toHaveValue(data.emailAddress);
    await expect(customerInfoPage.textbox('Address 1')).toHaveValue(data.address1);
    await expect(customerInfoPage.textbox('Address 2')).toHaveValue(data.address2 ?? '');
    await expect(customerInfoPage.textbox('City')).toHaveValue(data.city);
    await expect(customerInfoPage.textbox('State / Province')).toHaveValue(data.state);
    await expect(customerInfoPage.textbox('Zip Code')).toHaveValue(data.zipCode);
    await expect(customerInfoPage.root().getByRole('combobox', { name: 'Country' })).toHaveText(data.country);

    expect(await customerInfoPage.getRepeatLabels('Emergency Contact')).toEqual(data.emergencyContacts.map((_, i) => `Contact ${i + 1}`));
    for (const [i, contact] of data.emergencyContacts.entries()) {
      await expect(customerInfoPage.contactCard(i).getByRole('textbox', { name: 'Full Name' })).toHaveValue(contact.name);
      await expect(customerInfoPage.contactCard(i).getByRole('combobox', { name: 'Relationship' })).toHaveText(contact.relationship);
    }
    expect(await customerInfoPage.getRepeatLabels('Vehicle Information')).toEqual(data.vehicles.map((_, i) => `Vehicle ${i + 1}`));
    for (const [i, v] of data.vehicles.entries()) {
      expect(await customerInfoPage.getVehicle(i), `Vehicle ${i + 1}`).toEqual([v.make, v.model, v.color, v.licenseNumber, v.year]);
    }
  });

  test('PCCI004 - Verify that the required fields should be marked as required and Address 2 as optional', { tag: ['@regression'] }, async () => {
    for (const label of CustomerInfoLocators.requiredTextboxes) {
      await expect(customerInfoPage.textbox(label), label).toHaveAttribute('aria-required', 'true');
    }
    await expect(customerInfoPage.root().getByRole('combobox', { name: 'Country' })).toHaveAttribute('aria-required', 'true');
    for (const label of CustomerInfoLocators.optionalTextboxes) {
      await expect(customerInfoPage.textbox(label), label).toHaveAttribute('aria-required', 'false');
    }
  });

  test('PCCI005 - Verify that saving with an empty required field should show an error and not send the save', { tag: ['@sanity', '@regression'] }, async () => {
    for (const label of ['Address 1', 'City', 'State / Province', 'Zip Code']) {
      const original = await customerInfoPage.textbox(label).inputValue();
      await customerInfoPage.textbox(label).fill('');
      await customerInfoPage.clickSave();
      expect(await customerInfoPage.getFieldErrors(), label).toEqual([CustomerInfoLocators.requiredError(label)]);
      await customerInfoPage.textbox(label).fill(original);
      await customerInfoPage.textbox(label).blur();
      await expect(customerInfoPage.fieldErrors()).toHaveCount(0);
    }
    expect(saves).toHaveLength(0);
  });

  test('PCCI006 - Verify that saving with an invalid email should show an error and not send the save', { tag: ['@regression'] }, async () => {
    await customerInfoPage.textbox('Email Address').fill('not-an-email');
    await customerInfoPage.clickSave();
    expect(await customerInfoPage.getFieldErrors()).toEqual([CustomerInfoLocators.invalidEmailError]);
    expect(saves).toHaveLength(0);
  });

  test('PCCI007 - Verify that the vehicle Year should allow at most 4 characters and save only 4 digits', { tag: ['@regression'] }, async () => {
    test.skip(data.vehicles.length === 0, 'Customer has no vehicles');
    const year = customerInfoPage.vehicleCard(0).getByRole('textbox', { name: 'Year' });
    await year.fill('');
    await year.pressSequentially('20259');
    await expect(year).toHaveValue('2025');
    // Typed letters are kept (see Observation 3), so Save must reject them
    for (const value of ['202', '20ab']) {
      await year.fill('');
      await year.pressSequentially(value);
      await customerInfoPage.clickSave();
      expect(await customerInfoPage.getFieldErrors(), value).toEqual([CustomerInfoLocators.yearError]);
    }
    expect(saves).toHaveLength(0);
  });

  test('PCCI008 - Verify that the phone number should drop letters and format a US number', { tag: ['@regression'] }, async () => {
    const phone = customerInfoPage.customerPhone();
    await phone.fill('');
    await phone.pressSequentially('abc2222222333');
    await expect(phone).toHaveValue('(222) 222-2333');
  });

  test('PCCI009 - Verify that the phone country selector should search countries and update the dial code', { tag: ['@regression'] }, async ({ sharedPage }) => {
    expect(await customerInfoPage.getPhoneDialCode()).toBe('+1');
    const options = await customerInfoPage.searchPhoneCountry('pak');
    await expect(options).toHaveCount(1);
    await expect(options).toContainText('Pakistan');
    await options.click();
    await expect(sharedPage.getByPlaceholder(CustomerInfoLocators.countrySearchPlaceholder)).toHaveCount(0);
    expect(await customerInfoPage.getPhoneDialCode()).toBe('+92');
    await expect(customerInfoPage.phoneInput().locator(CustomerInfoLocators.countryFlag)).toHaveAttribute('alt', 'Pakistan');
  });

  test('PCCI010 - Verify that the Country and Relationship dropdowns should list the expected options', { tag: ['@regression'] }, async () => {
    expect(await customerInfoPage.getSelectOptions(customerInfoPage.root().getByRole('combobox', { name: 'Country' })))
      .toEqual(CustomerInfoLocators.countryOptions);
    test.skip(data.emergencyContacts.length === 0, 'Customer has no emergency contacts');
    expect(await customerInfoPage.getSelectOptions(customerInfoPage.contactCard(0).getByRole('combobox', { name: 'Relationship' })))
      .toEqual(CustomerInfoLocators.relationshipOptions);
  });

  test('PCCI011 - Verify that Add Contact should add empty contacts up to 5 and then be disabled', { tag: ['@regression'] }, async () => {
    const addContact = customerInfoPage.root().getByRole('button', { name: CustomerInfoLocators.addContact });
    while (await customerInfoPage.removeContactButtons().count() < CustomerInfoLocators.maxContacts) {
      await expect(addContact).toBeEnabled();
      await addContact.click();
    }
    await expect(addContact).toBeDisabled();
    expect(await customerInfoPage.getRepeatLabels('Emergency Contact')).toEqual(['Contact 1', 'Contact 2', 'Contact 3', 'Contact 4', 'Contact 5']);
    const last = customerInfoPage.contactCard(CustomerInfoLocators.maxContacts - 1);
    await expect(last.getByRole('textbox', { name: 'Full Name' })).toHaveValue('');
    await expect(last.getByRole('textbox', { name: 'Full Name' })).toHaveAttribute('aria-required', 'true');
  });

  test('PCCI012 - Verify that Add Vehicle should add empty vehicles up to 5 and then be disabled', { tag: ['@regression'] }, async () => {
    const addVehicle = customerInfoPage.root().getByRole('button', { name: CustomerInfoLocators.addVehicle });
    while (await customerInfoPage.removeVehicleButtons().count() < CustomerInfoLocators.maxVehicles) {
      await expect(addVehicle).toBeEnabled();
      await addVehicle.click();
    }
    await expect(addVehicle).toBeDisabled();
    expect(await customerInfoPage.getVehicle(CustomerInfoLocators.maxVehicles - 1)).toEqual(['', '', '', '', '']);
  });

  test('PCCI013 - Verify that saving with an empty new contact should require its Full Name and Relationship', { tag: ['@regression'] }, async () => {
    test.skip(data.emergencyContacts.length >= CustomerInfoLocators.maxContacts, 'Contact limit already reached');
    await customerInfoPage.root().getByRole('button', { name: CustomerInfoLocators.addContact }).click();
    await customerInfoPage.clickSave();
    expect(await customerInfoPage.getFieldErrors()).toEqual([
      CustomerInfoLocators.requiredError('Full Name'),
      CustomerInfoLocators.requiredError('Relationship'),
    ]);
    expect(saves).toHaveLength(0);
  });

  test('PCCI014 - Verify that removing a vehicle should take effect immediately and renumber the rest', { tag: ['@regression'] }, async ({ sharedPage }) => {
    test.skip(data.vehicles.length < 2, 'Needs at least two vehicles');
    await customerInfoPage.removeVehicleButtons().first().click();
    await expect(sharedPage.getByRole('dialog')).toHaveCount(0);
    await expect(customerInfoPage.removeVehicleButtons()).toHaveCount(data.vehicles.length - 1);
    const second = data.vehicles[1];
    expect(await customerInfoPage.getVehicle(0)).toEqual([second.make, second.model, second.color, second.licenseNumber, second.year]);
    expect(await customerInfoPage.getRepeatLabels('Vehicle Information')).toEqual(data.vehicles.slice(1).map((_, i) => `Vehicle ${i + 1}`));
  });

  test('PCCI015 - Verify that unsaved changes should be discarded on reload', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await customerInfoPage.textbox('Address 2').fill('Unsaved change');
    if (data.vehicles.length > 0) await customerInfoPage.removeVehicleButtons().first().click();
    await sharedPage.reload();
    await customerInfoPage.waitForHeading(CustomerInfoLocators.heading);
    await customerInfoPage.waitForTime(3000);
    await expect(customerInfoPage.textbox('Address 2')).toHaveValue(data.address2 ?? '');
    await expect(customerInfoPage.removeVehicleButtons()).toHaveCount(data.vehicles.length);
    expect(saves).toHaveLength(0);
  });

  test('PCCI016 - Verify that a valid save should send the form values and show a success toast', { tag: ['@sanity', '@regression'] }, async () => {
    await customerInfoPage.textbox('Address 2').fill('Suite 42');
    await customerInfoPage.clickSave();
    await expect(customerInfoPage.toast()).toContainText(CustomerInfoLocators.successToastTitle);
    await expect(customerInfoPage.toast()).toContainText(CustomerInfoLocators.successToastText);
    await expect(customerInfoPage.saveButton()).toHaveText(CustomerInfoLocators.saveButton);
    expect(saves).toHaveLength(1);
    const [body] = saves;
    expect(body).toMatchObject({
      emailAddress: data.emailAddress,
      address1: data.address1,
      address2: 'Suite 42',
      city: data.city,
      state: data.state,
      zipCode: data.zipCode,
      country: data.country,
      phoneNumber: data.phoneNumber,
    });
    expect(body.emergencyContacts.map(c => c.name)).toEqual(data.emergencyContacts.map(c => c.name));
    expect(body.vehicles.map(v => v.licenseNumber)).toEqual(data.vehicles.map(v => v.licenseNumber));
  });

  test('PCCI017 - Verify that a failed save should show the server error in an error toast', { tag: ['@regression'] }, async ({ sharedPage }) => {
    saves = await new CustomerInfoPage(sharedPage).interceptSaves('error');
    await customerInfoPage.clickSave();
    await expect(customerInfoPage.toast()).toContainText(CustomerInfoLocators.errorToastTitle);
    await expect(customerInfoPage.toast()).toContainText('Mocked server error');
    await expect(customerInfoPage.saveButton()).toHaveText(CustomerInfoLocators.saveButton);
    await expect(customerInfoPage.saveButton()).toBeEnabled();
    expect(saves).toHaveLength(1);
  });

  test('PCCI018 - Verify that the Save button should show Saving... while the save is in progress', { tag: ['@regression'] }, async ({ sharedPage }) => {
    saves = await new CustomerInfoPage(sharedPage).interceptSaves('success', 4000);
    await customerInfoPage.saveButton().click();
    await expect(customerInfoPage.saveButton()).toHaveText(CustomerInfoLocators.savingButton);
    await expect(customerInfoPage.saveButton()).toBeDisabled();
    await expect(customerInfoPage.saveButton()).toHaveText(CustomerInfoLocators.saveButton, { timeout: 10000 });
    expect(saves).toHaveLength(1);
  });

  // ── Zip Code ─────────────────────────────────────────────────────────────
  // Country only offers United States, so a valid Zip Code is taken to be a
  // US ZIP: 5 digits or ZIP+4 ("12345-6789"). Only "empty" is checked today.

  // Saves each value in turn; returns the ones the page actually sent.
  async function zipsSent(values: string[]): Promise<string[]> {
    const sent: string[] = [];
    for (const value of values) {
      saves.length = 0;
      await customerInfoPage.textbox('Zip Code').fill(value);
      await customerInfoPage.clickSave();
      if (saves.length) sent.push(value);
    }
    return sent;
  }

  test('PCCI023 - Verify that a valid US Zip Code should be saved exactly as entered', { tag: ['@regression'] }, async () => {
    for (const zip of CustomerInfoLocators.validZips) {
      saves.length = 0;
      await customerInfoPage.textbox('Zip Code').fill(zip);
      await customerInfoPage.clickSave();
      expect(await customerInfoPage.getFieldErrors(), zip).toEqual([]);
      expect(saves, zip).toHaveLength(1);
      // Kept as text: the leading zero of "01234" must survive
      expect(saves[0].zipCode, zip).toBe(zip);
    }
  });

  test('PCCI024 - Verify that spaces around a Zip Code should be trimmed before saving', { tag: ['@regression'] }, async () => {
    await customerInfoPage.textbox('Zip Code').fill('  10001  ');
    await customerInfoPage.clickSave();
    expect(saves).toHaveLength(1);
    expect(saves[0].zipCode).toBe('10001');
  });

  // Was a known bug on 2026-10-28 (spaces only blocked silently); fixed - passes 2026-11-18.
  test('PCCI025 - Verify that a Zip Code of only spaces should show the required error', { tag: ['@regression'] }, async () => {
    await customerInfoPage.textbox('Zip Code').fill('   ');
    await customerInfoPage.clickSave();
    expect(saves).toHaveLength(0);
    expect(await customerInfoPage.getFieldErrors()).toEqual([CustomerInfoLocators.requiredError('Zip Code')]);
  });

  // PCCI026-029 were known bugs on 2026-10-28 (every value accepted and sent unchanged); fixed - pass 2026-11-18.
  test('PCCI026 - Verify that a Zip Code with letters or symbols should be rejected', { tag: ['@regression'] }, async () => {
    expect(await zipsSent(CustomerInfoLocators.invalidZips.lettersAndSymbols)).toEqual([]);
  });

  test('PCCI027 - Verify that a Zip Code with the wrong number of digits should be rejected', { tag: ['@regression'] }, async () => {
    expect(await zipsSent(CustomerInfoLocators.invalidZips.wrongLength)).toEqual([]);
  });

  test('PCCI028 - Verify that a malformed ZIP+4 should be rejected', { tag: ['@regression'] }, async () => {
    expect(await zipsSent(CustomerInfoLocators.invalidZips.malformedZipPlus4)).toEqual([]);
  });

  test('PCCI029 - Verify that the Zip Code should not accept more than 10 characters', { tag: ['@regression'] }, async () => {
    const zip = customerInfoPage.textbox('Zip Code');
    await zip.fill('');
    await zip.pressSequentially('12345678901234');
    expect((await zip.inputValue()).length).toBeLessThanOrEqual(10);
  });

  // Was a known bug on 2026-10-28 (3-digit phone sent as "+1123"); fixed - passes 2026-11-18.
  test('PCCI019 - Verify that saving with an incomplete phone number should be rejected', { tag: ['@regression'] }, async () => {
    const phone = customerInfoPage.customerPhone();
    await phone.fill('');
    await phone.pressSequentially('123');
    await customerInfoPage.clickSave();
    expect(saves).toHaveLength(0);
  });
});

test('PCCI020 - Verify that the page should show the same customer information for every account', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const first = await openCustomerInfoFor(sharedPage, ACCOUNT);
  const second = await openCustomerInfoFor(sharedPage, OTHER_ACCOUNT);
  expect(second.data).toEqual(first.data);
  await expect(second.customerInfoPage.textbox('Email Address')).toHaveValue(first.data.emailAddress);
});

// Changed 2026-12-01: the URL used to open the page in All Accounts mode; it now redirects to Home.
test('PCCI021 - Verify that in All Accounts mode the sidebar link should be hidden and the URL should redirect to Home', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const landed = await dashboardPage.openUrlInAllAccountsMode(CustomerInfoLocators.url);
  expect(landed).not.toContain(CustomerInfoLocators.url);
  await expect(sharedPage.getByRole('complementary').getByRole('link', { name: CustomerInfoLocators.sidebarLink })).toHaveCount(0);
});

test('PCCI022 - Verify that an unauthenticated user should be redirected away from Customer Information', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    await freshPage.goto(`${config.customerPortalUrl}${CustomerInfoLocators.url}`, { timeout: 30000 });
    await freshPage.waitForTimeout(3000);
    expect(freshPage.url()).not.toContain(CustomerInfoLocators.url);
  } finally {
    await freshBrowser.close();
  }
});
