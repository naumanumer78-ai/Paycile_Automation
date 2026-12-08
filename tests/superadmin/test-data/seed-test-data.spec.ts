// Seeds realistic test data into one organization through the superadmin portal's own API
// (the endpoints the portal's forms post to), signed in as the superadmin.
//
//   $env:SEED_DATA='1'; npx playwright test tests/superadmin/test-data --project=superadmin
//
// - Target: config.superadminSeed.orgName on whatever environment config.superadminPortalUrl points at.
// - REAL writes. Skipped unless SEED_DATA=1, and untagged, so smoke/sanity/regression never run it.
// - Idempotent: every record is looked up by a natural key first (see seedData.ts), so re-running only
//   fills in what is missing. Nothing is ever deleted or edited except account information (upsert).
// - Writes seed-manifest.<env>.json next to this file with the IDs of everything seeded, for tests.
import { test, expect } from '../../../fixtures/superadmin/auth';
import { PortalApi } from '../../../Pages/superadmin/test-data/PortalApi';
import config from '../../../config';
import * as D from './seedData';
import fs from 'fs';
import path from 'path';

const ENV = new URL(config.superadminPortalUrl).hostname.split('.')[1] ?? 'unknown'; // dev | demo
const MANIFEST = path.join(__dirname, `seed-manifest.${ENV}.json`);

// IDs collected by each step and used by the later ones.
const S = {
  orgId: 0,
  accounts: {} as Record<string, number>,
  serviceDefs: {} as Record<string, number>,                       // org catalog: code → id
  accountServices: {} as Record<string, Record<string, any>>,      // account key → code → service
  templates: {} as Record<string, number>,
  customers: {} as Record<string, number>,
  contracts: {} as Record<string, number>,
  invoices: {} as Record<string, { invoiceId: number; invoiceNumber: string | null; balanceDue: number }>,
  payments: [] as number[],
  schedules: {} as Record<string, number>,
  invites: {} as Record<string, string>,
  skipped: [] as string[],
};

let api: PortalApi;
const created: string[] = [];
const log = (what: string) => { created.push(what); console.log('  + ' + what); };
const iso = (date: string, endOfDay = false) => `${date}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`;
const money = (n: number) => Math.round(n * 100) / 100;
const list = <T = any>(x: any): T[] => (Array.isArray(x) ? x : x?.items ?? []);
const svc = (account: string, code: string) => {
  const s = S.accountServices[account]?.[code];
  if (!s) throw new Error(`Account service ${code} missing on ${account} - run the account services step first`);
  return s;
};
const customer = (key: string) => D.CUSTOMERS.find(c => c.key === key)!;

test.describe.configure({ mode: 'serial' });
test.skip(process.env.SEED_DATA !== '1', 'Real writes - set SEED_DATA=1 to seed test data');
test.setTimeout(10 * 60 * 1000);

test.beforeAll(async ({ sharedPage }) => {
  api = await PortalApi.fromPage(sharedPage);
  const orgs = await api.get<any[]>('tenants/organizations');
  const org = orgs.find(o => o.organizationName === config.superadminSeed.orgName);
  if (!org) throw new Error(`Organization "${config.superadminSeed.orgName}" not found on ${ENV}: ${orgs.map(o => o.organizationName).join(', ')}`);
  api.orgId = S.orgId = org.organizationId;
  console.log(`Seeding "${org.organizationName}" (ID ${org.organizationId}) on ${ENV} via ${api.base}`);
});

test.afterAll(async () => {
  if (!S.orgId) return;
  fs.writeFileSync(MANIFEST, JSON.stringify({ env: ENV, org: config.superadminSeed.orgName, seededUtc: new Date().toISOString(), ...S }, null, 2));
  console.log(`Created ${created.length} record(s) this run. Manifest: ${MANIFEST}`);
});

