# Cross-Portal Contract Sync Test Cases

## Test Suite Information
- **Module:** Cross-portal — Admin (superadmin) portal → Customer portal
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/cross-portal/contract-sync.spec.ts`
- **Fixture:** `fixtures/cross-portal/auth.ts` (worker-scoped `adminPage` + `clientPage`, one context per portal)
- **Page Objects:** `Pages/superadmin/customers/CustomersPage.ts` (openAccount / openCustomer / rowCells / expand), `Pages/client/dashboard/DashboardPage.ts`, `Pages/client/my-contracts/ContractsPage.ts`
- **Locators:** `locators/superadmin/customers/CustomersLocators.ts`, `locators/client/my-contracts/ContractsLocators.ts`
- **Project:** `cross-portal` — run with `npx playwright test --project=cross-portal`
- **Total Test Cases:** 7 (2 known bugs as `test.fail()`; serial: XPCON002-007 use the contracts XPCON001 read)
- **Environment:** Dev — admin `nauman@paycile.com`, customer `config.credentials` (TestCustomer@yopmail.com)
- **Last verified live:** 2026-11-24 (7/7 passed — XPCON006-007 fail as expected on the known bugs)

> **READ-ONLY.** Nothing is created, edited or unlinked. Both portals are compared on the
> contracts already linked to the customer.

### Test data (resolved at run time)
The customer comes from the customer portal's `/accounts/by-customer` (same rule as the other
cross-portal specs). For TestCustomer@yopmail.com that is **Nauman Umer Property › Commercial ›
customer "Nauman" (ID 6)**, which on 2026-11-24 had 5 contracts:

| Contract | Code | Billing | Lines | Total | Status | Effective |
|----------|------|---------|-------|-------|--------|-----------|
| Water_billing | — | Monthly | 1 | $4,220.00 | Active | 10/2/2026 – 10/2/2026 |
| numan umer | null | Quarterly | 1 | $4,220.00 | Active | 9/22/2026 – 9/22/2026 |
| abc | CSD-124 | Monthly | 1 | $4,220.00 | Active | 9/5/2026 – 9/8/2026 |
| API Testing | — | Monthly | 1 | $100.00 | Terminated | 8/31/2026 – 8/31/2026 |
| API Testing | — | Monthly | 1 | $4,220.00 | Suspended | 8/31/2026 – 8/31/2026 |

Two contracts share the name "API Testing", so rows are matched on all their shared visible
fields (Contract, Account, Code, Relationship, Billing, Lines, Total, Status), not on the name alone.
The specs skip if the customer has no contracts.

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| XPCON001 | Admin Customers > Contracts tab lists the customer's contracts from the API | P0 | ✅ Automated |
| XPCON002 | Customer portal My Contracts lists the same contracts as the admin portal | P0 | ✅ Automated |
| XPCON003 | Customer portal status tab counts match the admin contract statuses | P1 | ✅ Automated |
| XPCON004 | Customer portal shows each contract's effective dates as set in the admin portal | P1 | ✅ Automated |
| XPCON005 | Each contract's lines in the customer portal match the lines in the admin portal | P1 | ✅ Automated |
| XPCON006 | A contract whose end date has passed is no longer shown as Active in either portal | P1 | 🐞 Automated as `test.fail()` — known bug (2026-11-24) |
| XPCON007 | No line of an ended contract has an accrual scheduled after the contract end date | P1 | 🐞 Automated as `test.fail()` — known bug (2026-11-24) |

---

## Test Cases

### XPCON001 — Admin lists the customer's contracts
**Preconditions:** The superadmin can switch to the customer's org.

**Steps:**
1. Admin portal: switch to the org, then open Customers › account › customer (opens on the Contracts tab).

**Expected:**
- `GET /contracts/by-customer/{customerId}/with-lines` returns only contracts of that customer and account.
- Each row shows Contract, Account, Code (— when empty), Relationship, Billing, line count, line total (Σ unit price × qty) and Status, in API order.

### XPCON002 — Customer sees the same contracts
**Preconditions:** XPCON001 passed.

**Steps:**
1. Customer portal: Dashboard › All Accounts › the target account.
2. Sidebar › My Contracts. All tab, no filters, page size 20.

**Expected:**
- The portal's `GET /contracts/by-customer?accountId&customerId` returns the same total and the same contract IDs as the admin API.
- "Showing … of N contracts" matches the admin count.
- The rows (Contract, Account, Code, Relationship, Billing, Lines, Total, Status) equal the admin rows, in any order.

### XPCON003 — Status tab counts
**Steps:** Open My Contracts as in XPCON002.

**Expected:** The All / Active / Suspended / Terminated tab counts equal the admin contracts' total and per-status counts (5 / 3 / 1 / 1 on 2026-11-24).

### XPCON004 — Effective dates
**Steps:** Open My Contracts as in XPCON002 and read the Effective column.

**Expected:** Each row shows `<from> – <to>` with the UTC calendar day of the admin contract's `effectiveFromUtc` / `effectiveToUtc`, or "No end Date" when there's no end.

**Notes:** End dates are stored as `23:59:59.999Z`. Converting them to local time east of UTC (e.g. PKT) would give the next day; the portal correctly shows the stored day.

### XPCON005 — Contract lines
**Steps:**
1. Admin portal: expand each contract and read its lines (Service, Description, UOM, Qty, Unit Price, Total, Status). Collapse it again.
2. Customer portal: My Contracts, expand each contract and read its Contract Lines.

**Expected:**
- Admin lines match the API (description/UOM shown as — when empty, Total = unit price × qty, Active/Inactive).
- Every customer-portal contract's lines equal the lines of an admin contract with the same row.

### XPCON006 — Ended contracts should not stay Active 🐞
**Priority:** P1 · **Status:** 🐞 Known bug, automated with `test.fail()`
**Steps:**
1. From the admin API, take the contracts whose `effectiveToUtc` is before today.
2. Check their status on the admin Contracts tab and on the customer portal's My Contracts.

**Expected:** None of them is Active. They should show as Expired (the status exists: status 4, and the portal's `statusCounts` has an `Expired` bucket).

**Actual (2026-11-24):** All three are still **Active** in both portals, and `Expired` is 0:
- Water_billing — ended 10/2/2026
- numan umer — ended 9/22/2026
- abc — ended 9/8/2026

### XPCON007 — Lines keep accruing after the contract ended 🐞
**Priority:** P1 · **Status:** 🐞 Known bug, automated with `test.fail()`
**Steps:** From the admin API, compare each line's `nextAccrualDueUtc` with its contract's `effectiveToUtc`.

**Expected:** No line of an ended contract has an accrual scheduled after the contract's end date.

**Actual (2026-11-24):** **numan umer** (contract 54) ended 9/22/2026, but its Delivery line (line 60) has its next accrual on **12/11/2026**. The line has no end date of its own, so it outlives the contract and the customer would still be charged.

---

## Bugs Found

| # | Bug | Test | Impact |
|---|-----|------|--------|
| 1 | **Contracts past their end date stay Active; none becomes Expired.** Water_billing (ended 10/2/2026), numan umer (9/22/2026) and abc (9/8/2026) all show Active in both portals. | XPCON006 | The customer sees ended contracts as Active. Tab counts and Active filters are wrong in both portals. |
| 2 | **A line keeps accruing after its contract ended.** numan umer ended 9/22/2026 but its Delivery line's next accrual is 12/11/2026. | XPCON007 | The customer can be billed on a contract that has ended. |

### Observations (not automated)
- **Code saved as the literal text "null".** Contract "numan umer" has `code: "null"` (a string), so both portals show `null` in the Code column instead of `—`. Most likely an API/form path stored a missing value as text. The test data doesn't show how it was saved.
- **Zero-length contract.** numan umer's effective from and to are the exact same instant (`2026-09-22T15:03:54.493Z`), while its line started earlier (9/11/2026). The contract editor would probably reject this, so it was likely created through the API without validation.

> The two portals themselves agree on everything (XPCON001-005 pass). These bugs are in the contract data and status logic, so both portals show them the same way.
