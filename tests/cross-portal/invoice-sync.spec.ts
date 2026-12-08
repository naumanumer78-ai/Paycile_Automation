import { Page } from '@playwright/test';
import { test, expect } from '../../fixtures/cross-portal/auth';
import { SuperAdminDashboardPage } from '../../Pages/superadmin/dashboard/DashboardPage';
import { CustomersPage, money } from '../../Pages/superadmin/customers/CustomersPage';
import { CustomersLocators as L } from '../../locators/superadmin/customers/CustomersLocators';
import { DashboardPage } from '../../Pages/client/dashboard/DashboardPage';
import { InvoicePage } from '../../Pages/client/my-invoices/InvoicePage';
import { CrossPortalTarget, resolveCrossPortalTarget } from '../../Pages/cross-portal/CrossPortalTarget';

// Cross-portal: an invoice created in the admin (superadmin) portal must reach the customer portal.
// Automated 2026-11-23.
//
// REAL WRITES: unlike the single-portal specs, nothing here is mocked. Each run creates one charge
// and one invoice for the customer that config.credentials logs in as, then voids that invoice in
// afterAll. Admin flow: Customers › account › customer › Charges › New Charge, then Invoices ›
// Generate Invoice (creates a numberless draft) › Drafts › Finalize (assigns the invoice number).
//
// The customer is resolved at run time from the customer portal's /accounts/by-customer, so the
// spec works for any client login: its first active Primary account in an org the superadmin can
// use (Automation QA Org preferred, then Nauman Umer Property). For TestCustomer@yopmail.com that
// is Nauman Umer Property › Commercial › customer "Nauman" (customerId 6).

const STAMP = Date.now();
const CHARGE = {
  description: `Cross-portal invoice check ${STAMP}`,
  unitPrice: Number((10 + (STAMP % 9000) / 100).toFixed(2)), // 10.00-99.99, varies per run
};

let target: CrossPortalTarget;
let draftId: number | undefined;   // set once the draft exists (for clean-up)
let invoice: any;                  // the finalized invoice, from the admin API

test.describe.configure({ mode: 'serial', timeout: 300_000 });

const localIsoDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const sameDay = (shown: string, iso: string) => new Date(shown).toDateString() === new Date(iso).toDateString();

// Admin portal: org › Customers › account › the target customer.
async function openTargetCustomer(adminPage: Page): Promise<CustomersPage> {
  await new SuperAdminDashboardPage(adminPage).switchToOrganization(target.orgName);
  const page = new CustomersPage(adminPage);
  const customers = await page.openAccount(target.accountName);
  expect(page.account(target.accountName).accountId, 'admin account matches the customer portal account').toBe(target.accountId);
  const customer = customers.find(c => c.customerId === target.customerId);
  expect(customer, `customer ${target.customerId} is listed under ${target.accountName}`).toBeTruthy();
  await page.openCustomer(customer!.displayName);
  return page;
}

test.beforeAll(async ({ clientPage }) => {
  target = await resolveCrossPortalTarget(clientPage);
});

// Clean-up: void the invoice this run created, but only when it holds nothing but our charge
// (Generate Invoice sweeps up every pending charge of the customer).
test.afterAll(async ({ adminPage }) => {
  if (!draftId) return;
  const page = await openTargetCustomer(adminPage);
  const invoices: any[] = await page.openTab('Invoices', `/invoices?CustomerId=${target.customerId}`);
  const ours = invoices.find(i => i.invoiceId === draftId);
  if (!ours || ours.status === 'Void') return;
  if (ours.charges.some((c: any) => c.description !== CHARGE.description)) {
    console.warn(`Not voiding invoice ${ours.invoiceNumber ?? draftId}: it also holds other pending charges`);
    return;
  }
  if (!ours.invoiceNumber) await page.workspaceButton(/Drafts/).click();
  await page.voidInvoice(ours.invoiceNumber ?? L.draftLabel(draftId));
  console.log(`Clean-up: voided invoice ${ours.invoiceNumber ?? L.draftLabel(draftId)}`);
});