test('SEED01 - Organization hierarchy: portfolios, property containers, income accounts and an expense account', async () => {
  const flatten = (nodes: any[]): any[] => nodes.flatMap(n => [n, ...flatten(n.children ?? [])]);
  let all = flatten(await api.get<any[]>('accounts/tree'));
  const root = all.find(n => n.parentAccountId === null);
  for (const a of D.ACCOUNTS) {
    const parentId = a.parent ? S.accounts[a.parent] : root.accountId;
    let node = all.find(n => n.name === a.name && n.parentAccountId === parentId);
    const elsewhere = !node && all.find(n => n.name === a.name && n.accountType === a.type);
    if (elsewhere) {
      // Seeded earlier under another parent (the layout changed) - move it rather than duplicate it.
      await api.patch(`accounts/${elsewhere.accountId}/parent`, { newParentAccountId: parentId });
      log(`move account ${a.name} under ${a.parent ?? 'root'}`);
      all = flatten(await api.get<any[]>('accounts/tree'));
      node = all.find(n => n.name === a.name && n.parentAccountId === parentId);
    }
    if (!node) {
      node = await api.post('accounts', { name: a.name, code: a.code ?? null, levelName: a.levelName ?? null, accountType: a.type, parentAccountId: parentId });
      log(`account ${a.name} (${a.type})`);
      all = flatten(await api.get<any[]>('accounts/tree'));
      node = all.find(n => n.name === a.name && n.parentAccountId === parentId);
    }
    expect(node, a.name).toBeTruthy();
    S.accounts[a.key] = node.accountId;
  }
});

test('SEED02 - Services in the System Catalog, copied into the org Service Catalog', async () => {
  let defs = await api.get<any[]>('service-definitions');
  for (const s of D.SERVICES) {
    const body = { code: s.code, name: s.name, description: s.description, defaultBillingType: s.billingType, defaultUnitOfMeasure: s.unit };
    if (!defs.some(d => d.isSystemDefined && d.code === s.code)) {
      await api.post('service-definitions/system', body);
      log(`system service ${s.code}`);
    }
    // Same request the "Add from System Catalog" modal sends for each selected service.
    if (!defs.some(d => !d.isSystemDefined && d.code === s.code)) {
      await api.post('service-definitions', body);
      log(`org service ${s.code}`);
    }
  }
  defs = await api.get<any[]>('service-definitions');
  for (const s of D.SERVICES) {
    const own = defs.find(d => !d.isSystemDefined && d.code === s.code);
    expect(own, `org copy of ${s.code}`).toBeTruthy();
    S.serviceDefs[s.code] = own.serviceDefinitionId;
  }
});

test('SEED03 - Account services with prices on each property\'s income account', async () => {
  for (const [account, services] of Object.entries(D.ACCOUNT_SERVICES)) {
    const accountId = S.accounts[D.INCOME_ACCOUNT_OF[account]];
    let existing = await api.get<any[]>(`accounts/${accountId}/services`);
    for (const s of services) {
      const def = D.SERVICES.find(x => x.code === s.code)!;
      if (!existing.some(e => e.serviceDefinitionId === S.serviceDefs[s.code])) {
        await api.post(`accounts/${accountId}/services`, {
          serviceDefinitionId: S.serviceDefs[s.code], displayName: def.name, description: def.description,
          billingType: def.billingType, unitOfMeasure: def.unit, defaultUnitPrice: s.price,
          minimumQuantity: 0, maximumQuantity: s.maxQty ?? 100, effectiveFromUtc: iso('2026-01-01'), effectiveToUtc: null,
        });
        log(`account service ${account}/${s.code} @ ${s.price}`);
      }
    }
    existing = await api.get<any[]>(`accounts/${accountId}/services`);
    S.accountServices[account] = {};
    for (const s of services) {
      const row = existing.find(e => e.serviceDefinitionId === S.serviceDefs[s.code]);
      expect(row, `${account}/${s.code}`).toBeTruthy();
      S.accountServices[account][s.code] = row;
    }
  }
});

