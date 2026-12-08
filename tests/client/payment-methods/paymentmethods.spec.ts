import { chromium, Page } from '@playwright/test';
import { test, expect } from '../../../fixtures/client/auth';
import { DashboardPage } from '../../../Pages/client/dashboard/DashboardPage';
import { PaymentMethodsPage, SavedPaymentMethod, PartnerFee } from '../../../Pages/client/payment-methods/PaymentMethodsPage';
import { PaymentMethodsLocators } from '../../../locators/client/payment-methods/PaymentMethodsLocators';
import config from '../../../config';

// The customer's own account, with several saved methods.
const ACCOUNT = 'child residential · TestCustomer@yopmail.com';
// A linked account with no saved methods.
const EMPTY_ACCOUNT = 'Smoke Testing';

const HOSTED_FORM_DOWN = 'Deluxe hosted form does not load (hostedform2.deluxe.com) - see PCPM013';

// The sidebar link needs a specific account, and the selected account is
// sticky, so every test resets to All Accounts and re-selects one.
async function openPaymentMethodsFor(sharedPage: Page, account: string) {
  const dashboardPage = new DashboardPage(sharedPage);
  const paymentPage = new PaymentMethodsPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await dashboardPage.selectAccount(account);
  const methods = await paymentPage.navigateToPaymentMethods();
  return { paymentPage, methods };
}

const label = (m: SavedPaymentMethod) => `${m.brand} ${PaymentMethodsLocators.maskPrefix}${m.last4}`;

const formatFee = (fee: PartnerFee) => fee.feeType === 'Percentage'
  ? `${fee.feeAmount}% of total`
  : `$${fee.feeAmount.toFixed(2)} per transaction`;

