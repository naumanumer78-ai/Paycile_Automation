// Creates past-due, unpaid invoices for one customer in Automation QA Org (dev).
//   OVERDUE_EMAIL=<customer email>  OVERDUE_MODE=create (REAL writes). Skipped otherwise, untagged.
//   OVERDUE_DAYS=1,7,20  optional: one invoice per number of days overdue (default: DEFAULT_PLAN below).
// Due dates are counted back from today; re-running on the same day creates no duplicates.
import { test, expect } from '../../../fixtures/superadmin/auth';
import { PortalApi } from '../../../Pages/superadmin/test-data/PortalApi';
import config from '../../../config';

const EMAIL = (process.env.OVERDUE_EMAIL ?? '').toLowerCase();
test.skip(process.env.OVERDUE_MODE !== 'create' || !EMAIL, 'set OVERDUE_MODE=create and OVERDUE_EMAIL');
test.setTimeout(5 * 60 * 1000);

const CONTAINER_ACCOUNT = 134; // Automation QA Org
const INCOME_ACCOUNT = 173;    // Deposit Acc
const ACCOUNT_SERVICE = 113;   // Delivery
const NET_DAYS = 30;
const DEFAULT_PLAN = [
  { daysOverdue: 3, amount: 120.00 },
  { daysOverdue: 15, amount: 245.50 },
  { daysOverdue: 45, amount: 89.99 },
  { daysOverdue: 75, amount: 310.00 },
  { daysOverdue: 100, amount: 175.25 },
];
const PLAN = process.env.OVERDUE_DAYS
  ? process.env.OVERDUE_DAYS.split(',').map(Number).map(d => ({ daysOverdue: d, amount: 50 + ((d * 3725) % 40000) / 100 }))
  : DEFAULT_PLAN;
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

test('Overdue invoices', async ({ sharedPage }) => {
  const api = await PortalApi.fromPage(sharedPage);
  const org = (await api.get<any[]>('tenants/organizations')).find(o => o.organizationName === config.superadminOrgs.writableOrg)!;
  api.orgId = org.organizationId;
  const matches = (await api.get<any[]>('customers')).filter(x => x.primaryEmail?.toLowerCase() === EMAIL);
  expect(matches, `customers with email ${EMAIL}`).toHaveLength(1);
  const customerId = matches[0].customerId;
  const svc = (await api.get<any[]>(`accounts/${INCOME_ACCOUNT}/services`)).find(s => s.accountServiceId === ACCOUNT_SERVICE);
  expect(svc, 'Delivery service').toBeTruthy();

  for (const p of PLAN) {
    const dueDate = daysAgo(p.daysOverdue);
    const invoiceDate = daysAgo(p.daysOverdue + NET_DAYS);
    const description = `Overdue test invoice - due ${dueDate}`;
    const findCharge = async () => (await api.get<any[]>('charges', { CustomerId: customerId }))
      .find(x => x.description === description && x.status !== 'Voided' && x.status !== 'Reversed');

    let charge = await findCharge();
    if (!charge) {
      await api.post('charges', { accountServiceId: ACCOUNT_SERVICE, customerId, quantity: 1, unitPrice: p.amount, description, chargeDateUtc: `${invoiceDate}T00:00:00.000Z` });
      charge = await findCharge();
    }
    if (!charge.invoiceId) {
      await api.post('invoices', { accountId: CONTAINER_ACCOUNT, customerId, chargeIds: [charge.chargeId], asOfUtc: `${invoiceDate}T23:59:59.999Z` });
      charge = await findCharge();
    }
    let inv = await api.get<any>(`invoices/${charge.invoiceId}`);
    if (!inv.invoiceNumber) {
      await api.patch(`invoices/${inv.invoiceId}/finalize`, { invoiceDateUtc: `${invoiceDate}T00:00:00.000Z`, dueDateUtc: `${dueDate}T00:00:00.000Z`, netDays: NET_DAYS });
      inv = await api.get<any>(`invoices/${inv.invoiceId}`);
    }
    console.log('RESULT', JSON.stringify({ id: inv.invoiceId, number: inv.invoiceNumber, status: inv.status, payment: inv.paymentStatus, invoiceDate: inv.invoiceDateUtc, due: inv.dueDateUtc, balance: inv.balanceDue, charges: inv.charges?.length }));
    expect(inv.dueDateUtc.slice(0, 10)).toBe(dueDate);
    expect(inv.subtotal).toBe(p.amount); // not balanceDue: the customer may pay while this runs
  }
  const unpaid = (await api.get<any[]>('invoices', { CustomerId: customerId })).filter(i => i.balanceDue > 0);
  console.log('ALL UNPAID', unpaid.map(i => `${i.invoiceNumber} due ${i.dueDateUtc?.slice(0, 10)} ${i.balanceDue} ${i.status}`).join(' | '));
});
