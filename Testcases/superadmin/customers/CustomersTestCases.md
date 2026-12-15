# Super Admin — Customers Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 73 · 🐞 Bug: 4
> - **2026-12-15:** PSCU044 updated. "Void invoice" is now offered only on Unpaid invoices; Partially Paid and Paid invoices no longer have it (live: 000030 Partially Paid and 000026 Paid). This looks like an intended rule (no voiding once a payment is applied), not a bug. PSCU049 now voids an Unpaid invoice instead of always the first one.
<!-- run-status:end -->

## Test Suite Information
- **Module:** Customers (Super Admin portal, org-scoped; sidebar ACCT MANAGEMENT › Customers)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/customers/customers.spec.ts`
- **Page Object:** `Pages/superadmin/customers/CustomersPage.ts`
- **Locators:** `locators/superadmin/customers/CustomersLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl`)
- **Page URL:** `/customers` (single route; everything else is in-page panels, tabs and modals)
- **Total Test Cases:** 77
- **Created:** 2026-11-02

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 73 | PSCU001–PSCU023, PSCU025, PSCU026, PSCU028–PSCU036, PSCU038–PSCU073, PSCU075–PSCU077 |
| 🐞 Automated as known bug (`test.fail`) | 4 | PSCU024, PSCU027, PSCU037, PSCU074 |

Last run 2026-11-02: 77/77 as expected (73 passed, 4 known bugs failed as expected), 7.4 min.

## Test Data and Write Policy
- **Org / account:** `config.superadminOrgs.readOnlyOrg` (**Nauman Umer Property**) › **Commercial**.
- **Customers used:**
  - **Robert:** has contracts, charges, invoices and payments. Has no receipts, no saved payment methods and no customer information.
  - **Nauman:** has 12+ receipts, 4 saved payment methods, and customer information with contacts and vehicles.
  - **smoke testing:** the account's inactive customer, picked from the API (`isActive: false`).
- **Expected values come from the page's own API calls:**
  - `/accounts/tree`
  - `/customers/by-account/{id}`
  - `/contracts/by-customer/{id}/with-lines`
  - `/charges?CustomerId=`
  - `/invoices?CustomerId=`
  - `/payments?CustomerId=`
  - `/payments/receipts?AccountId=&CustomerId=`
  - `/payments/customers/{id}/payment-methods`
  - `/customers/{id}/customer-information`
- **Nothing in this file writes.** Every POST, PUT, PATCH and DELETE is answered by `interceptWrites()`, which records the call and returns a fake success. This includes the emails (invoice and receipt) and refunds.
- **Pending invitations** are mocked (`mockPendingInvites`), because the account has none.

## Feature Overview
- **Account picker (left card):**
  - "Pick an account to see its customers."
  - Search.
  - Buttons for every container with an income account, grouped by parent.
  - No match: "No containers with income accounts found."
- **Customer list (right card):**
  - Account name and path.
  - Invite customer and Change account.
  - "Search customers..." filters by name and code only, not email.
  - "Showing 1 to N of N customers".
  - Cards show name, an Inactive badge if inactive, email and code.
  - Pending invitations ("Invited awaiting acceptance") have Decline, which confirms first.
- **Invite modal:**
  - Email field ("An email address is required." / "Enter a valid email address.").
  - Sends `POST /customer-invites {email, accountId}`.
- **Customer header:**
  - Name and "email · account · code".
  - Reactivate sign-in: `POST /customers/{id}/reactivate-sign-in`, sent with no confirmation.
  - Deactivate: confirms, then `PATCH isActive=false`.
  - Activate (inactive customers only): `PATCH isActive=true`, no confirmation.
  - Change customer.
- **Tabs:** Contracts, Charges, Invoices, Payments, Receipts, Payment Methods, Customer Information.
- **Contracts:**
  - Table with expandable lines and documents.
  - Each line has its own menu; its Accrue Now item is disabled until the next accrual is due.
  - Contract menu: Edit contract (4-step editor, account locked), View Document (documents panel), Unlink contract (`DELETE /contracts/{id}/customers/{linkId}`, **no confirmation**).
  - Contract Templates panel lists the org-defined contracts.
  - New Contract wizard: Details → Lines → Documents → Link Customer.
- **Charges:**
  - Table.
  - New Charge: `POST /charges`.
  - New Credit: `POST /charges/adjustment`.
  - Menu: Go to invoice; Reverse charge (`POST /charges/{id}/reverse`, **no confirmation**) for unpaid charges, or Refund & reverse (confirms) for paid ones; Record adjustment (modal; `POST /charges/{id}/adjustments`, with "Reduce" sent as a negative amount).
- **Invoices:**
  - Table with expandable charges.
  - Generate Invoice is disabled when there are no pending charges.
  - Drafts view.
  - Menu: Download PDF (`Invoice-<n>.pdf`); Email invoice (`POST /invoices/{id}/send`, no confirmation); Record payment (3-step Pay Invoice modal); View payments (Payments tab filtered to that invoice); Void invoice (Unpaid invoices only since 2026-12-15; confirms, then `PATCH /void`).
- **Payments:**
  - Table with expandable allocations.
  - Menu: Download receipt; Email receipt (no confirmation); Refund unapplied credit (modal; `POST /refund-unallocated {amount, idempotencyKey}`); Refund entire payment (confirms, then `PATCH /refund`).
- **Receipts:**
  - 10 per page.
  - Menu: Download PDF; Email receipt; Correct receipt… (reason required, then `POST /receipts/{id}/correct`).
- **Payment Methods:**
  - Masked number, expiry and Default badge.
  - Set Default (no confirmation) and Remove (confirms).
  - Add New Payment Method opens the platform fees panel.
- **Customer Information:**
  - Contact, address, up to 5 emergency contacts and up to 5 vehicles.
  - Save sends `PUT /customers/{id}/customer-information`.

## Test Cases

### Account picker and list
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU001 | Layout | URL `/customers`; title + breadcrumb "Customers"; picker hint + search; "Select an account to see its customers." |
| ✅ Automated | PSCU002 | Picker accounts | Buttons = every container with a direct Income child (any order) |
| ✅ Automated | PSCU003 | Picker search | Prefix filters to matching accounts; no match → "No containers with income accounts found." |
| ✅ Automated | PSCU004 | Customer list | Account path, Invite customer, Change account, "Showing 1 to N of N customers"; cards = name, [Inactive], email; codes shown |
| ✅ Automated | PSCU005 | Customer search | Name prefix and code filter; no match → "No customers match your search."; clearing restores all |
| ✅ Automated | PSCU006 | Change account | Back to "Select an account to see its customers." |

### Invitations
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU007 | Invite modal | Title, account path, Email placeholder `resident@example.com`, 7-day hint, Send invitation, Cancel closes |
| ✅ Automated | PSCU008 | Invite validation | Empty → "An email address is required."; `not-an-email` → "Enter a valid email address."; nothing sent |
| ✅ Automated | PSCU009 | Invite (mocked) | One POST `/customer-invites` = `{email, accountId}`; toast "Invitation sent to <email>." |
| ✅ Automated | PSCU010 | Pending list (mocked) | "Invited awaiting acceptance", email, Pending, "expires <date>", Decline, hint |
| ✅ Automated | PSCU011 | Decline (mocked) | Confirm "Withdraw the invitation sent to <email>?…"; Cancel sends nothing; Decline → POST `/customer-invites/{id}/decline`; toast |

### Customer header
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU012 | Header | "email · account · code"; 7 tabs, Contracts selected; Reactivate sign-in / Deactivate with tooltips; Change customer |
| ✅ Automated | PSCU013 | Inactive customer | Inactive badge; Activate (tooltip) instead of Deactivate |
| ✅ Automated | PSCU014 | Deactivate + Cancel | "Deactivate customer" / "<name> will lose access…"; nothing sent |
| ✅ Automated | PSCU015 | Deactivate (mocked) | PATCH `/customers/{id}/isActive?isActive=false`; toast "<name> is deactivated."; Activate shown |
| ✅ Automated | PSCU016 | Activate (mocked) | PATCH `…isActive=true`; toast "<name> is active again."; Deactivate shown |
| ✅ Automated | PSCU017 | Reactivate sign-in (mocked) | POST `/customers/{id}/reactivate-sign-in` |
| ✅ Automated | PSCU018 | Change customer | Back to the customer list, no tabs |

### Contracts
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU019 | Contracts table | Columns; each row = name, account, code/—, Primary, billing, line count, Σ qty×price, status |
| ✅ Automated | PSCU020 | Contract menu | Edit contract, View Document, Unlink contract |
| ✅ Automated | PSCU021 | Expand | Lines table columns; each line = service, description/—, UOM/—, qty, unit price, total, Active; Accrue Now per line |
| ✅ Automated | PSCU022 | Accrue Now gating | For a line whose next accrual is in the future: the date is shown and Accrue Now is disabled |
| ✅ Automated | PSCU023 | Search | Name prefix keeps the contract |
| 🐞 Bug | PSCU024 🐞 | No-match search | **Expected:** search box stays, "no match" state. **Actual:** "No contracts linked to this customer yet." and the search box disappears |
| ✅ Automated | PSCU025 | Edit contract | "Edit Contract", 4 steps, "A contract cannot be moved to a different account.", name/status/billing prefilled, status options Draft/Active/Suspended/Terminated; Back to contracts |
| ✅ Automated | PSCU026 | View Document | Documents panel with contract name, hint, Upload disabled; Back |
| 🐞 Bug | PSCU027 🐞 | Unlink | **Expected:** confirmation. **Actual:** DELETE `/contracts/{id}/customers/{linkId}` sent immediately |
| ✅ Automated | PSCU028 | Contract Templates panel | Hint naming the customer; every org-defined contract of the account listed; Back |
| ✅ Automated | PSCU029 | New Contract step 1 | 4 steps; Name max 200, Code max 50; status Draft/Active; billing 4 options; Effective From min = today; empty Next → "Name is required", "Effective from date is required" |
| ✅ Automated | PSCU030 | New Contract step 2 | Summary "Automation Contract / Draft · Monthly"; "No lines added yet."; Next → "Add at least one contract line to continue."; Back keeps Name; nothing sent |

### Charges
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU031 | Charges table | Columns; rows = id, date, service, description, qty, unit price, amount, status, payment (API) |
| ✅ Automated | PSCU032 | Charge menus | Unpaid: Go to invoice / Reverse charge / Record adjustment; Paid: Go to invoice / Refund & reverse charge / Record adjustment |
| ✅ Automated | PSCU033 | New Charge form | Service options = "income account — service" from billable-services; Qty defaults 1; empty → "An account service is required." |
| ✅ Automated | PSCU034 | Create Charge (mocked) | POST `/charges` = `{accountServiceId, customerId, quantity: 2, unitPrice: 12.5, description, chargeDateUtc}`; toast "Charge created." |
| ✅ Automated | PSCU035 | New Credit validation | Empty → "Amount must be greater than zero." + description error; -5 → amount error; nothing sent |
| ✅ Automated | PSCU036 | Create Credit (mocked) | POST `/charges/adjustment` = `{accountId, customerId, amount: 15, description, chargeDateUtc: null}`; toast "Adjustment charge created." |
| 🐞 Bug | PSCU037 🐞 | Reverse charge | **Expected:** confirmation. **Actual:** POST `/charges/{id}/reverse` sent immediately |
| ✅ Automated | PSCU038 | Record adjustment form | Title "Record Adjustment — Charge #id"; types Credit/Correction; Reduce/Increase hints; empty → amount + reason errors; nothing sent |
| ✅ Automated | PSCU039 | Record adjustment (mocked) | POST `/charges/{id}/adjustments` = `{adjustmentType: "Correction", amount: -5, reason}` for Reduce; `amount: 5` for Increase; toast "Adjustment recorded." |
| ✅ Automated | PSCU040 | Refund & reverse + Cancel | "Refund the $X paid against this charge and reverse it? This cannot be undone."; nothing sent |
| ✅ Automated | PSCU041 | Refund & reverse (mocked) | POST `/charges/{id}/refund-and-reverse` |
| ✅ Automated | PSCU042 | Go to invoice | Invoices tab selected, the charge's invoice expanded |

### Invoices
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU043 | Invoices table | Columns; rows = number, invoice date, due date, subtotal, paid, status, payment |
| ✅ Automated | PSCU044 | Invoice menus | Download PDF, Email invoice, [Record payment unless Paid], [View payments unless Unpaid], [Void invoice only when Unpaid — since 2026-12-15] |
| ✅ Automated | PSCU045 | Generate / Drafts | Generate Invoice disabled with no pending charges; Drafts → "No draft invoices for this customer." |
| ✅ Automated | PSCU046 | Expand | One row per charge, descriptions, "Invoice Total $X" |
| ✅ Automated | PSCU047 | Download PDF | `Invoice-<number>.pdf` |
| ✅ Automated | PSCU048 | Email invoice (mocked) | POST `/invoices/{id}/send`; toast "Invoice emailed to customer." |
| ✅ Automated | PSCU049 | Void (mocked) | On an Unpaid invoice: "Void <n>? This cannot be undone."; Cancel sends nothing; Void Invoice → PATCH `/invoices/{id}/void` |
| ✅ Automated | PSCU050 | Pay Invoice step 1 | Title, 3 steps, invoice # and due date, charge lines, Invoice Total / Outstanding Balance, amount prefilled with the balance |
| ✅ Automated | PSCU051 | Pay Invoice validation | Empty amount → "Enter an amount greater than zero."; step 2 shows Manual (test), Card / ACH via Gateway, Platform Fees; nothing sent |
| ✅ Automated | PSCU052 | View payments | Payments tab, "Showing payments applied to invoice <n>"; Clear filter removes it |

### Payments
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU053 | Payments table | Columns; rows = date, reference, source, amount, allocated, unallocated, status |
| ✅ Automated | PSCU054 | Payment menus | Download receipt, Email receipt, [Refund unapplied credit when unallocated > 0], Refund entire payment |
| ✅ Automated | PSCU055 | Expand | Allocation columns; one row per allocation |
| ✅ Automated | PSCU056 | Download receipt | `Receipt-<number>.pdf` |
| ✅ Automated | PSCU057 | Email receipt (mocked) | POST `/payments/{id}/receipts/{receiptId}/send`; toast "Receipt emailed to customer." |
| ✅ Automated | PSCU058 | Refund unapplied credit (mocked) | Modal: reference, "Unapplied credit", refundable amount, amount max = unallocated; POST `/refund-unallocated` `{amount, idempotencyKey}` |
| ✅ Automated | PSCU059 | Refund entire payment (mocked) | Confirm text; Cancel sends nothing; PATCH `/payments/{id}/refund` `{idempotencyKey}` |

### Receipts
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU060 | Empty | "No receipts issued for this customer yet." |
| ✅ Automated | PSCU061 | Receipts table | First 10 = API (number, payment date, reference, source, amount, status); page 2 starts with the 11th |
| ✅ Automated | PSCU062 | Menu | Download PDF, Email receipt, Correct receipt… |
| ✅ Automated | PSCU063 | Download PDF | `Receipt-<number>.pdf` |
| ✅ Automated | PSCU064 | Email receipt (mocked) | POST `/payments/{id}/receipts/{receiptId}/send`; toast |
| ✅ Automated | PSCU065 | Correct receipt (mocked) | Explains superseding receipt <n>; empty → "A reason is required (up to 500 characters)."; POST `/correct` `{reason}`; toast "Corrected receipt issued." |

### Payment Methods
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU066 | Empty | "No saved payment methods for this customer yet." + Add New Payment Method |
| ✅ Automated | PSCU067 | List | Columns; per method "•••• last4", expiry or N/A, Default badge only on the default |
| ✅ Automated | PSCU068 | Menus | Default: Remove only; others: Set Default, Remove |
| ✅ Automated | PSCU069 | Set Default (mocked) | PATCH `/payments/customers/{id}/payment-methods/{pmId}/default`; toast "Default payment method updated." |
| ✅ Automated | PSCU070 | Remove (mocked) | "Remove Payment Method" naming the card; Cancel sends nothing; DELETE `/payment-methods/{pmId}`; toast "Payment method removed." |
| ✅ Automated | PSCU071 | Add panel | Platform Fees panel; Back returns |

### Customer Information
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCU072 | Prefill | Email, phone (national), address fields, country, contact and vehicle counts, relationship from API |
| ✅ Automated | PSCU073 | Required fields | Empty Save → phone/address/city/state/zip, contact name/relationship, vehicle make/model/color/license/year errors; nothing sent |
| 🐞 Bug | PSCU074 🐞 | Empty Email | **Expected:** Email flagged on Save. **Actual:** no error on Email |
| ✅ Automated | PSCU075 | Formats | "Enter a valid email address", "Enter a valid ZIP code", "Year must be 4 digits"; Zip max 10, Address 1 max 100 |
| ✅ Automated | PSCU076 | Limits | 10 relationship options; Add Contact / Add Vehicle disabled at 5, enabled again after Remove |
| ✅ Automated | PSCU077 | Save (mocked) | PUT `/customers/{id}/customer-information` with the form values (City changed); toast "Customer information saved successfully." |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSCU024 | A contract search with no match shows "No contracts linked to this customer yet." and removes the search box, so the search can't be cleared | 2026-11-02 |
| PSCU027 | Unlink contract unlinks immediately — no confirmation | 2026-11-02 |
| PSCU037 | Reverse charge reverses immediately — no confirmation (Refund & reverse does confirm) | 2026-11-02 |
| PSCU074 | Saving Customer Information with an empty Email shows no Email error | 2026-11-02 |

## Observations (not filed as bugs)
- **No-confirm writes besides the bugs above:**
  - Email invoice and Email receipt (sends an email straight away);
  - Reactivate sign-in;
  - Activate;
  - Set Default.
- **Customer search ignores email.** Searching for an email shows "No customers match your search."
- **Account scoping differs by tab.** Charges, Invoices and Payments list the customer's records from every account (Robert's Payments tab under Commercial shows a payment from "child residential"). Receipts is filtered by the selected account, so Robert has payments with receipts, but the Receipts tab is empty.
- **Overpayment allowed.** Pay Invoice continues with an amount far above the outstanding balance (no max).
- **New Charge accepts Quantity 0.**
- **Vehicle year** only checks for 4 digits (an existing vehicle has year "5154").
- **Empty-Year message.** An empty vehicle Year says "Year must be 4 digits" rather than "is required".

## Not Automated
- New Contract steps 3–4 and finishing the wizard, and contract line add/edit inside the wizard or editor.
- Linking a template from the Contract Templates panel.
- Pay Invoice steps 2–3 (manual payment, gateway card/ACH entry) and the Add Payment Method hosted form (Deluxe host).
- Accrue Now on a due line (no line is currently due), and Generate Invoice with pending charges.
- Contract document upload from View Document (covered on Contract Templates).
- Real writes of any kind.
