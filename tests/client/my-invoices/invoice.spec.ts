import { chromium } from '@playwright/test';
import { test, expect } from '../../../fixtures/client/auth';
import { LoginPage } from '../../../Pages/client/LoginPage';
import { DashboardPage } from '../../../Pages/client/dashboard/DashboardPage';
import { InvoicePage } from '../../../Pages/client/my-invoices/InvoicePage';
import { PaymentMethodsPage } from '../../../Pages/client/payment-methods/PaymentMethodsPage';
import { PaymentMethodsLocators } from '../../../locators/client/payment-methods/PaymentMethodsLocators';
import { InvoiceLocators } from '../../../locators/client/my-invoices/InvoiceLocators';
import { DashboardLocators } from '../../../locators/client/dashboard/DashboardLocators';
import config from '../../../config';

const BASE_URL = config.customerPortalUrl;
// Linked account (owned by smokeproperty@yopmail.com) with both unpaid and paid invoices.
const INVOICE_ACCOUNT = 'Smoke Testing';
// The customer's own account with no invoices at all. (Was "Oak Hill" until it was
// removed from this customer on dev on 2026-10-26.)
const EMPTY_ACCOUNT = 'child residential · TestCustomer@yopmail.com';

// My Invoices only exists in the sidebar once a specific account is selected, and the
// selected account is sticky across navigation, so every test resets to All Accounts
// and re-selects the account it needs.
async function openMyInvoicesFor(sharedPage: import('@playwright/test').Page, account: string) {
  const dashboardPage = new DashboardPage(sharedPage);
  const invoicePage = new InvoicePage(sharedPage);
  await dashboardPage.openDashboard();
  await dashboardPage.selectAllAccounts();
  await dashboardPage.selectAccount(account);
  await invoicePage.navigateToMyInvoices();
  await invoicePage.resetInvoiceFilters();
  return invoicePage;
}

