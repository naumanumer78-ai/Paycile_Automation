# Superadmin Test Data Seeder

`tests/superadmin/test-data/seed-test-data.spec.ts` (data in `seedData.ts`, API client in `Pages/superadmin/test-data/PortalApi.ts`).

Fills `config.superadminSeed.orgName` with realistic data through the superadmin portal's own API, signed in as the superadmin. It makes **real writes**, so it is skipped unless `SEED_DATA=1` and carries no suite tag (smoke/sanity/regression never run it).

```powershell
$env:SEED_DATA='1'; npx playwright test tests/superadmin/test-data --project=superadmin
```

- **Environment:** whatever `config.superadminPortalUrl` points at. The first seed was on demo (Nauman demo ORG, ID 1) on 2026-11-26.
- **Idempotent:** every record is looked up by a natural key first, so a re-run only creates what is missing. Nothing is deleted.
- **Manifest:** `seed-manifest.<env>.json` holds the IDs of everything seeded, for use in tests.

| ID | Step | What it creates |
|----|------|-----------------|
| SEED01 | Organization hierarchy | Residential + Commercial portfolios; property containers Lakeside Apartments, Hilltop Villas, Downtown Plaza; one income account under each; Maintenance expense account |
| SEED02 | Service catalogs | 9 System Catalog services (RENT, PARKING, PET-RENT, STORAGE, CAM, WATER, APP-FEE, MOVE-IN, LATE-FEE), each copied into the org Service Catalog |
| SEED03 | Account services | Priced services on each property's income account |
| SEED04 | Account Setup | Account information + one active announcement per property |
| SEED05 | Contract templates | 4 org templates with lines (3 monthly residential, 1 quarterly commercial) |
| SEED06 | Customers | 7 customers (individual / business / government, 1 inactive) linked to their property, with customer information (address, emergency contact, vehicle) |
| SEED07 | Customer contracts | 7 leases: 5 Active, 1 Draft (Daniel), 1 Terminated (Former Tenant) |
| SEED08 | Billing history | Contract accruals for Sep-Nov 2026 + one-time fees; 13 invoices (7 paid, 2 partly paid, 3 open, 1 draft); 9 manual payments, allocated; 2 pending charges |
| SEED09 | Autopay | Payment schedules (enabled ones need a default payment method) |
| SEED10 | Users | Org user invites (one per role) + a system admin invite, all `seed.*@yopmail.com` |

## API rules found while seeding (2026-11-26)
- Customers link to a **container** account (a "location"); linking an income account returns 422.
- A service can be assigned to only **one income account per container** (409).
- Recurring and UsageBased services reject manual charges ("does not support one-time charges"). Their charges come from contract-line accrual. "Accrue Now" catches up every overdue period at once.
- Customer contracts can only be **created** as Draft or Active. Terminated is set by a later update.
- A contract with lines can't be deleted until its lines are removed.
- `GET /contracts/by-customer` is customer-only (403). The admin side uses `/contracts/by-customer/{id}/with-lines`.

## Not seeded on demo (environment limits, 2026-11-26)
- **Gateways, platform fee rules, gateway transactions, Platform Fee / Transaction Register report data:** demo has no gateway providers or gateways, and fee rules need a gateway payment method.
- **Enabled autopay (Olivia, Harbor) / Autopay Report data:** needs a default payment method, so a gateway. Marcus's disabled schedule exists.
- **User and system admin invites:** the API answers "External ID provisioning is not configured for this environment". SEED10 records them as skipped and sends them on a later run once it is configured.