test.describe('Payment Methods - list', () => {
  let paymentPage: PaymentMethodsPage;
  let methods: SavedPaymentMethod[];

  test.beforeEach(async ({ sharedPage }) => {
    ({ paymentPage, methods } = await openPaymentMethodsFor(sharedPage, ACCOUNT));
  });

  test('PCPM001 - Verify that the Payment Methods page should load from the sidebar after selecting an account', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
    expect(sharedPage.url()).toContain(PaymentMethodsLocators.paymentMethodsUrl);
    await expect(sharedPage.getByRole('heading', { name: PaymentMethodsLocators.heading, level: 2 })).toBeVisible();
    await expect(paymentPage.panel()).toContainText(PaymentMethodsLocators.subtitle);
    await expect(paymentPage.addButton()).toBeVisible();
  });

  test('PCPM002 - Verify that the table should list every saved payment method with its type, masked number and expiry', { tag: ['@sanity', '@regression'] }, async () => {
    test.skip(methods.length === 0, 'Account has no saved payment methods');
    expect(await paymentPage.getColumnHeaders()).toEqual(PaymentMethodsLocators.tableColumns);
    expect(await paymentPage.getRows()).toEqual(methods.map(m => [
      m.brand,
      `${PaymentMethodsLocators.maskPrefix}${m.last4}`,
      m.expiry ?? PaymentMethodsLocators.noExpiry,
    ]));
  });

  test('PCPM003 - Verify that the default method should show the Default badge and its Remove should be disabled with a tooltip', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const defaults = methods.filter(m => m.isDefault);
    test.skip(defaults.length === 0, 'Account has no default payment method');
    expect(defaults).toHaveLength(1);
    await expect(paymentPage.defaultRows()).toHaveCount(1);
    const row = paymentPage.row(defaults[0]);
    await expect(row).toContainText(PaymentMethodsLocators.defaultIndicator);
    await expect(row.getByRole('button', { name: PaymentMethodsLocators.setDefaultButton })).toHaveCount(0);
    await expect(row.getByRole('button', { name: PaymentMethodsLocators.removeCardButton })).toBeDisabled();
    await row.locator('.mat-mdc-tooltip-trigger').hover();
    await expect(sharedPage.locator(PaymentMethodsLocators.tooltip).filter({ hasText: PaymentMethodsLocators.removeDefaultTooltip })).toBeVisible();
  });

  test('PCPM004 - Verify that every non-default method should offer Set Default and an enabled Remove', { tag: ['@regression'] }, async () => {
    const others = methods.filter(m => !m.isDefault);
    test.skip(others.length === 0, 'Account has only one payment method');
    for (const m of others) {
      const row = paymentPage.row(m);
      await expect(row.getByRole('button', { name: PaymentMethodsLocators.setDefaultButton }), label(m)).toBeEnabled();
      await expect(row.getByRole('button', { name: PaymentMethodsLocators.removeCardButton }), label(m)).toBeEnabled();
      await expect(row.locator(PaymentMethodsLocators.defaultBadge), label(m)).toHaveCount(0);
    }
  });

  test('PCPM005 - Verify that Set Default should move the Default badge to the chosen method', { tag: ['@sanity', '@regression'] }, async () => {
    const original = methods.find(m => m.isDefault);
    const target = methods.find(m => !m.isDefault);
    test.skip(!original || !target, 'Needs a default and a non-default method');
    try {
      await paymentPage.setDefault(target!);
      await expect(paymentPage.defaultRows()).toHaveCount(1);
      await expect(paymentPage.row(target!)).toContainText(PaymentMethodsLocators.defaultIndicator);
      await expect(paymentPage.row(target!).getByRole('button', { name: PaymentMethodsLocators.removeCardButton })).toBeDisabled();
      // The previous default can now be removed
      await expect(paymentPage.row(original!).getByRole('button', { name: PaymentMethodsLocators.removeCardButton })).toBeEnabled();
      const reloaded = await paymentPage.reloadAndGetMethods();
      expect(reloaded.find(m => m.isDefault)?.customerPaymentMethodId).toBe(target!.customerPaymentMethodId);
    } finally {
      // Put the original default back
      await paymentPage.setDefault(original!);
    }
    await expect(paymentPage.row(original!)).toContainText(PaymentMethodsLocators.defaultIndicator);
  });

  test('PCPM006 - Verify that cancelling or closing the Remove confirmation should keep the method', { tag: ['@regression'] }, async () => {
    const target = methods.find(m => !m.isDefault);
    test.skip(!target, 'Needs a non-default method');
    const deletes = await paymentPage.interceptRemoves();
    try {
      await paymentPage.clickRemove(target!);
      await expect(paymentPage.removeModal()).toContainText(PaymentMethodsLocators.removeModalTitle);
      await expect(paymentPage.removeModal()).toContainText(PaymentMethodsLocators.removeModalMessage(label(target!)));
      await paymentPage.removeModal().getByRole('button', { name: PaymentMethodsLocators.modalCancel }).click();
      await expect(paymentPage.removeModal()).toHaveCount(0);

      await paymentPage.clickRemove(target!);
      await paymentPage.removeModal().getByRole('button', { name: PaymentMethodsLocators.modalClose }).click();
      await expect(paymentPage.removeModal()).toHaveCount(0);

      await expect(paymentPage.rows()).toHaveCount(methods.length);
      expect(deletes).toHaveLength(0);
    } finally {
      await paymentPage.stopInterceptingRemoves();
    }
  });

  // The DELETE is mocked: a removed method can't be re-added while the hosted
  // form is down. PCPM020-023 cover a real remove of a method they added.
  test('PCPM007 - Verify that confirming Remove should send the delete for that method', { tag: ['@regression'] }, async () => {
    const target = methods.find(m => !m.isDefault);
    test.skip(!target, 'Needs a non-default method');
    const deletes = await paymentPage.interceptRemoves();
    try {
      await paymentPage.clickRemove(target!);
      await paymentPage.confirmRemove();
      expect(deletes).toHaveLength(1);
      expect(deletes[0]).toContain(`${PaymentMethodsLocators.paymentMethodsApi}/${target!.customerPaymentMethodId}?`);
    } finally {
      await paymentPage.stopInterceptingRemoves();
    }
  });

  test('PCPM008 - Verify that Add New Payment Method should open the add view and Back should return to the list', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
    await paymentPage.clickAddCardButton();
    await expect(paymentPage.addButton()).toHaveCount(0);
    await expect(sharedPage.getByRole('heading', { name: PaymentMethodsLocators.feesTitle })).toBeVisible();
    await expect(sharedPage.locator(PaymentMethodsLocators.hostedFormIframe)).toHaveAttribute('src', PaymentMethodsLocators.hostedFormUrl);
    await paymentPage.clickBack();
    await expect(paymentPage.rows()).toHaveCount(methods.length);
  });

  test('PCPM009 - Verify that the Platform Fees panel should show the fees configured for the account', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const fees = await paymentPage.clickAddCardButton();
    await expect(sharedPage.getByText(PaymentMethodsLocators.feesSubtitle)).toBeVisible();
    await expect(sharedPage.locator(PaymentMethodsLocators.feeAuthorization)).toHaveText(PaymentMethodsLocators.feeAuthorizationText);
    const shown = await paymentPage.getFeeItems();
    for (const fee of fees) {
      expect(shown[fee.feeLabel], fee.feeLabel).toBe(formatFee(fee));
    }
  });
});

test('PCPM010 - Verify that an account with no saved methods should show the empty message and no table', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { paymentPage, methods } = await openPaymentMethodsFor(sharedPage, EMPTY_ACCOUNT);
  test.skip(methods.length > 0, `${EMPTY_ACCOUNT} now has saved payment methods`);
  await expect(paymentPage.panel()).toContainText(PaymentMethodsLocators.emptyText);
  await expect(paymentPage.panel().getByRole('table')).toHaveCount(0);
  await expect(paymentPage.addButton()).toBeVisible();
});