function toInputDate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${mm}/${dd}/${date.getFullYear()}`;
}

test.describe('My Invoices list', () => {
  let invoicePage: InvoicePage;

  test.beforeEach(async ({ sharedPage }) => {
    invoicePage = await openMyInvoicesFor(sharedPage, INVOICE_ACCOUNT);
  });

  test('PCINV001 - Verify that the My Invoices page should load from the sidebar after selecting an account', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
    expect(sharedPage.url()).toContain(InvoiceLocators.myInvoicesUrl);
    await expect(sharedPage.getByRole('heading', { name: InvoiceLocators.invoicesHeading, level: 1 })).toBeVisible();
    await invoicePage.waitForText(InvoiceLocators.myInvoicesSubtitle);
  });

  test('PCINV002 - Verify that the Unpaid tab should be selected by default and both tabs should show a count', { tag: ['@regression'] }, async () => {
    await expect(invoicePage.unpaidTab()).toHaveClass(/active/);
    expect(await invoicePage.getTabCount(invoicePage.unpaidTab())).toBeGreaterThanOrEqual(0);
    expect(await invoicePage.getTabCount(invoicePage.paidTab())).toBeGreaterThanOrEqual(0);
    expect(await invoicePage.getSearchPlaceholder()).toBe(InvoiceLocators.unpaidSearchPlaceholder);
  });

  test('PCINV003 - Verify that the Unpaid tab should display the Invoice #, Invoice Date, Due Date, Subtotal, Balance and Status columns', { tag: ['@regression'] }, async () => {
    test.skip((await invoicePage.getTabCount(invoicePage.unpaidTab())) === 0, 'No unpaid invoices on the test account');
    await invoicePage.verifyColumns(InvoiceLocators.unpaidColumns);
  });

  test('PCINV004 - Verify that the Unpaid tab count should match the number of unpaid invoices listed', { tag: ['@regression'] }, async () => {
    const count = await invoicePage.getTabCount(invoicePage.unpaidTab());
    test.skip(count === 0, 'No unpaid invoices on the test account');
    expect(await invoicePage.getShowingTotal()).toBe(count);
    expect(await invoicePage.invoiceRows().count()).toBe(Math.min(count, 10));
  });

  test('PCINV005 - Verify that every unpaid invoice should show the Unpaid status with Pay Now and PDF buttons', { tag: ['@sanity', '@regression'] }, async () => {
    const rows = await invoicePage.invoiceRows().all();
    test.skip(rows.length === 0, 'No unpaid invoices on the test account');
    for (const row of rows) {
      await expect(row).toContainText('Unpaid');
      await expect(row.getByRole('button', { name: 'Pay Now' })).toBeVisible();
      await expect(row.getByRole('button', { name: InvoiceLocators.pdfButton })).toBeVisible();
    }
  });

  test('PCINV006 - Verify that the Paid tab should display the Paid column and switch the search placeholder', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    expect(await invoicePage.getSearchPlaceholder()).toBe(InvoiceLocators.paidSearchPlaceholder);
    test.skip((await invoicePage.getTabCount(invoicePage.paidTab())) === 0, 'No paid invoices on the test account');
    await invoicePage.verifyColumns(InvoiceLocators.paidColumns);
  });

  test('PCINV007 - Verify that every paid invoice should show the Paid status with a PDF button and no Pay Now button', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    const rows = await invoicePage.invoiceRows().all();
    test.skip(rows.length === 0, 'No paid invoices on the test account');
    for (const row of rows) {
      await expect(row.locator('td').nth(6)).toHaveText('Paid');
      await expect(row.getByRole('button', { name: 'Pay Now' })).toHaveCount(0);
      await expect(row.getByRole('button', { name: InvoiceLocators.pdfButton })).toBeVisible();
    }
  });

  test('PCINV008 - Verify that the Paid tab count should match the total number of paid invoices', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    const count = await invoicePage.getTabCount(invoicePage.paidTab());
    test.skip(count === 0, 'No paid invoices on the test account');
    expect(await invoicePage.getShowingTotal()).toBe(count);
  });

  test('PCINV009 - Verify that expanding an invoice should show its charges with a total equal to the invoice subtotal', { tag: ['@sanity', '@regression'] }, async () => {
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) === 0, 'No unpaid invoices on the test account');
    const firstRow = rows.first();
    const subtotal = (await firstRow.locator('td').nth(4).innerText()).trim();
    const detail = await invoicePage.expandRow(firstRow);
    for (const column of InvoiceLocators.chargesColumns) {
      await expect(detail.getByText(column, { exact: true }).first()).toBeVisible();
    }
    await expect(detail.getByRole('row').filter({ hasText: InvoiceLocators.invoiceTotalLabel })).toContainText(subtotal);
  });

  test('PCINV010 - Verify that searching by invoice number should show only the matching invoice', { tag: ['@sanity', '@regression'] }, async () => {
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) === 0, 'No unpaid invoices on the test account');
    const invoiceNumber = await invoicePage.getInvoiceNumber(rows.last());
    await invoicePage.searchInvoices(invoiceNumber);
    expect(await invoicePage.getInvoiceNumbers()).toEqual([invoiceNumber]);
    expect(await invoicePage.getTabCount(invoicePage.unpaidTab())).toBe(1);
  });

  test('PCINV011 - Verify that searching with no match should show an empty list and zero counts', { tag: ['@regression'] }, async () => {
    await invoicePage.searchInvoices('nomatch999');
    await expect(invoicePage.invoiceRows()).toHaveCount(0);
    expect(await invoicePage.getTabCount(invoicePage.unpaidTab())).toBe(0);
    expect(await invoicePage.getTabCount(invoicePage.paidTab())).toBe(0);
    await invoicePage.waitForText(InvoiceLocators.noUnpaidInvoicesText);
  });

  test('PCINV012 - Verify that the Start Date filter should hide invoices dated before it', { tag: ['@sanity', '@regression'] }, async () => {
    await invoicePage.openPaidTab();
    const dates = await invoicePage.getInvoiceDates();
    test.skip(dates.length < 2, 'Need at least two paid invoices to filter');
    const latest = new Date(Math.max(...dates.map(d => d.getTime())));
    await invoicePage.setStartDate(toInputDate(latest));
    const filtered = await invoicePage.getInvoiceDates();
    expect(filtered.length).toBeGreaterThan(0);
    for (const date of filtered) {
      expect(date.getTime()).toBeGreaterThanOrEqual(latest.getTime());
    }
  });

  test('PCINV013 - Verify that the End Date filter should hide invoices dated after it', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    const dates = await invoicePage.getInvoiceDates();
    test.skip(dates.length < 2, 'Need at least two paid invoices to filter');
    const earliest = new Date(Math.min(...dates.map(d => d.getTime())));
    await invoicePage.setEndDate(toInputDate(earliest));
    const filtered = await invoicePage.getInvoiceDates();
    expect(filtered.length).toBeGreaterThan(0);
    for (const date of filtered) {
      expect(date.getTime()).toBeLessThanOrEqual(earliest.getTime());
    }
  });

  test('PCINV014 - Verify that changing the page size to 5 should paginate the paid invoices', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    const total = await invoicePage.getTabCount(invoicePage.paidTab());
    test.skip(total <= 5, 'Need more than five paid invoices to paginate');
    await invoicePage.setPageSize('5');
    await expect(invoicePage.invoiceRows()).toHaveCount(5);
    await expect(invoicePage.paginationButton(InvoiceLocators.previousPageButton)).toBeDisabled();
    const firstPage = await invoicePage.getInvoiceNumbers();

    await invoicePage.paginationButton(InvoiceLocators.nextPageButton).click();
    await invoicePage.waitForTime(1500);
    const secondPage = await invoicePage.getInvoiceNumbers();
    expect(secondPage.length).toBe(Math.min(total - 5, 5));
    expect(secondPage.filter(n => firstPage.includes(n))).toEqual([]);
  });

  test('PCINV015 - Verify that clicking PDF should download the invoice as a PDF file', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) === 0, 'No unpaid invoices on the test account');
    const invoiceNumber = await invoicePage.getInvoiceNumber(rows.first());
    const [download] = await Promise.all([
      sharedPage.waitForEvent('download'),
      rows.first().getByRole('button', { name: InvoiceLocators.pdfButton }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(`Invoice-${invoiceNumber}.pdf`);
  });

  test('PCINV016 - Verify that clicking Pay Now should open the Pay Invoice page and Back should return to My Invoices', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) === 0, 'No unpaid invoices on the test account');
    const invoiceNumber = await invoicePage.getInvoiceNumber(rows.first());
    await rows.first().getByRole('button', { name: 'Pay Now' }).click();
    await invoicePage.waitingForURL(`**${InvoiceLocators.payInvoiceUrl}**`);
    await invoicePage.waitForHeading(InvoiceLocators.payInvoiceHeading);
    const payInvoiceHeader = sharedPage.getByRole('banner')
      .filter({ has: sharedPage.getByRole('heading', { name: InvoiceLocators.payInvoiceHeading }) });
    await expect(payInvoiceHeader.getByText(`Invoice #${invoiceNumber}`, { exact: true })).toBeVisible();

    await invoicePage.clickOnButtonstrict(InvoiceLocators.payInvoiceBackButton);
    await invoicePage.waitingForURL(`**${InvoiceLocators.myInvoicesUrl}**`);
    await invoicePage.waitForHeading(InvoiceLocators.invoicesHeading);
  });
});

