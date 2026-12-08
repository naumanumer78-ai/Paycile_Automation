# Account Ledger Test Cases

> **Changes 2026-12-01 (dev):**
> - **2026-12-01:** Search, dates and Paid By now sit behind a "Filters" toggle button that starts closed on every visit and after a reload (`LedgerPage.openFilters()`; PCLED020 reopens it after the reload).
> - **2026-12-01:** All Accounts mode: opening /accounts/ledger by URL now redirects to Home. PCLED022 asserts the redirect; PCLED023-PCLED025 skipped (PCLED025 was the All-Accounts balance bug).
> - **2026-12-01:** PCLED005: summed My Invoices while it still showed "Loading invoices..." (0 rows); it now waits for the list.
> - **2026-12-07:** PCLED005: a fixed 2s wait after Next page / the page-size change re-read the previous page on a slow portal and double-counted it (unpaid summed to 822.40, then 612.40, for the same data). Each page is now read once its "Showing X to Y of N" range is on screen, and the test checks every unpaid invoice was summed exactly once. Setup scans (ledger + Account Info) no longer cache a failed scan, so one network timeout no longer fails every later test in the worker.

## Test Suite Information
- **Module:** Account Ledger (Customer Portal)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/client/account-ledger/ledger.spec.ts`
- **Page Object:** `Pages/client/account-ledger/LedgerPage.ts`
- **Locators:** `locators/client/account-ledger/LedgerLocators.ts`
- **Total Test Cases:** 26 (25 passing, 1 known bug marked `test.fail()`)
- **Environment:** Dev (Customer Portal) — test user `TestCustomer@yopmail.com`
- **Page URL:** `https://customerportal.dev.paycile.com/accounts/ledger`
- **Last verified live:** 2026-10-27

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCLED001 | Account Ledger page should load from the sidebar after selecting an account | P0 | ✅ Automated |
| PCLED002 | Ledger table should display its columns | P2 | ✅ Automated |
| PCLED003 | Transaction count should match the rows listed and the Starting Balance should be 0 | P1 | ✅ Automated |
| PCLED004 | Each Balance = previous Balance + Charge − Payment, ending at the Closing Balance | P1 | ✅ Automated |
| PCLED005 | Closing Balance should equal the total Balance of the unpaid invoices on My Invoices | P1 | ✅ Automated |
| PCLED006 | Transactions should be listed oldest date first | P3 | ✅ Automated |
| PCLED007 | Unpaid transactions should show no payer, Paid Date or Payment | P2 | ✅ Automated |
| PCLED008 | Only transactions of the selected account and its sub-accounts should be listed | P1 | ✅ Automated |
| PCLED009 | Searching by invoice number should show only that transaction | P1 | ✅ Automated |
| PCLED010 | Search should be case-insensitive | P3 | ✅ Automated |
| PCLED011 | A search with no match should show the empty state | P2 | ✅ Automated |
| PCLED012 | A Start Date should hide earlier transactions and carry their balance into the Starting Balance | P1 | ✅ Automated |
| PCLED013 | An End Date should hide later transactions and close on their running balance | P2 | ✅ Automated |
| PCLED014 | The same Start and End Date should include that day only | P2 | ✅ Automated |
| PCLED015 | The calendars should not allow an End Date before the Start Date | P3 | ✅ Automated |
| PCLED016 | The date fields should be read-only and filled only from the calendar | P3 | ✅ Automated |
| PCLED017 | Clearing the dates should restore the full ledger | P3 | ✅ Automated |
| PCLED018 | Paid By should list the payers and filter paid transactions to the chosen one | P2 | ✅ Automated |
| PCLED019 | The running balance should continue across pages | P2 | ✅ Automated |
| PCLED020 | Reloading the page should reset the filters | P3 | ✅ Automated |
| PCLED021 | An account with no transactions should show the empty state | P2 | ✅ Automated |
| PCLED022 | All Accounts mode should list transactions from every linked account | P2 | ✅ Automated |
| PCLED023 | Searching by payer name should list that payer's transactions | P2 | ✅ Automated |
| PCLED024 | The running balance should be consistent across every page of all accounts | P1 | ✅ Automated |
| PCLED025 | A Start Date should carry the correct Starting Balance and keep the Closing Balance (All Accounts) | P1 | 🐞 Automated as `test.fail()` — known bug |
| PCLED026 | Unauthenticated user should be redirected away from the Account Ledger | P1 | ✅ Automated |

---

## Feature Overview

**Account Ledger** (`/accounts/ledger`) lists invoice transactions with a running balance.

