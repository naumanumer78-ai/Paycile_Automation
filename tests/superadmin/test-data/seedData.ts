// Test data the superadmin seeder (seed-test-data.spec.ts) creates in config.superadminSeed.orgName.
//
// Everything here is matched by a natural key before it is created (account name + parent, service
// code, customer email, contract name, charge description, payment reference, invite email), so the
// seeder can be run again at any time: it only creates what is missing.
//
// Emails are yopmail addresses starting "seed." so seeded records are easy to spot and filter.
// Money uses past dates (Sep-Nov 2026) so the customers have a realistic paid / open history.

export type BillingType = 'Recurring' | 'OneTime' | 'RecurringOrOneTime' | 'UsageBased';

// ── Organization hierarchy (Organization Setup › Organization Hierarchy) ─────────────────────────
// parent = null → directly under the org's root container.
// The model the API enforces (found 2026-11-26):
// - customers link to a location, which must be a CONTAINER ("A customer is linked to a location, so
//   the account must be a container account", 422) → each property is a container;
// - services are sold by an INCOME account under it, and a service can be assigned to only one income
//   account per container (409) → each property has its own income account.
// Contracts, account information and announcements belong to the property container.
export const ACCOUNTS: { key: string; name: string; type: 'Container' | 'Income' | 'Expense'; code?: string; levelName?: string; parent: string | null }[] = [
  { key: 'residential', name: 'Seed Residential Portfolio', type: 'Container', levelName: 'Portfolio', parent: null },
  { key: 'commercial', name: 'Seed Commercial Portfolio', type: 'Container', levelName: 'Portfolio', parent: null },
  { key: 'lakeside', name: 'Seed Lakeside Apartments', type: 'Container', code: 'SEED-LKS', levelName: 'Property', parent: 'residential' },
  { key: 'hilltop', name: 'Seed Hilltop Villas', type: 'Container', code: 'SEED-HTV', levelName: 'Property', parent: 'residential' },
  { key: 'downtown', name: 'Seed Downtown Plaza', type: 'Container', code: 'SEED-DTP', levelName: 'Property', parent: 'commercial' },
  { key: 'lakesideIncome', name: 'Seed Lakeside Rental Income', type: 'Income', code: 'SEED-LKS-INC', parent: 'lakeside' },
  { key: 'hilltopIncome', name: 'Seed Hilltop Rental Income', type: 'Income', code: 'SEED-HTV-INC', parent: 'hilltop' },
  { key: 'downtownIncome', name: 'Seed Downtown Plaza Income', type: 'Income', code: 'SEED-DTP-INC', parent: 'downtown' },
  { key: 'maintenance', name: 'Seed Maintenance Expense', type: 'Expense', code: 'SEED-MNT', parent: null },
];

// ── Services: System Catalog (platform-wide) → copied into the org's Service Catalog ─────────────
export const SERVICES: { code: string; name: string; description: string; billingType: BillingType; unit: string }[] = [
  { code: 'RENT', name: 'Rent', description: 'Monthly base rent', billingType: 'Recurring', unit: 'Month' },
  { code: 'PARKING', name: 'Parking', description: 'Reserved parking space', billingType: 'Recurring', unit: 'Month' },
  { code: 'PET-RENT', name: 'Pet Rent', description: 'Monthly pet rent per pet', billingType: 'Recurring', unit: 'Pet' },
  { code: 'STORAGE', name: 'Storage Unit', description: 'On-site storage unit', billingType: 'RecurringOrOneTime', unit: 'Month' },
  { code: 'CAM', name: 'Common Area Maintenance', description: 'Commercial CAM charge per square foot', billingType: 'Recurring', unit: 'Sq Ft' },
  { code: 'WATER', name: 'Water Usage', description: 'Metered water usage', billingType: 'UsageBased', unit: 'Gallon' },
  { code: 'APP-FEE', name: 'Application Fee', description: 'Rental application processing fee', billingType: 'OneTime', unit: 'Each' },
  { code: 'MOVE-IN', name: 'Move-In Fee', description: 'One-time move-in fee', billingType: 'OneTime', unit: 'Each' },
  { code: 'LATE-FEE', name: 'Late Fee', description: 'Late payment fee', billingType: 'OneTime', unit: 'Each' },
];

// Property container → the income account that sells its services.
export const INCOME_ACCOUNT_OF: Record<string, string> = { lakeside: 'lakesideIncome', hilltop: 'hilltopIncome', downtown: 'downtownIncome' };