test('SEED04 - Account information and announcements on each property', async () => {
  for (const [account, info] of Object.entries(D.ACCOUNT_INFO)) {
    const accountId = S.accounts[account];
    const body = {
      primaryContactName: info.contact, primaryEmail: info.email, primaryPhone: info.phone, websiteUrl: info.website,
      address1: info.address1, address2: null, city: info.city, state: info.state, zipCode: info.zip, country: 'United States',
      taxId: null, timeZone: D.ACCOUNT_TIME_ZONE, notes: 'Seeded test data',
    };
    const current = await api.get<any>(`accounts/${accountId}/information`).catch(() => null);
    if (!current?.accountInformationId) {
      await api.post(`accounts/${accountId}/information`, body);
      log(`account information ${account}`);
    } else if (current.primaryEmail !== info.email) {
      await api.put(`accounts/${accountId}/information`, body);
      log(`account information ${account} (updated)`);
    }
  }
  for (const a of D.ANNOUNCEMENTS) {
    const accountId = S.accounts[a.account];
    const existing = await api.get<any[]>(`system/announcements/${accountId}`).catch(() => []);
    if (!existing.some(e => e.message === a.message)) {
      await api.post('system/announcements', { accountId, message: a.message, type: a.type, isActive: true, startDate: null, endDate: null });
      log(`announcement on ${a.account}`);
    }
  }
});

test('SEED05 - Contract templates with lines', async () => {
  for (const t of D.TEMPLATES) {
    const accountId = S.accounts[t.account];
    const found = () => api.get('contracts', { AccountId: accountId, Search: t.name, Page: 1, PageSize: 50 })
      .then(r => list(r).find((c: any) => c.name === t.name && c.isOrgDefined));
    let template = await found();
    if (!template) {
      await api.postMultipartRequest('contracts', {
        accountId, name: t.name, code: t.code, status: 1, effectiveFromUtc: null, effectiveToUtc: null,
        billingFrequency: t.billingFrequency, isOrgDefined: true,
        lines: t.lines.map(l => {
          const s = svc(t.account, l.code);
          return { accountServiceId: s.accountServiceId, description: s.displayName, quantity: l.qty, unitPrice: s.defaultUnitPrice, unitOfMeasure: s.unitOfMeasure, effectiveFromUtc: null, effectiveToUtc: null, isBillOnce: false };
        }),
      });
      log(`contract template ${t.name}`);
      template = await found();
    }
    expect(template, t.name).toBeTruthy();
    S.templates[t.name] = template.contractId;
  }
});

test('SEED06 - Customers linked to their property, with customer information', async () => {
  const all = await api.get<any[]>('customers');
  for (const c of D.CUSTOMERS) {
    let row = all.find(x => x.primaryEmail?.toLowerCase() === c.email);
    if (!row) {
      row = await api.post('customers', { displayName: c.name, primaryEmail: c.email, customerType: c.type, externalReferenceId: null, notes: 'Seeded test data', isActive: c.active });
      log(`customer ${c.name}`);
      if (!row?.customerId) row = (await api.get<any[]>('customers', { email: c.email })).find(x => x.primaryEmail?.toLowerCase() === c.email);
    }
    expect(row?.customerId, c.name).toBeTruthy();
    S.customers[c.key] = row.customerId;

    const accountId = S.accounts[c.account];
    const links = await api.get<any[]>(`customers/${row.customerId}/customer-accounts`);
    if (!links.some(l => l.accountId === accountId)) {
      await api.post('customers/customer-accounts', { customerId: row.customerId, accountId, relationshipType: 'Primary' });
      log(`link ${c.name} → ${c.account}`);
    }

    const info = await api.get<any>(`customers/${row.customerId}/customer-information`).catch(() => null);
    if (!info?.address1) {
      await api.put(`customers/${row.customerId}/customer-information`, {
        emailAddress: c.email, phoneNumber: c.phone, address1: c.address1, address2: null, city: c.city, state: c.state, zipCode: c.zip, country: 'United States',
        emergencyContacts: c.emergency ? [{ customerEmergencyContactInformationId: null, ...c.emergency }] : [],
        vehicles: c.vehicle ? [{ customerVehicleInformationId: null, ...c.vehicle }] : [],
      });
      log(`customer information ${c.name}`);
    }
    // isActive on create may be ignored by the API; make sure the inactive customer really is inactive.
    if (row.isActive !== c.active) {
      await api.patch(`customers/${row.customerId}/isActive?isActive=${c.active}`);
      log(`customer ${c.name} isActive=${c.active}`);
    }
  }
});

