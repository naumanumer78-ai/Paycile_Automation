import { chromium, Page } from '@playwright/test';
import { test, expect } from '../../../fixtures/client/auth';
import { DashboardPage } from '../../../Pages/client/dashboard/DashboardPage';
import { PaymentDeductionPage, PaymentSchedule } from '../../../Pages/client/auto-payment/PaymentDeductionPage';
import { PaymentDeductionLocators } from '../../../locators/client/auto-payment/PaymentDeductionLocators';
import config from '../../../config';

// The customer's own account; it has no autopay schedule.
const ACCOUNT = 'child residential · TestCustomer@yopmail.com';

// ── Dates ──────────────────────────────────────────────────────────────────
function daysFromToday(days: number): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}
// As typed into / shown by the date fields: M/D/YYYY
const typed = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Noon UTC stays on the same calendar day in every timezone
const apiDate = (d: Date) => `${isoDay(d)}T12:00:00Z`;
// As shown on the dashboard card: "Nov 1, 2026"
const shown = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// The sidebar link needs a specific account, and the selected account is
// sticky, so every test resets to All Accounts and re-selects it.
async function openAutoPayment(sharedPage: Page) {
  const dashboardPage = new DashboardPage(sharedPage);
  const autoPaymentPage = new PaymentDeductionPage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await dashboardPage.selectAccount(ACCOUNT);
  return { autoPaymentPage, ...(await autoPaymentPage.navigateToAutoPayment()) };
}