// ── Account services (Account Services page): what each property's income account sells, at what price
// Max quantity is set generously - a 0/0 range blocks every charge and contract line (see PSCT notes).
export const ACCOUNT_SERVICES: Record<string, { code: string; price: number; maxQty?: number }[]> = {
  lakeside: [
    { code: 'RENT', price: 1450 }, { code: 'PARKING', price: 75 }, { code: 'PET-RENT', price: 35 },
    { code: 'WATER', price: 0.02, maxQty: 100000 }, { code: 'APP-FEE', price: 50 }, { code: 'MOVE-IN', price: 200 }, { code: 'LATE-FEE', price: 25 },
  ],
  hilltop: [
    { code: 'RENT', price: 1850 }, { code: 'PARKING', price: 90 }, { code: 'STORAGE', price: 60 },
    { code: 'APP-FEE', price: 50 }, { code: 'LATE-FEE', price: 35 },
  ],
  downtown: [
    { code: 'RENT', price: 4500 }, { code: 'CAM', price: 2.5, maxQty: 50000 }, { code: 'PARKING', price: 120 },
    { code: 'STORAGE', price: 150 }, { code: 'LATE-FEE', price: 100 },
  ],
};

// ── Account Setup › Account Information + Announcements (shown on the customer portal) ───────────
export const ACCOUNT_INFO: Record<string, { contact: string; email: string; phone: string; website: string; address1: string; city: string; state: string; zip: string }> = {
  lakeside: { contact: 'Lakeside Leasing Office', email: 'seed.lakeside.office@yopmail.com', phone: '+12145550101', website: 'https://lakeside.example.com', address1: '100 Lakeside Drive', city: 'Dallas', state: 'TX', zip: '75201' },
  hilltop: { contact: 'Hilltop Villas Office', email: 'seed.hilltop.office@yopmail.com', phone: '+15125550102', website: 'https://hilltop.example.com', address1: '22 Hilltop Road', city: 'Austin', state: 'TX', zip: '78701' },
  downtown: { contact: 'Downtown Plaza Management', email: 'seed.downtown.office@yopmail.com', phone: '+17135550103', website: 'https://downtownplaza.example.com', address1: '500 Main Street', city: 'Houston', state: 'TX', zip: '77002' },
};
export const ACCOUNT_TIME_ZONE = 'America/Chicago';

// type is the API value: info | warning | danger (UI: Informational / Warning / Critical).
export const ANNOUNCEMENTS: { account: string; message: string; type: 'info' | 'warning' | 'danger' }[] = [
  { account: 'lakeside', message: 'Seed: Pool maintenance on Saturdays 8-10 AM.', type: 'info' },
  { account: 'hilltop', message: 'Seed: Water shut-off planned for Dec 3, 9 AM-1 PM.', type: 'warning' },
  { account: 'downtown', message: 'Seed: Parking garage resurfacing - use Level 2.', type: 'info' },
];

// ── Contract templates (Contract Templates page, isOrgDefined) ───────────────────────────────────
// billingFrequency: 0 Monthly, 1 Quarterly, 2 Semi-Annual, 3 Annual. status: 0 Draft, 1 Active, 2 Suspended, 3 Terminated, 4 Expired.
export const TEMPLATES: { account: string; name: string; code: string; billingFrequency: number; lines: { code: string; qty: number }[] }[] = [
  { account: 'lakeside', name: 'Seed Standard 12-Month Lease', code: 'SEED-LKS-12M', billingFrequency: 0, lines: [{ code: 'RENT', qty: 1 }, { code: 'PARKING', qty: 1 }] },
  { account: 'lakeside', name: 'Seed Pet-Friendly Lease', code: 'SEED-LKS-PET', billingFrequency: 0, lines: [{ code: 'RENT', qty: 1 }, { code: 'PET-RENT', qty: 1 }] },
  { account: 'hilltop', name: 'Seed Villa Lease', code: 'SEED-HTV-12M', billingFrequency: 0, lines: [{ code: 'RENT', qty: 1 }, { code: 'PARKING', qty: 1 }, { code: 'STORAGE', qty: 1 }] },
  { account: 'downtown', name: 'Seed Commercial Lease', code: 'SEED-DTP-COM', billingFrequency: 1, lines: [{ code: 'RENT', qty: 1 }, { code: 'CAM', qty: 1200 }] },
];