test('SEED07 - Customer contracts built from the property templates', async () => {
  for (const cc of D.CUSTOMER_CONTRACTS) {
    const c = customer(cc.customer);
    const customerId = S.customers[cc.customer];
    const accountId = S.accounts[c.account];
    const find = async () => list(await api.get(`contracts/by-customer/${customerId}/with-lines`, { Search: cc.name, Page: 1, PageSize: 50 }))
      .find((x: any) => x.name === cc.name && x.customerId === customerId);
    let existing = await find();
    if (!existing) {
      const template = D.TEMPLATES.find(t => t.name === cc.template)!;
      const from = iso(cc.from), to = iso(cc.to, true);
      // Same shape as the customer workspace's "New Contract" (persistContractAndCustomerLink).
      // The API only accepts Draft/Active on create; other statuses are applied by an update below.
      await api.postMultipartRequest('contracts', {
        accountId, name: cc.name, code: null, status: Math.min(cc.status, 1), effectiveFromUtc: from, effectiveToUtc: to,
        billingFrequency: template.billingFrequency, isOrgDefined: false,
        lines: template.lines.map(l => {
          const s = svc(c.account, l.code);
          return { accountServiceId: s.accountServiceId, description: s.displayName, quantity: l.qty, unitPrice: s.defaultUnitPrice, unitOfMeasure: s.unitOfMeasure, effectiveFromUtc: from, effectiveToUtc: to, isBillOnce: false };
        }),
        customers: [{ customerId, relationshipType: 0 }],
      });
      log(`customer contract ${cc.name}`);
      existing = await find();
    }
    expect(existing, cc.name).toBeTruthy();
    if (existing.status !== cc.status) {
      // Same shape as the customer workspace's Edit Contract save: every line and customer link is resent.
      await api.putMultipartRequest(`contracts/${existing.contractId}`, {
        accountId, name: existing.name, code: existing.code ?? null, status: cc.status, billingFrequency: existing.billingFrequency,
        effectiveFromUtc: existing.effectiveFromUtc, effectiveToUtc: existing.effectiveToUtc,
        lines: (existing.lines ?? []).map((l: any) => ({
          contractLineId: l.contractLineId, accountServiceId: l.accountServiceId ?? null, description: l.description ?? null, quantity: l.quantity,
          unitPrice: l.unitPrice, unitOfMeasure: l.unitOfMeasure ?? null, effectiveFromUtc: l.effectiveFromUtc, effectiveToUtc: l.effectiveToUtc,
          isActive: l.isActive !== false, isBillOnce: !!l.isBillOnce,
        })),
        customers: [{ customerContractId: existing.customerContractId, customerId, relationshipType: existing.relationshipType ?? 0 }],
      });
      log(`contract ${cc.name} status ${existing.status} → ${cc.status}`);
      existing = await find();
      expect(existing.status, `${cc.name} status`).toBe(cc.status);
    }
    S.contracts[cc.name] = existing.contractId;
  }
});