test.describe('Auto Payment - no saved schedule', () => {
  let autoPaymentPage: PaymentDeductionPage;
  let status: number;
  let accountId: number;
  let customerId: number;
  // Bodies of every save the page sent. Saves are always mocked - see mockSchedule.
  let saves: PaymentSchedule[];

  test.beforeEach(async ({ sharedPage }) => {
    saves = await new PaymentDeductionPage(sharedPage).mockSchedule();
    ({ autoPaymentPage, status, accountId, customerId } = await openAutoPayment(sharedPage));
    test.skip(status !== 404, `${ACCOUNT} now has a saved autopay schedule`);
  });

  // A fresh page object, not autoPaymentPage: when beforeEach fails, autoPaymentPage is unset
  // (TypeError hiding the real error) and the schedule mock must still be removed from sharedPage.
  test.afterEach(async ({ sharedPage }) => {
    await new PaymentDeductionPage(sharedPage).stopMockingSchedule();
  });

  test('PCPD001 - Verify that the Auto Payment page should load from the sidebar after selecting an account', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
    expect(sharedPage.url()).toContain(PaymentDeductionLocators.paymentDeductionUrl);
    await expect(autoPaymentPage.root().getByRole('heading', { name: PaymentDeductionLocators.heading, level: 3 })).toBeVisible();
    await expect(autoPaymentPage.root()).toContainText(PaymentDeductionLocators.subtitle);
    await expect(autoPaymentPage.root().getByRole('heading', { name: PaymentDeductionLocators.featureTitle, level: 4 })).toBeVisible();
    await expect(autoPaymentPage.root()).toContainText(PaymentDeductionLocators.featureText);
    await expect(autoPaymentPage.root().getByRole('heading', { name: PaymentDeductionLocators.howItWorksTitle, level: 5 })).toBeVisible();
    await expect(autoPaymentPage.root()).toContainText(PaymentDeductionLocators.howItWorksText);
  });

  test('PCPD002 - Verify that without a saved schedule autopay should be off with the dates and Save disabled', { tag: ['@regression'] }, async () => {
    await expect(autoPaymentPage.toggle()).not.toBeChecked();
    await expect(autoPaymentPage.toggleLabel()).toHaveText(PaymentDeductionLocators.disabledLabel);
    for (const field of [autoPaymentPage.startDate(), autoPaymentPage.endDate()]) {
      await expect(field).toBeDisabled();
      await expect(field).toHaveValue('');
    }
    await expect(autoPaymentPage.saveButton()).toBeDisabled();
  });

  test('PCPD003 - Verify that switching autopay on should enable the dates and Save, and switching it off should reset them', { tag: ['@sanity', '@regression'] }, async () => {
    await autoPaymentPage.enableAutoPayment();
    await expect(autoPaymentPage.toggleLabel()).toHaveText(PaymentDeductionLocators.enabledLabel);
    await expect(autoPaymentPage.startDate()).toBeEnabled();
    await expect(autoPaymentPage.endDate()).toBeEnabled();
    await expect(autoPaymentPage.saveButton()).toBeEnabled();

    await autoPaymentPage.enterStartDate(typed(daysFromToday(3)));
    await autoPaymentPage.toggle().uncheck();
    await expect(autoPaymentPage.toggleLabel()).toHaveText(PaymentDeductionLocators.disabledLabel);
    await expect(autoPaymentPage.startDate()).toBeDisabled();
    await expect(autoPaymentPage.startDate()).toHaveValue('');
    await expect(autoPaymentPage.saveButton()).toBeDisabled();
    expect(saves).toHaveLength(0);
  });

  test('PCPD004 - Verify that the Start Date calendar should block past days and fill the field with the picked day', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await autoPaymentPage.enableAutoPayment();
    await expect(autoPaymentPage.startDate()).toHaveAttribute('min', isoDay(daysFromToday(0)));
    const calendar = await autoPaymentPage.openStartCalendar();
    const today = daysFromToday(0);
    // Every earlier day of the current month is disabled
    const disabled = (await calendar.locator(PaymentDeductionLocators.calendarDisabledCell).allInnerTexts()).map(t => Number(t.trim()));
    expect(disabled).toEqual(Array.from({ length: today.getDate() - 1 }, (_, i) => i + 1));
    await calendar.locator(PaymentDeductionLocators.calendarToday).click();
    await expect(sharedPage.locator(PaymentDeductionLocators.calendar)).toHaveCount(0);
    await expect(autoPaymentPage.startDate()).toHaveValue(typed(today));
  });

  test('PCPD005 - Verify that saving without a Start Date should show a validation toast and not save', { tag: ['@sanity', '@regression'] }, async () => {
    await autoPaymentPage.enableAutoPayment();
    await autoPaymentPage.clickSave();
    await expect(autoPaymentPage.toast()).toContainText(PaymentDeductionLocators.validationTitle);
    await expect(autoPaymentPage.toast()).toContainText(PaymentDeductionLocators.startDateRequired);
    expect(saves).toHaveLength(0);
  });

  test('PCPD006 - Verify that saving with an End Date before the Start Date should show a validation toast and not save', { tag: ['@regression'] }, async () => {
    await autoPaymentPage.enableAutoPayment();
    await autoPaymentPage.enterStartDate(typed(daysFromToday(10)));
    await autoPaymentPage.enterEndDate(typed(daysFromToday(5)));
    await autoPaymentPage.clickSave();
    await expect(autoPaymentPage.toast()).toContainText(PaymentDeductionLocators.validationTitle);
    await expect(autoPaymentPage.toast()).toContainText(PaymentDeductionLocators.endBeforeStart);
    expect(saves).toHaveLength(0);
  });

  test('PCPD007 - Verify that saving with only a Start Date should send the schedule and show a success toast', { tag: ['@sanity', '@regression'] }, async () => {
    const start = daysFromToday(1);
    await autoPaymentPage.enableAutoPayment();
    await autoPaymentPage.enterStartDate(typed(start));
    await autoPaymentPage.clickSave();
    await expect(autoPaymentPage.toast()).toContainText(PaymentDeductionLocators.successTitle);
    await expect(autoPaymentPage.toast()).toContainText(PaymentDeductionLocators.savedText);
    expect(saves).toHaveLength(1);
    expect(saves[0]).toMatchObject({ accountId, customerId, endDate: null, isEnable: true });
    expect(saves[0].startDate.slice(0, 10)).toBe(isoDay(start));
  });

  test('PCPD008 - Verify that saving with a Start Date and an End Date should send both dates', { tag: ['@regression'] }, async () => {
    const start = daysFromToday(1);
    const end = daysFromToday(30);
    await autoPaymentPage.enableAutoPayment();
    await autoPaymentPage.enterStartDate(typed(start));
    await autoPaymentPage.enterEndDate(typed(end));
    await autoPaymentPage.clickSave();
    await expect(autoPaymentPage.toast()).toContainText(PaymentDeductionLocators.savedText);
    expect(saves).toHaveLength(1);
    expect(saves[0]).toMatchObject({ accountId, customerId, isEnable: true });
    expect(saves[0].startDate.slice(0, 10)).toBe(isoDay(start));
    expect(saves[0].endDate?.slice(0, 10)).toBe(isoDay(end));
  });

  test('PCPD009 - Verify that a failed save should show the server error in an error toast', { tag: ['@regression'] }, async ({ sharedPage }) => {
    saves = await new PaymentDeductionPage(sharedPage).mockSchedule({ save: 'error' });
    await autoPaymentPage.enableAutoPayment();
    await autoPaymentPage.enterStartDate(typed(daysFromToday(1)));
    await autoPaymentPage.clickSave();
    await expect(autoPaymentPage.toast()).toContainText(PaymentDeductionLocators.errorTitle);
    await expect(autoPaymentPage.toast()).toContainText('Mocked server error');
    expect(saves).toHaveLength(1);
  });

  // Known bug (2026-10-28): typed past dates bypass the calendar's min and are saved.
  test('PCPD010 - Verify that a Start Date in the past should be rejected', { tag: ['@regression'] }, async () => {
    test.fail();
    await autoPaymentPage.enableAutoPayment();
    await autoPaymentPage.enterStartDate(typed(daysFromToday(-30)));
    await autoPaymentPage.clickSave();
    expect(saves).toHaveLength(0);
  });

  // Known bug (2026-10-28): the End Date minimum is converted through UTC, so
  // east of UTC it is one day before the Start Date. Can't show up at UTC or west of it.
  test('PCPD011 - Verify that the End Date minimum should be the Start Date', { tag: ['@regression'] }, async () => {
    test.fail(new Date().getTimezoneOffset() < 0, 'End Date min is one day early east of UTC');
    const start = daysFromToday(10);
    await autoPaymentPage.enableAutoPayment();
    await autoPaymentPage.enterStartDate(typed(start));
    await expect(autoPaymentPage.endDate()).toHaveAttribute('min', isoDay(start));
  });
});