// ── Customers (Customers page) ───────────────────────────────────────────────────────────────────
export type SeedCustomer = {
  key: string; name: string; email: string; type: 'Individual' | 'Business' | 'Government' | 'NonProfit';
  account: string; active: boolean; phone: string; address1: string; city: string; state: string; zip: string;
  emergency?: { name: string; phone: string; relationship: string };
  vehicle?: { make: string; model: string; color: string; licenseNumber: string; year: string };
};
export const CUSTOMERS: SeedCustomer[] = [
  { key: 'olivia', name: 'Olivia Bennett', email: 'seed.olivia.bennett@yopmail.com', type: 'Individual', account: 'lakeside', active: true, phone: '+12145550111', address1: '100 Lakeside Drive, Apt 101', city: 'Dallas', state: 'TX', zip: '75201',
    emergency: { name: 'James Bennett', phone: '+12145550199', relationship: 'Spouse' }, vehicle: { make: 'Toyota', model: 'Camry', color: 'Silver', licenseNumber: 'SEED101', year: '2022' } },
  { key: 'marcus', name: 'Marcus Reed', email: 'seed.marcus.reed@yopmail.com', type: 'Individual', account: 'lakeside', active: true, phone: '+12145550112', address1: '100 Lakeside Drive, Apt 204', city: 'Dallas', state: 'TX', zip: '75201',
    emergency: { name: 'Angela Reed', phone: '+12145550198', relationship: 'Parent' } },
  { key: 'priya', name: 'Priya Shah', email: 'seed.priya.shah@yopmail.com', type: 'Individual', account: 'hilltop', active: true, phone: '+15125550113', address1: '22 Hilltop Road, Villa 7', city: 'Austin', state: 'TX', zip: '78701',
    emergency: { name: 'Ravi Shah', phone: '+15125550197', relationship: 'Sibling' }, vehicle: { make: 'Honda', model: 'CR-V', color: 'Blue', licenseNumber: 'SEED707', year: '2021' } },
  { key: 'daniel', name: 'Daniel Kim', email: 'seed.daniel.kim@yopmail.com', type: 'Individual', account: 'hilltop', active: true, phone: '+15125550114', address1: '22 Hilltop Road, Villa 12', city: 'Austin', state: 'TX', zip: '78701' },
  { key: 'harbor', name: 'Harbor Coffee Co', email: 'seed.harbor.coffee@yopmail.com', type: 'Business', account: 'downtown', active: true, phone: '+17135550115', address1: '500 Main Street, Suite 110', city: 'Houston', state: 'TX', zip: '77002' },
  { key: 'cityhousing', name: 'City Housing Authority', email: 'seed.city.housing@yopmail.com', type: 'Government', account: 'downtown', active: true, phone: '+17135550116', address1: '500 Main Street, Suite 300', city: 'Houston', state: 'TX', zip: '77002' },
  { key: 'former', name: 'Former Tenant', email: 'seed.former.tenant@yopmail.com', type: 'Individual', account: 'lakeside', active: false, phone: '+12145550117', address1: '100 Lakeside Drive, Apt 310', city: 'Dallas', state: 'TX', zip: '75201' },
];

// ── Customer contracts (Customers › Contracts tab), built from the account's templates ──────────
export const CUSTOMER_CONTRACTS: { customer: string; template: string; name: string; status: number; from: string; to: string }[] = [
  { customer: 'olivia', template: 'Seed Pet-Friendly Lease', name: 'Seed Lease - Olivia Bennett', status: 1, from: '2026-09-01', to: '2027-08-31' },
  { customer: 'marcus', template: 'Seed Standard 12-Month Lease', name: 'Seed Lease - Marcus Reed', status: 1, from: '2026-09-01', to: '2027-08-31' },
  { customer: 'priya', template: 'Seed Villa Lease', name: 'Seed Lease - Priya Shah', status: 1, from: '2026-09-01', to: '2027-08-31' },
  { customer: 'daniel', template: 'Seed Villa Lease', name: 'Seed Lease - Daniel Kim', status: 0, from: '2026-12-01', to: '2027-11-30' },
  { customer: 'harbor', template: 'Seed Commercial Lease', name: 'Seed Lease - Harbor Coffee Co', status: 1, from: '2026-09-01', to: '2029-08-31' },
  { customer: 'cityhousing', template: 'Seed Commercial Lease', name: 'Seed Lease - City Housing Authority', status: 1, from: '2026-10-01', to: '2027-09-30' },
  { customer: 'former', template: 'Seed Standard 12-Month Lease', name: 'Seed Lease - Former Tenant', status: 3, from: '2025-09-01', to: '2026-08-31' },
];