test('SEED08 - Billing history: contract accruals, one-time charges, invoices (draft / open / partly paid / paid) and manual payments', async () => {
  const live = (ch: any) => ch.status !== 'Voided' && ch.status !== 'Reversed';
  const chargesOf = (customerId: number) => api.get<any[]>('charges', { CustomerId: customerId });
  const createCharge = async (customerKey: string, code: string, qty: number, date: string, description: string) => {
    const customerId = S.customers[customerKey];
    const found = (await chargesOf(customerId)).find(ch => ch.description === description && live(ch));
    if (found) return found;
    const s = svc(customer(customerKey).account, code);
    const charge = await api.post('charges', { accountServiceId: s.accountServiceId, customerId, quantity: qty, unitPrice: s.defaultUnitPrice, description, chargeDateUtc: iso(date) });
    log(`charge ${customerKey}: ${description}`);
    return charge;
  };

  // 1. Recurring charges: "Accrue Now" on every line of every Active seeded contract that is due.
  //    A line accrues all of its overdue periods at once; lines that aren't due are left alone.
  for (const cc of D.CUSTOMER_CONTRACTS.filter(x => x.status === 1)) {
    const contractId = S.contracts[cc.name];
    for (const line of await api.get<any[]>(`contracts/${contractId}/lines`)) {
      if (!line.isActive || !line.nextAccrualDueUtc || new Date(line.nextAccrualDueUtc) > new Date()) continue;
      const charges = await api.post<any[]>(`contracts/${contractId}/lines/${line.contractLineId}/accrue`);
      log(`accrue ${cc.name} / ${line.description}: ${Array.isArray(charges) ? charges.length : '?'} charge(s)`);
    }
  }

  // 2. One-time charges, then one invoice per customer per month.
  const pending = new Set(D.PENDING_CHARGES.map(p => `${p.customer}|${p.description}`));
  for (const inv of D.INVOICES) {
    const containerId = S.accounts[customer(inv.customer).account];
    const customerId = S.customers[inv.customer];
    const key = `${inv.customer}:${inv.month}`;
    const date = `${inv.month}-01`;
    for (const ch of inv.extras) await createCharge(inv.customer, ch.code, ch.qty, date, ch.description);

    const monthCharges = (await chargesOf(customerId))
      .filter(ch => live(ch) && ch.chargeDateUtc.startsWith(inv.month) && !pending.has(`${inv.customer}|${ch.description}`));
    expect(monthCharges.length, `charges for ${key}`).toBeGreaterThan(0);

    // Reuse the invoice the month's charges already sit on, else generate one from exactly them.
    let invoiceId = monthCharges.find(m => m.invoiceId)?.invoiceId;
    const loose = monthCharges.filter(m => !m.invoiceId);
    if (!invoiceId && loose.length) {
      const body = { customerId, chargeIds: loose.map(m => m.chargeId), asOfUtc: iso(date, true) };
      const generated = await api.post('invoices', { accountId: containerId, ...body })
        .catch(() => api.post('invoices', { accountId: loose[0].accountId, ...body })); // charges live on the income account
      invoiceId = (Array.isArray(generated) ? generated[0] : generated)?.invoiceId
        ?? (await chargesOf(customerId)).find(e => e.chargeId === loose[0].chargeId)?.invoiceId;
      log(`invoice for ${key} (#${invoiceId}, ${loose.length} charge(s))`);
    }
    expect(invoiceId, `invoice for ${key}`).toBeTruthy();

    let invoice = await api.get<any>(`invoices/${invoiceId}`);
    if (inv.outcome !== 'draft' && !invoice.invoiceNumber) {
      const due = new Date(iso(date)); due.setUTCDate(due.getUTCDate() + 5);
      await api.patch(`invoices/${invoiceId}/finalize`, { invoiceDateUtc: iso(date), dueDateUtc: due.toISOString(), netDays: 5 });
      log(`finalize invoice ${key}`);
      invoice = await api.get<any>(`invoices/${invoiceId}`);
    }

    // 3. Payment: one manual payment per invoice, recognised by its reference number, allocated to it.
    if (inv.outcome === 'paid' || inv.outcome === 'partial') {
      const reference = `SEED-${invoiceId}`;
      const findPayment = async () => (await api.get<any[]>('payments', { CustomerId: customerId })).find(p => p.referenceNumber === reference);
      let payment = await findPayment();
      if (!payment) {
        const amount = inv.outcome === 'paid' ? money(invoice.balanceDue) : money(Math.min(inv.partialAmount!, invoice.balanceDue));
        const paidOn = new Date(iso(date)); paidOn.setUTCDate(paidOn.getUTCDate() + 3);
        await api.post('payments/manual', { accountId: invoice.accountId, customerId, amount, paymentDateUtc: paidOn.toISOString(), referenceNumber: reference, memo: `Seed: payment for ${invoice.invoiceNumber ?? key}` });
        log(`manual payment ${amount} for ${key}`);
        payment = await findPayment();
      }
      expect(payment, `payment ${reference}`).toBeTruthy();
      if (payment.unallocatedAmount > 0) {
        await api.post(`payments/${payment.paymentId}/allocations/invoice/${invoiceId}`);
        log(`allocate payment ${payment.paymentId} → invoice ${invoiceId}`);
      }
      if (!S.payments.includes(payment.paymentId)) S.payments.push(payment.paymentId);
      invoice = await api.get<any>(`invoices/${invoiceId}`);
    }
    S.invoices[key] = { invoiceId, invoiceNumber: invoice.invoiceNumber ?? null, balanceDue: invoice.balanceDue };
  }

  // 4. Charges deliberately left uninvoiced (created last, so no invoice above sweeps them up).
  for (const p of D.PENDING_CHARGES) await createCharge(p.customer, p.code, p.qty, p.date, p.description);
});