test('XPINV001 - Verify that an admin can create a charge, generate a draft invoice and finalize it in the admin portal', { tag: ['@sanity', '@regression'] }, async ({ adminPage }) => {
  const page = await openTargetCustomer(adminPage);
  const id = target.customerId;

  await test.step('Create a one-off charge on the Charges tab', async () => {
    await page.openTab('Charges', `/charges?CustomerId=${id}`);
    const service = await page.createCharge({ unitPrice: CHARGE.unitPrice, date: localIsoDate(), description: CHARGE.description });
    console.log(`Charge created: ${service}, ${money(CHARGE.unitPrice)}, "${CHARGE.description}"`);
  });

  await test.step('The charge is pending on the Invoices tab, so Generate Invoice is enabled', async () => {
    const pending = page.json(`/charges?CustomerId=${id}&Status=Pending`);
    await page.openTab('Invoices', `/invoices?CustomerId=${id}`);
    expect((await pending).map((c: any) => c.description)).toContain(CHARGE.description);
    await expect(page.workspaceButton(L.generateInvoiceButton)).toBeEnabled();
  });

  await test.step('Generate Invoice creates a numberless draft holding the charge', async () => {
    const invoices = await page.generateInvoice(id);
    const draft = invoices.find(i => !i.invoiceNumber && i.charges?.some((c: any) => c.description === CHARGE.description));
    expect(draft, 'draft invoice with the new charge').toBeTruthy();
    draftId = draft.invoiceId;
    expect(draft.status).toBe('Draft');
    const row = page.rowWith(L.draftLabel(draft.invoiceId));
    await expect(row).toBeVisible();
    await expect(row).toContainText(money(draft.subtotal));
  });

  await test.step('Finalize gives the invoice a number and moves it to the Invoices view as Open / Unpaid', async () => {
    const invoices = await page.finalizeDraft(id, draftId!);
    invoice = invoices.find(i => i.invoiceId === draftId);
    expect(invoice.invoiceNumber, 'finalized invoice number').toMatch(/^\d+$/);
    console.log(`Invoice finalized: ${invoice.invoiceNumber} (id ${invoice.invoiceId}), subtotal ${money(invoice.subtotal)}`);
    expect(invoice.status).toBe('Open');
    expect(invoice.paymentStatus).toBe('Unpaid');
    const row = page.rowWith(invoice.invoiceNumber);
    await expect(row).toBeVisible();
    await expect(row).toContainText(money(invoice.subtotal));
    await expect(row).toContainText('Unpaid');
  });
});

test('XPINV002 - Verify that the invoice created in the admin portal is visible in the customer portal under My Invoices > Unpaid', { tag: ['@sanity', '@regression'] }, async ({ clientPage }) => {
  const dashboard = new DashboardPage(clientPage);
  const invoices = new InvoicePage(clientPage);

  await dashboard.openDashboard();
  await dashboard.selectAllAccounts();
  await dashboard.selectAccount(target.clientTitle);
  await invoices.navigateToMyInvoices();
  await invoices.openUnpaidTab();
  await invoices.searchInvoices(invoice.invoiceNumber);

  await expect(invoices.invoiceRows()).toHaveCount(1);
  const row = invoices.invoiceRows().first();
  expect(await invoices.getInvoiceNumber(row)).toBe(invoice.invoiceNumber);

  // Cells: expand | # number | Invoice Date | Due Date | Subtotal | Balance | Status | actions
  const cells = (await row.locator('td').allInnerTexts()).map(t => t.trim());
  expect(sameDay(cells[2], invoice.invoiceDateUtc), `invoice date "${cells[2]}"`).toBe(true);
  expect(sameDay(cells[3], invoice.dueDateUtc), `due date "${cells[3]}"`).toBe(true);
  expect(invoices.parseAmount(cells[4])).toBe(invoice.subtotal);
  expect(invoices.parseAmount(cells[5])).toBe(invoice.balanceDue);
  await expect(row).toContainText('Unpaid');
  await expect(row.getByRole('button', { name: 'Pay Now' })).toBeVisible();

  const detail = await invoices.expandRow(row);
  await expect(detail).toContainText(CHARGE.description);
  await expect(detail).toContainText(money(CHARGE.unitPrice));
});