// Changed 2026-12-01: the URL used to open an empty page in All Accounts mode; it now redirects to Home.
test('PCPM011 - Verify that in All Accounts mode the sidebar link should be hidden and the URL should redirect to Home', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const landed = await dashboardPage.openUrlInAllAccountsMode(PaymentMethodsLocators.paymentMethodsUrl);
  expect(landed).not.toContain(PaymentMethodsLocators.paymentMethodsUrl);
  await expect(sharedPage.getByRole('complementary').getByRole('link', { name: PaymentMethodsLocators.sidebarLink })).toHaveCount(0);
  await expect(sharedPage.getByRole('button', { name: PaymentMethodsLocators.addCardButton })).toHaveCount(0);
});

test('PCPM012 - Verify that an unauthenticated user should be redirected away from Payment Methods', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    await freshPage.goto(`${config.customerPortalUrl}${PaymentMethodsLocators.paymentMethodsUrl}`, { timeout: 30000 });
    await freshPage.waitForTimeout(3000);
    expect(freshPage.url()).not.toContain(PaymentMethodsLocators.paymentMethodsUrl);
  } finally {
    await freshBrowser.close();
  }
});

// Was a known environment bug on 2026-10-28 (q-hostedform.deluxe.com did not resolve). The form now
// loads from hostedform2.deluxe.com - passes 2026-11-18, test.fail removed.
test('PCPM013 - Verify that the Deluxe hosted card form should load in the add view', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { paymentPage } = await openPaymentMethodsFor(sharedPage, ACCOUNT);
  await paymentPage.clickAddCardButton();
  expect(await paymentPage.isHostedFormAvailable()).toBe(true);
});

// ── Hosted form flows ──────────────────────────────────────────────────────
// Skipped automatically while the hosted form is unreachable. Billing step re-verified 2026-11-18:
// same fields, the save button is now "Continue", and Cancel goes back to the card step.