test.describe('My Invoices list - filters, paging and data checks', () => {
  let invoicePage: InvoicePage;

  test.beforeEach(async ({ sharedPage }) => {
    invoicePage = await openMyInvoicesFor(sharedPage, INVOICE_ACCOUNT);
  });

  // ── Deep links and ordering ────────────────────────────────────────────

  test('PCINV022 - Verify that opening My Invoices with invoiceType=past should open the Paid tab', { tag: ['@regression'] }, async () => {
    await invoicePage.openMyInvoicesByUrl('past');
    await expect(invoicePage.paidTab()).toHaveClass(/active/);
    expect(await invoicePage.getSearchPlaceholder()).toBe(InvoiceLocators.paidSearchPlaceholder);
  });

  test('PCINV023 - Verify that opening My Invoices with invoiceType=current should open the Unpaid tab', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    await invoicePage.openMyInvoicesByUrl('current');
    await expect(invoicePage.unpaidTab()).toHaveClass(/active/);
    expect(await invoicePage.getSearchPlaceholder()).toBe(InvoiceLocators.unpaidSearchPlaceholder);
  });

  test('PCINV024 - Verify that invoices should be listed newest invoice number first on both tabs', { tag: ['@regression'] }, async () => {
    await invoicePage.setPageSize('20');
    for (const openTab of [() => invoicePage.openUnpaidTab(), () => invoicePage.openPaidTab()]) {
      await openTab();
      const numbers = (await invoicePage.getInvoiceNumbers()).map(Number);
      expect(numbers).toEqual([...numbers].sort((a, b) => b - a));
    }
  });

  // ── Search ─────────────────────────────────────────────────────────────

  test('PCINV025 - Verify that searching by part of an invoice number should find the invoice', { tag: ['@regression'] }, async () => {
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) === 0, 'No unpaid invoices on the test account');
    const invoiceNumber = await invoicePage.getInvoiceNumber(rows.first());
    const partial = String(Number(invoiceNumber));   // "000020" -> "20"
    await invoicePage.searchInvoices(partial);
    const found = await invoicePage.getInvoiceNumbers();
    expect(found).toContain(invoiceNumber);
    for (const number of found) {
      expect(number).toContain(partial);
    }
  });

  test('PCINV026 - Verify that searching by customer name should be case-insensitive', { tag: ['@regression'] }, async () => {
    const rows = invoicePage.invoiceRows();
    const count = await rows.count();
    test.skip(count === 0, 'No unpaid invoices on the test account');
    // Second line of the Invoice # cell is the customer name, e.g. "Smoke testing"
    const customer = (await rows.first().locator('td').nth(1).innerText()).split('\n').pop()!.trim();
    await invoicePage.searchInvoices(customer.toUpperCase());
    await expect(invoicePage.invoiceRows()).toHaveCount(count);
    await invoicePage.searchInvoices(customer.toLowerCase());
    await expect(invoicePage.invoiceRows()).toHaveCount(count);
  });

  test('PCINV027 - Verify that leading and trailing spaces in the search should be ignored', { tag: ['@regression'] }, async () => {
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) === 0, 'No unpaid invoices on the test account');
    const invoiceNumber = await invoicePage.getInvoiceNumber(rows.first());
    await invoicePage.searchInvoices(`   ${invoiceNumber}   `);
    expect(await invoicePage.getInvoiceNumbers()).toEqual([invoiceNumber]);
  });

  test('PCINV028 - Verify that the search text should stay applied when switching between tabs', { tag: ['@regression'] }, async () => {
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) === 0, 'No unpaid invoices on the test account');
    const invoiceNumber = await invoicePage.getInvoiceNumber(rows.first());
    await invoicePage.searchInvoices(invoiceNumber);
    await invoicePage.openPaidTab();
    await expect(invoicePage.invoiceSearchBox()).toHaveValue(invoiceNumber);
    for (const number of await invoicePage.getInvoiceNumbers()) {
      expect(number).toContain(invoiceNumber);
    }
    await invoicePage.openUnpaidTab();
    expect(await invoicePage.getInvoiceNumbers()).toEqual([invoiceNumber]);
  });

  // ── Date filters ───────────────────────────────────────────────────────

  test('PCINV029 - Verify that the same Start and End Date should include invoices from that day only', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    await invoicePage.setPageSize('20');
    const dates = await invoicePage.getInvoiceDates();
    test.skip(dates.length === 0, 'No paid invoices on the test account');
    const day = dates[dates.length - 1];
    const expected = dates.filter(d => d.getTime() === day.getTime()).length;
    await invoicePage.setStartDate(toInputDate(day));
    await invoicePage.setEndDate(toInputDate(day));
    const filtered = await invoicePage.getInvoiceDates();
    expect(filtered.length).toBe(expected);
    for (const date of filtered) {
      expect(date.getTime()).toBe(day.getTime());
    }
  });

  // Until 2026-11-17 a Start Date after the End Date could be typed (and returned nothing);
  // the datepickers now cap the End calendar at the Start Date instead.
  test('PCINV030 - Verify that the End Date calendar should not allow a day before the Start Date', { tag: ['@regression'] }, async ({ sharedPage }) => {
    // The 1st of the current month: the End calendar opens on the current month, so a fixed date
    // (it was 11/01/2026) stops being on screen once the month rolls over.
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const mm = String(first.getMonth() + 1).padStart(2, '0');
    const dayLabel = first.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    await invoicePage.setStartDate(`${mm}/01/${first.getFullYear()}`);
    await invoicePage.openCalendar(invoicePage.endDateInput());
    await expect(sharedPage.getByRole('button', { name: dayLabel, exact: true })).not.toHaveAttribute('aria-disabled', 'true');
    await expect(sharedPage.getByRole('button', { name: 'Previous month' })).toHaveAttribute('aria-disabled', 'true');
    // Close the picker by picking an allowed day so the next test starts clean.
    await sharedPage.getByRole('button', { name: dayLabel, exact: true }).click();
    await expect(invoicePage.endDateInput()).toHaveValue(`${first.getMonth() + 1}/1/${first.getFullYear()}`);
  });

  test('PCINV031 - Verify that a Start Date in the future should return no invoices', { tag: ['@regression'] }, async () => {
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    await invoicePage.setStartDate(toInputDate(nextYear));
    await expect(invoicePage.invoiceRows()).toHaveCount(0);
    expect(await invoicePage.getTabCount(invoicePage.unpaidTab())).toBe(0);
    expect(await invoicePage.getTabCount(invoicePage.paidTab())).toBe(0);
    await invoicePage.waitForText(InvoiceLocators.noUnpaidInvoicesText);
  });

  // Since 2026-11-17 the date inputs are read-only (calendar only), so free text can't be typed.
  test('PCINV032 - Verify that typing into the Start Date field should be blocked and not filter the list', { tag: ['@regression'] }, async () => {
    const unpaid = await invoicePage.getTabCount(invoicePage.unpaidTab());
    const paid = await invoicePage.getTabCount(invoicePage.paidTab());
    await expect(invoicePage.startDateInput()).toHaveAttribute('readonly', /.*/);
    await expect(invoicePage.startDateInput()).not.toBeEditable();
    await expect(invoicePage.startDateInput()).toHaveValue('');
    expect(await invoicePage.getTabCount(invoicePage.unpaidTab())).toBe(unpaid);
    expect(await invoicePage.getTabCount(invoicePage.paidTab())).toBe(paid);
  });

  test('PCINV033 - Verify that picking a Start Date from the calendar should fill the field and filter the list', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    const dates = await invoicePage.getInvoiceDates();
    test.skip(dates.length === 0, 'No paid invoices on the test account');
    const latest = new Date(Math.max(...dates.map(d => d.getTime())));
    await invoicePage.pickStartDateFromCalendar(latest);
    // The picker writes M/D/YYYY without zero-padding (e.g. "10/6/2026"), so compare dates.
    expect(new Date(await invoicePage.getStartDateValue()).getTime()).toBe(latest.getTime());
    for (const date of await invoicePage.getInvoiceDates()) {
      expect(date.getTime()).toBeGreaterThanOrEqual(latest.getTime());
    }
  });

  // ── Expand rows ────────────────────────────────────────────────────────

  test('PCINV034 - Verify that expanding a second invoice should collapse the first one', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) < 2, 'Need at least two paid invoices');
    await invoicePage.expandRow(rows.nth(0));
    await invoicePage.expandRow(rows.nth(1));
    await expect(invoicePage.invoiceChargesRows()).toHaveCount(1);
    await expect(rows.nth(1).locator('xpath=following-sibling::tr[1]')).toContainText(InvoiceLocators.invoiceChargesTitle);
  });

  test('PCINV035 - Verify that clicking the expand arrow again should collapse the invoice charges', { tag: ['@regression'] }, async () => {
    const rows = invoicePage.invoiceRows();
    test.skip((await rows.count()) === 0, 'No unpaid invoices on the test account');
    await invoicePage.expandRow(rows.first());
    await rows.first().locator(InvoiceLocators.expandRowButton).click();
    await expect(invoicePage.invoiceChargesRows()).toHaveCount(0);
  });

  // ── Pagination ─────────────────────────────────────────────────────────

  test('PCINV036 - Verify that Last page should show the final invoices and disable Next and Last', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await invoicePage.openPaidTab();
    const total = await invoicePage.getTabCount(invoicePage.paidTab());
    test.skip(total <= 5, 'Need more than five paid invoices to paginate');
    await invoicePage.setPageSize('5');
    await invoicePage.paginationButton('Last page').click();
    await invoicePage.waitForTime(1500);
    const lastPage = Math.ceil(total / 5);
    await expect(invoicePage.invoiceRows()).toHaveCount(total - (lastPage - 1) * 5);
    await expect(invoicePage.paginationButton(InvoiceLocators.nextPageButton)).toBeDisabled();
    await expect(invoicePage.paginationButton('Last page')).toBeDisabled();
    await expect(invoicePage.paginationButton(`Page ${lastPage}`)).toHaveAttribute('aria-current', 'page');
    await expect(sharedPage.getByText(new RegExp(`Showing\\s+${(lastPage - 1) * 5 + 1}\\s+to\\s+${total}\\s+of\\s+${total}`))).toBeVisible();
  });

  test('PCINV037 - Verify that First page should return to the first page of invoices', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    test.skip((await invoicePage.getTabCount(invoicePage.paidTab())) <= 5, 'Need more than five paid invoices to paginate');
    await invoicePage.setPageSize('5');
    const firstPage = await invoicePage.getInvoiceNumbers();
    await invoicePage.paginationButton('Last page').click();
    await invoicePage.waitForTime(1500);
    await invoicePage.paginationButton('First page').click();
    await invoicePage.waitForTime(1500);
    expect(await invoicePage.getInvoiceNumbers()).toEqual(firstPage);
    await expect(invoicePage.paginationButton(InvoiceLocators.previousPageButton)).toBeDisabled();
    await expect(invoicePage.paginationButton('Page 1')).toHaveAttribute('aria-current', 'page');
  });

  test('PCINV038 - Verify that clicking a page number should open that page', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    test.skip((await invoicePage.getTabCount(invoicePage.paidTab())) <= 5, 'Need more than five paid invoices to paginate');
    await invoicePage.setPageSize('5');
    const firstPage = await invoicePage.getInvoiceNumbers();
    await invoicePage.paginationButton('Page 2').click();
    await invoicePage.waitForTime(1500);
    await expect(invoicePage.paginationButton('Page 2')).toHaveAttribute('aria-current', 'page');
    const secondPage = await invoicePage.getInvoiceNumbers();
    expect(secondPage.length).toBeGreaterThan(0);
    expect(secondPage.filter(n => firstPage.includes(n))).toEqual([]);
  });

  test('PCINV039 - Verify that switching tabs should go back to page 1 and keep the page size', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    test.skip((await invoicePage.getTabCount(invoicePage.paidTab())) <= 5, 'Need more than five paid invoices to paginate');
    await invoicePage.setPageSize('5');
    const firstPage = await invoicePage.getInvoiceNumbers();
    await invoicePage.paginationButton('Page 2').click();
    await invoicePage.waitForTime(1500);
    await invoicePage.openUnpaidTab();
    await invoicePage.openPaidTab();
    expect(await invoicePage.getInvoiceNumbers()).toEqual(firstPage);
    await expect(invoicePage.invoiceRows()).toHaveCount(5);
  });

  test('PCINV040 - Verify that pagination should be hidden when all invoices fit on one page', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await invoicePage.openPaidTab();
    const total = await invoicePage.getTabCount(invoicePage.paidTab());
    test.skip(total === 0 || total > 20, 'Needs between 1 and 20 paid invoices');
    await invoicePage.setPageSize('20');
    await expect(invoicePage.invoiceRows()).toHaveCount(total);
    await expect(sharedPage.getByRole('navigation', { name: InvoiceLocators.paginationNav })).toBeHidden();
  });

  // ── Data consistency ───────────────────────────────────────────────────

  test('PCINV041 - Verify that every invoice should have a Due Date on or after its Invoice Date', { tag: ['@regression'] }, async () => {
    await invoicePage.setPageSize('20');
    for (const openTab of [() => invoicePage.openUnpaidTab(), () => invoicePage.openPaidTab()]) {
      await openTab();
      const invoiceDates = await invoicePage.getColumnTexts(3);
      const dueDates = await invoicePage.getColumnTexts(4);
      invoiceDates.forEach((invoiceDate, i) => {
        expect(new Date(dueDates[i]).getTime(), `row ${i + 1}`).toBeGreaterThanOrEqual(new Date(invoiceDate).getTime());
      });
    }
  });

  test('PCINV042 - Verify that every paid invoice should have a Paid amount equal to its Subtotal', { tag: ['@regression'] }, async () => {
    await invoicePage.openPaidTab();
    await invoicePage.setPageSize('20');
    const subtotals = await invoicePage.getColumnTexts(5);
    const paid = await invoicePage.getColumnTexts(6);
    test.skip(subtotals.length === 0, 'No paid invoices on the test account');
    expect(paid).toEqual(subtotals);
  });

  test('PCINV043 - Verify that every unpaid invoice should have a Balance greater than zero and not above its Subtotal', { tag: ['@regression'] }, async () => {
    const subtotals = await invoicePage.getColumnTexts(5);
    const balances = await invoicePage.getColumnTexts(6);
    test.skip(subtotals.length === 0, 'No unpaid invoices on the test account');
    balances.forEach((balance, i) => {
      const amount = invoicePage.parseAmount(balance);
      expect(amount, `row ${i + 1} balance`).toBeGreaterThan(0);
      expect(amount, `row ${i + 1} balance`).toBeLessThanOrEqual(invoicePage.parseAmount(subtotals[i]));
    });
  });

  test('PCINV044 - Verify that the dashboard Make a Payment section should list the same unpaid invoices and amounts as the Unpaid tab', { tag: ['@regression'] }, async ({ sharedPage }) => {
    await invoicePage.setPageSize('20');
    const numbers = await invoicePage.getInvoiceNumbers();
    const balances = await invoicePage.getColumnTexts(6);
    const unpaid = numbers.map((n, i) => [n, balances[i]]);

    const dashboardPage = new DashboardPage(sharedPage);
    await dashboardPage.clickOnLinkButton(DashboardLocators.dashboardNavLink);
    await dashboardPage.waitForHeading(DashboardLocators.makePaymentSection);
    await dashboardPage.waitForTime(2000);
    expect(await dashboardPage.getSelectedAccountLabel()).toBe(INVOICE_ACCOUNT);
    expect(await dashboardPage.getMakePaymentInvoices()).toEqual(unpaid);
  });
});