test.describe('Auto Payment - saved schedule (mocked)', () => {
  const start = daysFromToday(5);
  const end = daysFromToday(60);
  const schedule = (isEnable: boolean): PaymentSchedule =>
    ({ accountId: 0, customerId: 0, startDate: apiDate(start), endDate: apiDate(end), isEnable });

  test('PCPD012 - Verify that a saved enabled schedule should load with autopay on and its dates filled', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const autoPaymentPage = new PaymentDeductionPage(sharedPage);
    await autoPaymentPage.mockSchedule({ existing: schedule(true) });
    try {
      await openAutoPayment(sharedPage);
      await expect(autoPaymentPage.toggle()).toBeChecked();
      await expect(autoPaymentPage.toggleLabel()).toHaveText(PaymentDeductionLocators.enabledLabel);
      await expect(autoPaymentPage.startDate()).toHaveValue(typed(start));
      await expect(autoPaymentPage.endDate()).toHaveValue(typed(end));
      await expect(autoPaymentPage.startDate()).toBeEnabled();
    } finally {
      await autoPaymentPage.stopMockingSchedule();
    }
  });

  test('PCPD013 - Verify that a saved disabled schedule should load with autopay off and its dates read-only', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const autoPaymentPage = new PaymentDeductionPage(sharedPage);
    await autoPaymentPage.mockSchedule({ existing: schedule(false) });
    try {
      await openAutoPayment(sharedPage);
      await expect(autoPaymentPage.toggle()).not.toBeChecked();
      await expect(autoPaymentPage.toggleLabel()).toHaveText(PaymentDeductionLocators.disabledLabel);
      await expect(autoPaymentPage.startDate()).toHaveValue(typed(start));
      await expect(autoPaymentPage.startDate()).toBeDisabled();
      await expect(autoPaymentPage.saveButton()).toBeDisabled();
    } finally {
      await autoPaymentPage.stopMockingSchedule();
    }
  });

  test('PCPD014 - Verify that the dashboard should show the saved schedule dates', { tag: ['@regression'] }, async ({ sharedPage }) => {
    const autoPaymentPage = new PaymentDeductionPage(sharedPage);
    const dashboardPage = new DashboardPage(sharedPage);
    await autoPaymentPage.mockSchedule({ existing: schedule(true) });
    try {
      await dashboardPage.openDashboard();
      await dashboardPage.selectAllAccounts();
      await dashboardPage.selectAccount(ACCOUNT);
      const card = autoPaymentPage.dashboardAutopayCard();
      await expect(card).toContainText(/Start Date/i);
      await expect(card).toContainText(shown(start));
      await expect(card).toContainText(/End Date/i);
      await expect(card).toContainText(shown(end));
    } finally {
      await autoPaymentPage.stopMockingSchedule();
    }
  });

  // Known bug (2026-10-28): with autopay on, switching it off disables Save,
  // so the change can never be saved.
  test('PCPD015 - Verify that switching off a saved schedule should save it as disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
    test.fail();
    const autoPaymentPage = new PaymentDeductionPage(sharedPage);
    const saves = await autoPaymentPage.mockSchedule({ existing: schedule(true) });
    try {
      await openAutoPayment(sharedPage);
      await autoPaymentPage.toggle().uncheck();
      await expect(autoPaymentPage.saveButton()).toBeEnabled({ timeout: 5000 });
      await autoPaymentPage.clickSave();
      expect(saves).toHaveLength(1);
      expect(saves[0].isEnable).toBe(false);
    } finally {
      await autoPaymentPage.stopMockingSchedule();
    }
  });

  // Known bug (2026-10-28): the dashboard's Disable Autopay sends nothing and changes nothing.
  test('PCPD016 - Verify that Disable Autopay on the dashboard should turn autopay off', { tag: ['@regression'] }, async ({ sharedPage }) => {
    test.fail();
    const autoPaymentPage = new PaymentDeductionPage(sharedPage);
    const dashboardPage = new DashboardPage(sharedPage);
    const writes: string[] = [];
    const onRequest = (r: import('@playwright/test').Request) => { if (r.method() !== 'GET' && r.url().includes('portal-api')) writes.push(r.url()); };
    await autoPaymentPage.mockSchedule({ existing: schedule(true) });
    try {
      await dashboardPage.openDashboard();
      await dashboardPage.selectAllAccounts();
      await dashboardPage.selectAccount(ACCOUNT);
      sharedPage.on('request', onRequest);
      await sharedPage.getByRole('button', { name: PaymentDeductionLocators.dashboardDisableAutopay }).click();
      await sharedPage.waitForTimeout(3000);
      expect(writes.length + await sharedPage.getByRole('dialog').count()).toBeGreaterThan(0);
    } finally {
      sharedPage.off('request', onRequest);
      await autoPaymentPage.stopMockingSchedule();
    }
  });
});