// Known environment bug (2026-11-18): saving any method fails server-side with 501 "No payment
// gateway adapter is registered for provider code 'Deluxe QA'." (error toast, nothing saved).
const SAVE_501 = "Known bug: POST payment-methods returns 501 - no gateway adapter for provider 'Deluxe QA'";
test.describe('Payment Methods - add (Deluxe hosted form)', () => {
  // Checked once per run: each check costs ~30 s when the form is down.
  let hostedFormAvailable: boolean | undefined;
  let paymentPage: PaymentMethodsPage;
  let methods: SavedPaymentMethod[];

  test.beforeEach(async ({ sharedPage }) => {
    test.skip(hostedFormAvailable === false, HOSTED_FORM_DOWN);
    ({ paymentPage, methods } = await openPaymentMethodsFor(sharedPage, ACCOUNT));
    await paymentPage.clickAddCardButton();
    hostedFormAvailable = await paymentPage.isHostedFormAvailable();
    test.skip(!hostedFormAvailable, HOSTED_FORM_DOWN);
  });

  // Removes whatever the test added, so the account is left as it was.
  async function removeAddedMethods() {
    const after = await paymentPage.reloadAndGetMethods();
    for (const m of after.filter(a => !methods.some(b => b.customerPaymentMethodId === a.customerPaymentMethodId))) {
      await paymentPage.clickRemove(m);
      await paymentPage.confirmRemove();
    }
  }

  // An expiry no saved card uses, so the new row can be told apart.
  const unusedExpiry = () => ['07/31', '08/32', '09/33', '10/34'].find(e => !methods.some(m => m.expiry === e))!;
  // Account number whose last 4 no saved method uses.
  const unusedAccountNumber = () => {
    let last4: string;
    do { last4 = String(Math.floor(1000 + Math.random() * 9000)); } while (methods.some(m => m.last4 === last4));
    return `123456${last4}`;
  };

  test('PCPM014 - Verify that submitting the empty card form should show all three field errors', { tag: ['@regression'] }, async () => {
    await paymentPage.clickNext();
    for (const error of [PaymentMethodsLocators.cardNumberError, PaymentMethodsLocators.expiryDateError, PaymentMethodsLocators.cvvError]) {
      await expect(paymentPage.hostedFormError(error), error).toBeVisible();
    }
  });

  test('PCPM015 - Verify that an invalid card number should be rejected', { tag: ['@regression'] }, async () => {
    await paymentPage.enterCard(config.card.invalidCardNumber, config.card.validExpiryDate, config.card.validCvv);
    await paymentPage.clickNext();
    await expect(paymentPage.hostedFormError(PaymentMethodsLocators.cardNumberError)).toBeVisible();
  });

  test('PCPM016 - Verify that an expired expiry date should be rejected', { tag: ['@regression'] }, async () => {
    await paymentPage.enterCard(config.card.validCardNumber, config.card.invalidExpiryDate, config.card.validCvv);
    await paymentPage.clickNext();
    await expect(paymentPage.hostedFormError(PaymentMethodsLocators.expiryDateError)).toBeVisible();
  });

  test('PCPM017 - Verify that an invalid CVV2 should be rejected', { tag: ['@regression'] }, async () => {
    await paymentPage.enterCard(config.card.validCardNumber, config.card.validExpiryDate, config.card.invalidCvv);
    await paymentPage.clickNext();
    await expect(paymentPage.hostedFormError(PaymentMethodsLocators.cvvError)).toBeVisible();
  });

  test('PCPM018 - Verify that the billing form should require First Name and enable Save once all fields are filled', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await paymentPage.enterCard(config.card.validCardNumber, unusedExpiry(), config.card.validCvv);
    await paymentPage.clickNext();
    await paymentPage.waitForBillingForm();
    await expect(paymentPage.saveButton()).toBeDisabled();
    await sharedPage.locator(PaymentMethodsLocators.firstNameInput).click();
    await sharedPage.locator(PaymentMethodsLocators.lastNameInput).click();
    await expect(sharedPage.locator(PaymentMethodsLocators.firstNameRequiredError)).toBeVisible();
    await paymentPage.fillAllRequiredAddressFields();
    await expect(paymentPage.saveButton()).toBeEnabled();
  });

  test('PCPM019 - Verify that Cancel on the billing form should return to the card step and Back to the list without saving', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await paymentPage.enterCard(config.card.validCardNumber, unusedExpiry(), config.card.validCvv);
    await paymentPage.clickNext();
    await paymentPage.waitForBillingForm();
    await paymentPage.clickCancelButton();
    try {
      // Since 2026-11-18 Cancel returns to the card step (hosted form); Back then returns to the list.
      await expect(sharedPage.locator(PaymentMethodsLocators.hostedFormIframe)).toBeVisible();
      await expect(sharedPage.locator(PaymentMethodsLocators.firstNameInput)).toHaveCount(0);
      await paymentPage.clickBack();
      await expect(paymentPage.addButton()).toBeVisible();
      expect(await paymentPage.reloadAndGetMethods()).toHaveLength(methods.length);
    } finally {
      await removeAddedMethods();
    }
  });

  for (const [id, brand, cardNumber] of [
    ['PCPM020', 'Mastercard', config.card.validCardNumber],
    ['PCPM021', 'Visa', config.card.visaCardNumber],
  ] as const) {
    test(`${id} - Verify that a ${brand} card should be saved, listed and then removed`, { tag: ['@regression'] }, async () => {
      test.fail(true, SAVE_501);
      const expiry = unusedExpiry();
      try {
        await paymentPage.enterCard(cardNumber, expiry, config.card.validCvv);
        await paymentPage.clickNext();
        await paymentPage.waitForBillingForm();
        await paymentPage.fillAllRequiredAddressFields();
        const after = await paymentPage.saveBillingForm();
        const added = after.find(m => m.last4 === cardNumber.slice(-4) && m.expiry === expiry);
        expect(added, 'new card in the API list').toBeDefined();
        expect(added!.brand).toBe(brand);
        await expect(paymentPage.row(added!)).toBeVisible();

        // Real remove of the card this test added
        await paymentPage.clickRemove(added!);
        await paymentPage.confirmRemove();
        await expect(paymentPage.row(added!)).toHaveCount(0);
      } finally {
        await removeAddedMethods();
      }
    });
  }

  for (const [id, accountType] of [['PCPM022', 'checking'], ['PCPM023', 'saving']] as const) {
    test(`${id} - Verify that a US bank account (${accountType}) should be saved, listed and then removed`, { tag: ['@regression'] }, async () => {
      test.fail(true, SAVE_501);
      const accountNumber = unusedAccountNumber();
      try {
        await paymentPage.fillBankAccountForm(accountNumber, accountType);
        await paymentPage.clickNext();
        await paymentPage.waitForBillingForm();
        await paymentPage.fillAllRequiredAddressFields();
        const after = await paymentPage.saveBillingForm();
        const added = after.find(m => m.isAch && m.last4 === accountNumber.slice(-4));
        expect(added, 'new bank account in the API list').toBeDefined();
        await expect(paymentPage.row(added!)).toBeVisible();
        await expect(paymentPage.row(added!).getByRole('cell').nth(2)).toHaveText(PaymentMethodsLocators.noExpiry);

        await paymentPage.clickRemove(added!);
        await paymentPage.confirmRemove();
        await expect(paymentPage.row(added!)).toHaveCount(0);
      } finally {
        await removeAddedMethods();
      }
    });
  }
});