// ── Billing history: charges → invoices → manual payments ────────────────────────────────────────
// Recurring and UsageBased services can't be charged by hand ("does not support one-time charges", 422): their
// charges come from the customer contracts. "Accrue Now" on a line catches it up, one charge per
// overdue period (monthly leases: Sep, Oct, Nov 2026; quarterly commercial: one per quarter).
// OneTime / RecurringOrOneTime services (fees, storage) are charged directly as `extras`, with a "Seed:"
// description that is unique per customer - that is how the seeder recognises them on a re-run.
//
// One entry = one invoice for that customer, built from ALL of their charges dated in `month`
// (contract charges + extras), except the PENDING_CHARGES below.
// outcome: 'draft' = generated, not finalized | 'open' = finalized, unpaid | 'partial' = finalized,
// part paid | 'paid' = finalized and fully paid by a manual payment.
export type SeedInvoice = {
  customer: string; month: string; // YYYY-MM
  extras: { code: string; qty: number; description: string }[]; // one-time charges, dated the 1st
  outcome: 'draft' | 'open' | 'partial' | 'paid'; partialAmount?: number;
};
export const INVOICES: SeedInvoice[] = [
  { customer: 'olivia', month: '2026-09', outcome: 'paid', extras: [{ code: 'APP-FEE', qty: 1, description: 'Seed: Application fee' }, { code: 'MOVE-IN', qty: 1, description: 'Seed: Move-in fee' }] },
  { customer: 'olivia', month: '2026-10', outcome: 'paid', extras: [] },
  { customer: 'olivia', month: '2026-11', outcome: 'open', extras: [{ code: 'LATE-FEE', qty: 1, description: 'Seed: Late fee Nov 2026' }] },

  { customer: 'marcus', month: '2026-09', outcome: 'paid', extras: [{ code: 'MOVE-IN', qty: 1, description: 'Seed: Move-in fee' }] },
  { customer: 'marcus', month: '2026-10', outcome: 'partial', partialAmount: 800, extras: [] },
  { customer: 'marcus', month: '2026-11', outcome: 'open', extras: [{ code: 'LATE-FEE', qty: 1, description: 'Seed: Late fee Oct 2026' }] },

  { customer: 'priya', month: '2026-09', outcome: 'paid', extras: [{ code: 'APP-FEE', qty: 1, description: 'Seed: Application fee' }] },
  { customer: 'priya', month: '2026-10', outcome: 'paid', extras: [] },
  { customer: 'priya', month: '2026-11', outcome: 'paid', extras: [] },

  // Daniel's lease is still Draft (starts Dec 1), so he only has the application fee.
  { customer: 'daniel', month: '2026-11', outcome: 'draft', extras: [{ code: 'APP-FEE', qty: 1, description: 'Seed: Application fee' }] },

  { customer: 'harbor', month: '2026-09', outcome: 'paid', extras: [] },
  { customer: 'harbor', month: '2026-11', outcome: 'open', extras: [{ code: 'LATE-FEE', qty: 1, description: 'Seed: Late fee Q3 2026' }] },

  { customer: 'cityhousing', month: '2026-10', outcome: 'partial', partialAmount: 2500, extras: [] },
];

// Charges left uninvoiced on purpose, so "pending charges" views have data.
export const PENDING_CHARGES: { customer: string; code: string; qty: number; date: string; description: string }[] = [
  { customer: 'priya', code: 'LATE-FEE', qty: 1, date: '2026-11-20', description: 'Seed: Late fee (pending)' },
  { customer: 'harbor', code: 'STORAGE', qty: 1, date: '2026-11-15', description: 'Seed: Storage unit (pending)' },
];

// ── Autopay schedules (Customers › autopay; feed the Autopay Report once the job runs) ───────────
export const PAYMENT_SCHEDULES: { customer: string; startDate: string; endDate?: string; enabled: boolean }[] = [
  { customer: 'olivia', startDate: '2026-12-01', enabled: true },
  { customer: 'harbor', startDate: '2026-12-01', endDate: '2029-08-31', enabled: true },
  { customer: 'marcus', startDate: '2026-12-01', enabled: false },
];

// ── Organization users (invites) and a system admin ─────────────────────────────────────────────
// roleCode matches /tenants/roles. Invites send a real email to the yopmail inbox.
export const ORG_USER_INVITES: { email: string; firstName: string; lastName: string; roleCode: string }[] = [
  { email: 'seed.org.admin@yopmail.com', firstName: 'Seed', lastName: 'OrgAdmin', roleCode: 'OrganizationAdmin' },
  { email: 'seed.billing.admin@yopmail.com', firstName: 'Seed', lastName: 'BillingAdmin', roleCode: 'BillingAdministrator' },
  { email: 'seed.billing.operator@yopmail.com', firstName: 'Seed', lastName: 'BillingOperator', roleCode: 'BillingOperator' },
  { email: 'seed.finance.viewer@yopmail.com', firstName: 'Seed', lastName: 'FinanceViewer', roleCode: 'FinanceViewer' },
  { email: 'seed.support@yopmail.com', firstName: 'Seed', lastName: 'Support', roleCode: 'Support' },
];
export const SYSTEM_ADMIN_INVITES: { email: string; firstName: string; lastName: string }[] = [
  { email: 'seed.system.admin@yopmail.com', firstName: 'Seed', lastName: 'SystemAdmin' },
];