test('SEED09 - Autopay payment schedules', async () => {
  for (const p of D.PAYMENT_SCHEDULES) {
    const customerId = S.customers[p.customer];
    const accountId = S.accounts[customer(p.customer).account];
    const existing = (await api.get<any[]>(`customers/payment-schedules/by-customer/${customerId}`).catch(() => [])).find(s => s.accountId === accountId);
    if (existing) { S.schedules[p.customer] = existing.customerPaymentScheduleId; continue; }
    try {
      const created = await api.post('customers/payment-schedules', { customerId, accountId, startDate: iso(p.startDate), endDate: p.endDate ? iso(p.endDate, true) : null, isEnable: p.enabled });
      log(`payment schedule ${p.customer} (enabled=${p.enabled})`);
      S.schedules[p.customer] = created?.customerPaymentScheduleId ?? 0;
    } catch (e: any) {
      // An enabled schedule needs a saved default payment method, which needs a working gateway
      // (none on demo, 2026-11-26). Skip it; a later run creates it once payment methods exist.
      if (!/default payment method/i.test(e.message)) throw e;
      S.skipped.push(`autopay:${p.customer} (no default payment method)`);
      test.info().annotations.push({ type: 'skipped', description: `Enabled autopay for ${p.customer}: ${e.message}` });
    }
  }
});

test('SEED10 - Organization user invites and a system admin invite', async () => {
  // Invites need Microsoft External ID. Where the environment has none, the API answers
  // "External ID provisioning is not configured" - recorded as skipped, not a seeding failure.
  const notConfigured = (e: Error) => /External ID provisioning is not configured/i.test(e.message);
  const roles = await api.get<any[]>('tenants/roles');
  const sent = await api.get<any[]>('users/invites').catch(() => []);
  const send = async (label: string, email: string, path: string, body: any) => {
    const prior = sent.find(i => i.email?.toLowerCase() === email && (path.endsWith('system-admin') ? !i.organizationId : i.organizationId === S.orgId));
    if (prior) { S.invites[email] = prior.inviteStatus ?? 'Sent'; return; }
    try {
      await api.post(path, body);
      S.invites[email] = 'Sent';
      log(`${label} invite ${email}`);
    } catch (e: any) {
      if (!notConfigured(e)) throw e;
      S.invites[email] = 'Skipped: External ID not configured';
      if (!S.skipped.includes('invites')) S.skipped.push('invites');
    }
  };
  for (const u of D.ORG_USER_INVITES) {
    const role = roles.find(r => r.roleCode === u.roleCode);
    expect(role, u.roleCode).toBeTruthy();
    await send('org user', u.email, 'users/invites', { email: u.email, firstName: u.firstName, lastName: u.lastName, displayName: `${u.firstName} ${u.lastName}`, phoneNumber: null, organizationId: S.orgId, roleId: role.roleId });
  }
  for (const a of D.SYSTEM_ADMIN_INVITES) {
    await send('system admin', a.email, 'users/invites/system-admin', { email: a.email, firstName: a.firstName, lastName: a.lastName, displayName: `${a.firstName} ${a.lastName}`, phoneNumber: null });
  }
  if (S.skipped.includes('invites')) {
    test.info().annotations.push({ type: 'skipped', description: `User invites not possible on ${ENV}: External ID provisioning is not configured` });
  }
});
