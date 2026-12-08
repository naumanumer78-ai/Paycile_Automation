# Cross-Portal Invoice Sync Test Cases

## Test Suite Information
- **Module:** Cross-portal — Admin (superadmin) portal → Customer portal
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/cross-portal/invoice-sync.spec.ts`
- **Fixture:** `fixtures/cross-portal/auth.ts` (worker-scoped `adminPage` + `clientPage`, one context per portal)
- **Page Objects:** `Pages/superadmin/customers/CustomersPage.ts` (createCharge / generateInvoice / finalizeDraft / voidInvoice), `Pages/client/dashboard/DashboardPage.ts`, `Pages/client/my-invoices/InvoicePage.ts`
- **Locators:** `locators/superadmin/customers/CustomersLocators.ts`, `locators/client/my-invoices/InvoiceLocators.ts`
- **Project:** `cross-portal` — run with `npx playwright test --project=cross-portal`
- **Total Test Cases:** 2 (serial: XPINV002 needs the invoice from XPINV001)
- **Environment:** Dev — admin `nauman@paycile.com`, customer `config.credentials` (TestCustomer@yopmail.com)
- **Last verified live:** 2026-11-23 (2 passes in a row)

> **REAL WRITES.** Nothing is mocked. Each run creates one charge and one invoice for the logged-in
> customer, then `afterAll` voids that invoice. It voids it only when the invoice holds nothing but
> the run's own charge, because Generate Invoice also picks up every other pending charge.

### Test data (resolved at run time)
The customer comes from the customer portal's `/accounts/by-customer`. The spec uses the first
active **Primary** account in Automation QA Org, or if there is none, in Nauman Umer Property.
For TestCustomer@yopmail.com that is **Nauman Umer Property › Commercial › customer "Nauman" (ID 6)**.
In the client switcher it appears as `Commercial · TestCustomer@yopmail.com`.

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| XPINV001 | Admin can create a charge, generate a draft invoice and finalize it in the admin portal | P0 | ✅ Automated |
| XPINV002 | Invoice created in the admin portal is visible in the customer portal under My Invoices > Unpaid | P0 | ✅ Automated |

---

## Test Cases

### XPINV001 — Admin creates and finalizes an invoice
**Preconditions:** The superadmin can switch to the customer's org.

**Steps:**
1. Admin portal: switch to the org, then open Customers › account › customer.
2. Charges tab › New Charge. Pick the first billable service the API accepts, set qty 1, a unit price of $10.00–$99.99 (varies per run), today's date, and the description `Cross-portal invoice check <timestamp>`. Click Create Charge.
3. Open the Invoices tab.
4. Click Generate Invoice.
5. In Drafts, open the draft's menu and click Finalize.

**Expected:**
- Step 2: `POST /charges` succeeds and the toast says "Charge created."
- Step 3: the charge is in the customer's pending charges, and Generate Invoice is enabled.
- Step 4: `POST /invoices` sends `{accountId, customerId}` with no confirm. The toast says "Draft invoice generated." and the Drafts view shows `Draft #<id>` with the charge and its subtotal.
- Step 5: `PATCH /invoices/{id}/finalize` runs with no confirm and the toast says "Invoice finalized." The invoice gets a number and shows in the Invoices view as Open / Unpaid with its subtotal.

**Notes:** Some services reject any charge. Commercial's "Application Fee" returns 422 "Quantity cannot exceed the account service's maximum of 0.0000.", so `createCharge` tries each service in turn. On 2026-11-23 the test used "Late Fee".

### XPINV002 — Customer sees the invoice
**Preconditions:** XPINV001 passed.

**Steps:**
1. Customer portal: open the Dashboard and select All Accounts, then the target account.
2. Go to My Invoices › Unpaid tab.
3. Search for the invoice number.
4. Expand the row.

**Expected:**
- Step 3: exactly one row, with the same invoice number. The Invoice Date and Due Date match the admin invoice. Subtotal and Balance equal the admin subtotal / balanceDue. The status is Unpaid, and Pay Now is visible.
- Step 4: Invoice Charges lists the charge description and unit price.

### Clean-up (afterAll)
Admin portal: Invoices tab › the invoice's menu › Void invoice › confirm "Void Invoice". The toast says "Invoice voided."