test('PCINV017 - Verify that an account with no invoices should show zero counts and the empty state', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const invoicePage = await openMyInvoicesFor(sharedPage, EMPTY_ACCOUNT);
  expect(await invoicePage.getTabCount(invoicePage.unpaidTab())).toBe(0);
  expect(await invoicePage.getTabCount(invoicePage.paidTab())).toBe(0);
  await invoicePage.waitForText(InvoiceLocators.noUnpaidInvoicesText);
  await expect(invoicePage.invoiceRows()).toHaveCount(0);
});

test('PCINV018 - Verify that an unauthenticated user should be redirected away from the My Invoices page when accessing it directly', { tag: ['@regression'] }, async () => {
  const freshBrowser = await chromium.launch({ headless: true });
  const freshPage = await freshBrowser.newPage();
  try {
    await freshPage.goto(`${BASE_URL}${InvoiceLocators.myInvoicesUrl}`, { timeout: 30000 });
    await freshPage.waitForTimeout(3000);
    expect(freshPage.url()).not.toContain(InvoiceLocators.myInvoicesUrl);
  } finally {
    await freshBrowser.close();
  }
});

// ── Payment flow (pre-redesign) ───────────────────────────────────────────
// These make real payments through the old invoice-detail flow and old sidebar links.
// Pay Now now opens a 3-step "Pay Invoice" wizard (/accounts/pay-rent), and Payment
// Methods is account-scoped, so they need rewriting against the new flow before
// they can run again. On hold as of 2026-10-26: payments can't be made on dev right
// now for environment reasons, so the rewrite waits until that is fixed.