// Changed 2026-12-01: the URL used to open the full form in All Accounts mode (Observation 4, where
// Save then asked for an account); it now redirects to Home, which resolves that observation.
test('PCPD017 - Verify that in All Accounts mode the sidebar link should be hidden and the URL should redirect to Home', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const dashboardPage = new DashboardPage(sharedPage);
  const autoPaymentPage = new PaymentDeductionPage(sharedPage);
  const saves = await autoPaymentPage.mockSchedule();
  try {
    const landed = await dashboardPage.openUrlInAllAccountsMode(PaymentDeductionLocators.paymentDeductionUrl);
    expect(landed).not.toContain(PaymentDeductionLocators.paymentDeductionUrl);
    await expect(sharedPage.getByRole('complementary').getByRole('link', { name: PaymentDeductionLocators.sidebarLink })).toHaveCount(0);
    expect(saves).toHaveLength(0);
  } finally {
    await autoPaymentPage.stopMockingSchedule();
  }
});

test('PCPD018 - Verify that an unauthenticated user should be redirected away from Auto Payment', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    await freshPage.goto(`${config.customerPortalUrl}${PaymentDeductionLocators.paymentDeductionUrl}`, { timeout: 30000 });
    await freshPage.waitForTimeout(3000);
    expect(freshPage.url()).not.toContain(PaymentDeductionLocators.paymentDeductionUrl);
  } finally {
    await freshBrowser.close();
  }
});
