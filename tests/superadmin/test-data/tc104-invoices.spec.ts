// One-off (2026-11-27, batch 2 2026-12-01): invoices for testcustomer104@yopmail.com in Automation QA Org, all past due.
// TC104_MODE=discover (read-only) | create (REAL writes). Skipped otherwise.
import { test } from '../../../fixtures/superadmin/auth';
import { PortalApi } from '../../../Pages/superadmin/test-data/PortalApi';
import config from '../../../config';

const MODE = process.env.TC104_MODE;
const EMAIL = 'testcustomer104@yopmail.com';
test.skip(!MODE, 'set TC104_MODE');
test.setTimeout(5 * 60 * 1000);

test('TC104', async ({ sharedPage }) => {
  const api = await PortalApi.fromPage(sharedPage);
  const orgs = await api.get<any[]>('tenants/organizations');
  const org = orgs.find(o => o.organizationName === config.superadminOrgs.writableOrg)!;
  api.orgId = org.organizationId;
  console.log('ORG', org.organizationId, org.organizationName, api.base);
  const custs = await api.get<any[]>('customers');
  const c = custs.find(x => x.primaryEmail?.toLowerCase() === EMAIL);
  console.log('CUSTOMER', JSON.stringify(c));
  if (!c) { console.log('ALL', custs.map(x => `${x.customerId} ${x.displayName} ${x.primaryEmail}`).join('\n')); return; }
  const links = await api.get<any[]>(`customers/${c.customerId}/customer-accounts`);
  console.log('LINKS', JSON.stringify(links));
  for (const l of links) {
    const svcs = await api.get<any>(`accounts/${l.accountId}/services`).catch(e => e.message);
    console.log('SERVICES', l.accountId, JSON.stringify(svcs).slice(0, 3000));
  }
  const charges = await api.get<any[]>('charges', { CustomerId: c.customerId });
  console.log('CHARGES', JSON.stringify(charges).slice(0, 2000));
  const invs = await api.get<any>('invoices', { CustomerId: c.customerId }).catch(e => e.message);
  console.log('INVOICES', JSON.stringify(invs).slice(0, 2000));
  if (MODE !== 'create') return;

  // Same income account / service the customer's existing invoices use (Delivery on account 173).
  const svc = (await api.get<any[]>('accounts/173/services')).find(s => s.accountServiceId === 113)!;
  const PLAN = [
    { desc: 'TC104 overdue invoice A', amount: 125.00, invoiceDate: '2026-10-11', dueDate: '2026-11-10' },
    { desc: 'TC104 overdue invoice B', amount: 250.50, invoiceDate: '2026-10-21', dueDate: '2026-11-20' },
    { desc: 'TC104 overdue invoice C', amount: 75.25,  invoiceDate: '2026-10-27', dueDate: '2026-11-26' },
    { desc: 'TC104 overdue invoice D', amount: 310.00, invoiceDate: '2026-09-15', dueDate: '2026-10-15' },
    { desc: 'TC104 overdue invoice E', amount: 49.99,  invoiceDate: '2026-10-01', dueDate: '2026-10-31' },
    { desc: 'TC104 overdue invoice F', amount: 180.75, invoiceDate: '2026-10-15', dueDate: '2026-11-14' },
    { desc: 'TC104 overdue invoice G', amount: 95.40,  invoiceDate: '2026-10-25', dueDate: '2026-11-24' },
    // Batch 2 (2026-12-01): A-G were all paid by then; fresh unpaid past-due set.
    { desc: 'TC104 overdue invoice H', amount: 220.00, invoiceDate: '2026-09-20', dueDate: '2026-10-20' },
    { desc: 'TC104 overdue invoice I', amount: 135.60, invoiceDate: '2026-10-05', dueDate: '2026-11-04' },
    { desc: 'TC104 overdue invoice J', amount: 64.25,  invoiceDate: '2026-10-18', dueDate: '2026-11-17' },
    { desc: 'TC104 overdue invoice K', amount: 410.00, invoiceDate: '2026-10-28', dueDate: '2026-11-27' },
    { desc: 'TC104 overdue invoice L', amount: 89.90,  invoiceDate: '2026-10-30', dueDate: '2026-11-29' },
  ];
  for (const p of PLAN) {
    let ch = (await api.get<any[]>('charges', { CustomerId: c.customerId })).find(x => x.description === p.desc);
    if (!ch) {
      await api.post('charges', { accountServiceId: svc.accountServiceId, customerId: c.customerId, quantity: 1, unitPrice: p.amount, description: p.desc, chargeDateUtc: `${p.invoiceDate}T00:00:00.000Z` });
      ch = (await api.get<any[]>('charges', { CustomerId: c.customerId })).find(x => x.description === p.desc);
    }
    let invoiceId = ch.invoiceId;
    if (!invoiceId) {
      const g = await api.post('invoices', { accountId: 134, customerId: c.customerId, chargeIds: [ch.chargeId], asOfUtc: `${p.invoiceDate}T23:59:59.999Z` });
      invoiceId = (Array.isArray(g) ? g[0] : g)?.invoiceId ?? (await api.get<any[]>('charges', { CustomerId: c.customerId })).find(x => x.chargeId === ch.chargeId)?.invoiceId;
    }
    let inv = await api.get<any>(`invoices/${invoiceId}`);
    if (!inv.invoiceNumber) {
      const net = Math.round((Date.parse(p.dueDate) - Date.parse(p.invoiceDate)) / 86400000);
      await api.patch(`invoices/${invoiceId}/finalize`, { invoiceDateUtc: `${p.invoiceDate}T00:00:00.000Z`, dueDateUtc: `${p.dueDate}T00:00:00.000Z`, netDays: net });
      inv = await api.get<any>(`invoices/${invoiceId}`);
    }
    console.log('RESULT', JSON.stringify({ invoiceId, number: inv.invoiceNumber, status: inv.status, invoiceDate: inv.invoiceDateUtc, due: inv.dueDateUtc, balance: inv.balanceDue, charges: inv.charges?.map((x: any) => x.chargeId) }));
  }
});