test.fixme('PCINV019 - Verify that a user can make a payment for an available unpaid invoice from the My Invoices page', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const loginPage = new LoginPage(sharedPage);
  const invoicePage = new InvoicePage(sharedPage);

  await loginPage.clickOnLinkButton('My Invoices');
  await loginPage.waitForTime(2000);

  const isCurrentInvoices = await invoicePage.isCurrentInvoicesFilterActive();
  console.log(`Current Invoices filter active: ${isCurrentInvoices}`);

  const hasView = await invoicePage.hasViewButton();
  if (!hasView) {
    console.log('No View button found on My Invoices page. Payment flow skipped.');
    return;
  }

  await invoicePage.clickViewOnFirstInvoice();

  const hasPayNow = await invoicePage.hasPayNowButton();
  if (hasPayNow) {
    await invoicePage.clickPayNowButton();
    await invoicePage.verifyPaymentSuccess();
  } else {
    await invoicePage.makePayment();
  }
});

test.fixme('PCINV020 - Verify that a payment should not succeed when using an expired/declined card (e.g., 4000000000000069)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const loginPage = new LoginPage(sharedPage);
  const paymentPage = new PaymentMethodsPage(sharedPage);
  const invoicePage = new InvoicePage(sharedPage);

  // The invoice "Pay Now" flow charges whichever payment method is set as
  // Default, so the declined card must be saved and made Default first.
  await loginPage.clickOnLinkButton('Dashboard');
  await loginPage.clickOnLinkButton('Payment Methods');
  await loginPage.waitForTime(2000);
  await paymentPage.waitForLocator(PaymentMethodsLocators.cardListTable);
  const alreadySaved = await paymentPage.isCardSaved(config.card.expiredCardNumber);
  if (!alreadySaved) {
    await paymentPage.addValidCard(config.card.expiredCardNumber);
    await paymentPage.verifyCardSavedSuccessfully(config.card.expiredCardNumber);
  }
  await paymentPage.setCardAsDefault(config.card.expiredCardNumber);

  await loginPage.clickOnLinkButton('Dashboard');
  await loginPage.clickOnLinkButton('My Invoices');
  await loginPage.waitForTime(2000);

  const hasView = await invoicePage.hasViewButton();
  if (!hasView) {
    console.log('No unpaid invoice available. Declined payment flow skipped.');
    return;
  }

  await invoicePage.clickViewOnFirstInvoice();

  const hasPayNow = await invoicePage.hasPayNowButton();
  if (hasPayNow) {
    await invoicePage.clickPayNowButton();
  } else {
    await invoicePage.enterCardNumber(config.card.expiredCardNumber);
    await invoicePage.enterExpiryDate(config.card.validExpiryDate);
    await invoicePage.enterCvv(config.card.validCvv);
    await invoicePage.clickNext();
    await invoicePage.confirmPayment();
  }

  await invoicePage.verifyPaymentFailure();
});

test.fixme('PCINV021 - Verify that the default payment method can be changed back to a valid card', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const loginPage = new LoginPage(sharedPage);
  const paymentPage = new PaymentMethodsPage(sharedPage);

  await loginPage.clickOnLinkButton('Dashboard');
  await loginPage.clickOnLinkButton('Payment Methods');
  await loginPage.waitForTime(2000);
  await paymentPage.waitForLocator(PaymentMethodsLocators.cardListTable);

  const alreadySaved = await paymentPage.isCardSaved(config.card.validCardNumber);
  if (!alreadySaved) {
    await paymentPage.addValidCard(config.card.validCardNumber);
    await paymentPage.verifyCardSavedSuccessfully(config.card.validCardNumber);
  }
  await paymentPage.setCardAsDefault(config.card.validCardNumber);

  const defaultRow = sharedPage.locator(
    `//table[contains(@class,"payment-methods-table")]//tr[contains(.,"${config.card.validCardNumber.slice(-4)}")]`
  );
  await expect(defaultRow).toContainText(/Default/i);
});