- **Access:** the sidebar link appears only after a specific account is selected, and then only that account's transactions are shown. In **All Accounts** mode there is no sidebar link, but the URL works and lists the transactions of **every** linked account.
- **Heading:** "Account Ledger" — subtitle "All invoice transactions for the selected account".
- **Filters:**
  - **Start Date** / **End Date** — Material date pickers whose inputs are **read-only**, so dates can only be picked from the calendar. The End calendar disables days before the Start Date; the Start calendar disables days after the End Date. Each date gets a **Clear start date** / **Clear end date** (×) button once set. The picker writes `M/D/YYYY`.
  - **Search** — placeholder "Description or Paid By...", server-side ("Loading ledger..."), case-insensitive.
  - **Paid By** — dropdown: **All** plus every payer name found in the ledger.
- **Summary:** "Showing X to Y of Z transactions", **Starting Balance** above the table and **Closing Balance** below it.
- **Table:** Date, Description ("Invoice 000020 — Smoke Testing" or "Unallocated payment credit — Commercial"), Paid By, Paid Date, Charge, Payment, Balance. Unpaid rows show "—" for Paid By and Paid Date and an empty Payment.
- **Balance rule:** Balance = previous Balance + Charge − Payment. Starting Balance is 0 with no Start Date; with a Start Date it is the running balance just before that date.
- **Order:** oldest Date first.
- **Pagination:** "Show 5 / 10 / 20 items per page" (default 10), with First / Previous / page numbers / Next / Last ("Ledger pagination"). The Starting and Closing Balance are the same on every page.
- **Empty state:** "No ledger transactions found." + "Try adjusting the date range, search, or Paid By filter."
- **Reload** resets every filter.

### Test data (2026-10-27)
| Account / mode | Data |
|---|---|
| **Smoke Testing** | 9 transactions (10/02 – 10/12/2026), 2 unpaid (#000009 $100, #000020 $150), Closing Balance 250.00, one payer "Smoke testing". Used by PCLED001–020. |
| **All Accounts** | 51 transactions across Income, Commercial, Sub Residential, Nauman Umer Property, Smoke Testing; payers Nauman, New customer1, smoke testing, Smoke testing; Closing Balance 702.40. Used by PCLED022–025. |
| **child residential · TestCustomer@yopmail.com** | No transactions. Used by PCLED021. |

Tests read rows and balances from the page at run time. Data-dependent cases **skip** when the account doesn't have what they need.

---

## Key Locators

| Element | Locator |
|---------|---------|
| Sidebar link | `getByRole('complementary').getByRole('link', { name: 'Account Ledger' })` |
| Rows | `table.ledger-table > tbody > tr` (cells: Date, Description, Paid By, Paid Date, Charge, Payment, Balance) |
| Search | `input[placeholder="Description or Paid By..."]` |
| Date inputs | `getByRole('textbox', { name: 'Start Date' / 'End Date' })` — read-only |
| Calendars | `getByRole('button', { name: 'Open calendar' }).nth(0 / 1)`; days are buttons named like "October 6, 2026" with `aria-disabled` |
| Clear dates | `getByRole('button', { name: 'Clear start date' / 'Clear end date' })` |
| Paid By | `getByRole('combobox', { name: 'Paid By' })` → `getByRole('option', { name })` |
| Balances | text "Starting Balance" / "Closing Balance" followed by the amount |
| Pagination | `getByRole('navigation', { name: 'Ledger pagination' })` |

---

## Test Cases

**Common pre-condition (PCLED001–020):** open the dashboard, reset to All Accounts, select **Smoke Testing**, click **Account Ledger** in the sidebar, then reset: empty search, dates cleared, Paid By = All, 10 per page.

### TC PCLED001 — Account Ledger page should load from the sidebar after selecting an account
**Priority:** P0 · **Type:** Smoke / Navigation
**Expected:** URL contains `/accounts/ledger`; "Account Ledger" h1 and the subtitle are visible.

### TC PCLED002 — Ledger table should display its columns
**Priority:** P2 · **Type:** UI
**Expected:** Date, Description, Paid By, Paid Date, Charge, Payment, Balance headers are visible.

### TC PCLED003 — Transaction count should match the rows listed and the Starting Balance should be 0
**Priority:** P1 · **Type:** Data consistency
**Expected:** Rows shown = `min(Z, 10)` for "Showing … of Z"; Starting Balance is 0.00 with no Start Date.

### TC PCLED004 — Each Balance = previous Balance + Charge − Payment, ending at the Closing Balance
**Priority:** P1 · **Type:** Calculation
**Steps:** Read every row (20 per page, all pages).
**Expected:** Starting from the Starting Balance, each Balance equals the previous Balance + Charge − Payment; the Closing Balance equals the last row's Balance.

### TC PCLED005 — Closing Balance should equal the total Balance of the unpaid invoices on My Invoices
**Priority:** P1 · **Type:** Cross-page consistency
**Steps:** Note the Closing Balance, open My Invoices → Unpaid (20 per page) and add up the Balance column.
**Expected:** Both totals match (Smoke Testing: 250.00 = 150.00 + 100.00). The number of invoices summed equals the N in "Showing X to Y of N invoices" (each page read once).

### TC PCLED006 — Transactions should be listed oldest date first
**Priority:** P3 · **Type:** Ordering
**Expected:** Dates are in ascending order across all pages.

### TC PCLED007 — Unpaid transactions should show no payer, Paid Date or Payment
**Priority:** P2 · **Type:** Data integrity
**Expected:** Rows with Paid By "—" have Paid Date "—" and no Payment; paid rows have a Paid Date on or after the transaction Date.

### TC PCLED008 — Only transactions of the selected account and its sub-accounts should be listed
**Priority:** P1 · **Type:** Security / Account scoping
**Steps:** Open the ledger of the account with the most transactions (picked at run time; on 2026-11-18 "Commercial") and read every row.
**Expected:** At least one Description ends with "— <selected account>"; no Description ends with the name of any **other** account in the header switcher. Rows of the account's own sub-accounts are allowed.
*(Since 2026-11-18 an account's ledger also lists its sub-accounts' transactions: Commercial shows "Invoice 000001 — Income" from its Income sub-account.)*

### TC PCLED009 — Searching by invoice number should show only that transaction
**Priority:** P1 · **Type:** Functional
**Steps:** Search the first row's invoice number (e.g. `000006`).
**Expected:** One row, that invoice; "Showing 1 to 1 of 1 transactions".

### TC PCLED010 — Search should be case-insensitive
**Priority:** P3 · **Type:** Functional
**Steps:** Search the account name in UPPER case, then lower case (e.g. `COMMERCIAL`, `commercial`).
**Expected:** Both return the number of rows whose Description contains the account name (Commercial: 32 of 33 — the sub-account "Income" row doesn't match).

### TC PCLED011 — A search with no match should show the empty state
**Priority:** P2 · **Type:** Negative
**Steps:** Search `nomatch999`.
**Expected:** No rows; "No ledger transactions found." and "Try adjusting the date range, search, or Paid By filter." are shown.

### TC PCLED012 — A Start Date should hide earlier transactions and carry their balance into the Starting Balance
**Priority:** P1 · **Type:** Functional / Calculation
**Steps:** Pick the second distinct transaction date as Start Date from the calendar (Smoke Testing: 10/06/2026).
**Expected:** The field shows that date; only transactions on/after it are listed; Starting Balance = the running balance just before it (100.00); Closing Balance is unchanged (250.00).

### TC PCLED013 — An End Date should hide later transactions and close on their running balance
**Priority:** P2 · **Type:** Functional / Calculation
**Steps:** Pick the first transaction's date as End Date.
**Expected:** Only transactions on/before it are listed; the Closing Balance equals the running balance of the last of those.

### TC PCLED014 — The same Start and End Date should include that day only
**Priority:** P2 · **Type:** Boundary
**Steps:** Pick the last transaction's date as both Start and End Date.
**Expected:** Exactly the transactions on that day (both boundaries inclusive).

### TC PCLED015 — The calendars should not allow an End Date before the Start Date
**Priority:** P3 · **Type:** Validation
**Steps:** Start Date 10/06/2026; open the End calendar; then open the Start calendar.
**Expected:** October 5 is disabled in the End calendar; with End = 10/06, October 7 is disabled in the Start calendar.

### TC PCLED016 — The date fields should be read-only and filled only from the calendar
**Priority:** P3 · **Type:** UI
**Expected:** Both inputs have the `readonly` attribute.

### TC PCLED017 — Clearing the dates should restore the full ledger
**Priority:** P3 · **Type:** Functional
**Steps:** Pick Start and End Date, then click Clear end date and Clear start date.
**Expected:** Both fields are empty; the transaction count and Starting Balance (0.00) are back to the original.

### TC PCLED018 — Paid By should list the payers and filter paid transactions to the chosen one
**Priority:** P2 · **Type:** Functional
**Expected:** Options start with "All" and include every payer seen in the ledger. After choosing a payer, every paid row is from that payer *(unpaid rows stay listed — see Observation 3)*.

### TC PCLED019 — The running balance should continue across pages
**Priority:** P2 · **Type:** Pagination / Calculation · *Needs >5 transactions*
**Steps:** 5 per page → Next page.
**Expected:** Page 2 is current; its first Balance continues from page 1's last Balance (+ Charge − Payment); the Closing Balance is the same as on page 1.

### TC PCLED020 — Reloading the page should reset the filters
**Priority:** P3 · **Type:** State
**Steps:** Search `nomatch999`, pick a Start Date, reload.
**Expected:** Search and Start Date are empty and the full list is back.

### TC PCLED021 — An account with no transactions should show the empty state
**Priority:** P2 · **Type:** Empty state
**Pre-condition:** **child residential · TestCustomer@yopmail.com** is selected.
**Expected:** "No ledger transactions found."; no rows and no Closing Balance.

### All Accounts mode (PCLED022–025)
**Pre-condition:** dashboard → All Accounts → open `/accounts/ledger` directly → reset filters.

### TC PCLED022 — All Accounts mode should list transactions from every linked account
**Priority:** P2 · **Type:** Functional / Access
**Expected:** No Account Ledger link in the sidebar; the descriptions name more than one account, including Smoke Testing *(see Observation 5)*.

### TC PCLED023 — Searching by payer name should list that payer's transactions
**Priority:** P2 · **Type:** Functional
**Steps:** Search a payer name that doesn't appear in any description (e.g. `New customer1`).
**Expected:** Every transaction paid by that payer is listed, and any other row returned is an unpaid ("—") invoice of the same customer *(see Observation 8)*.

### TC PCLED024 — The running balance should be consistent across every page of all accounts
**Priority:** P1 · **Type:** Calculation
**Expected:** Same rule as PCLED004 across all 51 transactions; Closing Balance = last row's Balance.

### TC PCLED025 — A Start Date should carry the correct Starting Balance and keep the Closing Balance (All Accounts)
**Priority:** P1 · **Type:** Calculation · **Status:** 🐞 Known bug, automated with `test.fail()`
**Steps:** Pick a Start Date in the middle of the ledger (found with 10/01/2026).
**Expected:** Starting Balance = running balance just before that date (1,512.40); Closing Balance unchanged (702.40).
**Actual (2026-10-27):** Starting Balance **1,612.40** and Closing Balance **802.40** — both 100.00 too high. The same check passes on a single account (PCLED012). When fixed, the test reports "expected to fail but passed"; then remove `test.fail()`.

### TC PCLED026 — Unauthenticated user should be redirected away from the Account Ledger
**Priority:** P1 · **Type:** Security
**Steps:** In a fresh browser with no cookies, open `/accounts/ledger`.
**Expected:** The URL no longer contains `/accounts/ledger`.

---

## Notes
- The date inputs are read-only, so tests pick dates with the calendar (`LedgerPage.pickDate`). Escape and backdrop clicks don't reliably close this picker; the page object always closes it by clicking a day.
- Each test costs about 30 s of setup (dashboard → All Accounts → select account → Account Ledger).
- Search hits the server; the page object waits 4 s after typing.

### Observations to raise with the team (found 2026-10-27)
| # | Observation | Why it matters |
|---|---|---|
| 1 | **Bug (PCLED025):** in All Accounts mode a Start Date makes the Starting and Closing Balance 100.00 too high. | Customers see the wrong balance. |
| 2 | Search recalculates the running balance over the matching rows only, with Starting Balance 0 (search `000020` → Balance 150.00, though 100.00 was already owed). A Start Date carries the earlier balance in. | Two filters, two balance rules; the searched balance doesn't match the account. |
| 3 | Choosing a payer in Paid By still lists the unpaid rows ("—"). | Unclear whether that's intended. |
| 4 | Paid By lists "smoke testing" and "Smoke testing" as two payers. | Duplicate payer names that differ only by case. |
| 5 | No sidebar link in All Accounts mode, but the URL works and shows every account's transactions. | Same as My Contracts; confirm it's intended. |
| 6 | The date inputs are read-only, unlike My Invoices and My Contracts where you can type a date. | Inconsistent between pages; keyboard users can't type a date. |
| 7 | "Unallocated payment credit" rows have a Charge of 0.00 and only a Payment. | Fine, but worth confirming how credits should be labelled. |
| 8 | Searching a payer name (e.g. `New customer1`) also returns that customer's unpaid invoices, whose Paid By is "—" (#000054). The search matches a customer field that isn't shown. | The placeholder says "Description or Paid By"; the extra match looks wrong to users. |
