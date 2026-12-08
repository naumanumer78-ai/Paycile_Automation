# My Contracts Test Cases

> **Changes 2026-12-01 (dev):**
> - **2026-12-01:** Search and dates now sit behind a "Filters" toggle button that starts closed on every visit (`ContractsPage.openFilters()`).
> - **2026-12-01:** All Accounts mode: opening /accounts/contracts by URL now redirects to Home. PCCON021 asserts the redirect; PCCON022-PCCON025 skipped; PCCON026 runs with an account selected.

## Test Suite Information
- **Module:** My Contracts (Customer Portal)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/client/my-contracts/contracts.spec.ts`
- **Page Object:** `Pages/client/my-contracts/ContractsPage.ts`
- **Locators:** `locators/client/my-contracts/ContractsLocators.ts`
- **Total Test Cases:** 31 (30 passing, 1 known bug marked `test.fail()`)
- **Environment:** Dev (Customer Portal) — test user `TestCustomer@yopmail.com`
- **Page URL:** `https://customerportal.dev.paycile.com/accounts/contracts`
- **Last verified live:** 2026-10-27

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCCON001 | My Contracts page should load from the sidebar after selecting an account | P0 | ✅ Automated |
| PCCON002 | All tab should be selected by default and its count should equal the sum of the status tabs | P1 | ✅ Automated |
| PCCON003 | Contracts table should display its columns | P2 | ✅ Automated |
| PCCON004 | All tab count should match the number of contracts listed | P1 | ✅ Automated |
| PCCON005 | Each status tab should list only contracts with that status and match its count | P1 | ✅ Automated |
| PCCON006 | Only contracts of the selected account should be listed | P1 | ✅ Automated |
| PCCON007 | Expanding a contract should show its Contract Lines and Documents | P1 | ✅ Automated |
| PCCON008 | Contract Total should equal the sum of its line totals; each line = Qty × Unit Price | P1 | ✅ Automated |
| PCCON009 | Expanding a second contract should collapse the first one | P3 | ✅ Automated |
| PCCON010 | Clicking the expand arrow again should collapse the contract lines | P3 | ✅ Automated |
| PCCON011 | Searching by contract name should be case-insensitive | P2 | ✅ Automated |
| PCCON012 | Searching with no match should show the empty state | P2 | ✅ Automated |
| PCCON013 | Clearing the search should restore the full list | P3 | ✅ Automated |
| PCCON014 | Search text should stay applied when switching status tabs | P2 | ✅ Automated |
| PCCON015 | Start + End Date should list only contracts whose effective period overlaps the range | P2 | ✅ Automated |
| PCCON016 | Start Date alone should hide contracts that ended before it and keep open-ended ones | P2 | 🐞 Automated as `test.fail()` — known bug (2026-11-18) |
| PCCON017 | Clearing the date filters should restore the full list | P3 | ✅ Automated |
| PCCON018 | The Start Date calendar should not allow a day after the End Date | P3 | ✅ Automated |
| PCCON019 | Contracts should be listed newest Effective From date first | P3 | ✅ Automated |
| PCCON020 | Every contract should have a valid effective period | P2 | ✅ Automated |
| PCCON021 | All Accounts mode should list contracts from every linked account | P2 | ✅ Automated |
| PCCON022 | Searching by account name should list only that account's contracts | P2 | ✅ Automated |
| PCCON023 | Searching by contract code should find the contract | P3 | ✅ Automated |
| PCCON024 | Page size 5 should paginate the contracts and Next should show the rest | P2 | ✅ Automated |
| PCCON025 | Switching tabs should go back to page 1 and keep the page size | P3 | ✅ Automated |
| PCCON026 | An unknown `contractId` in the URL should not expand any contract | P3 | ✅ Automated |
| PCCON027 | Dashboard Active Contracts **View** should open that contract expanded in My Contracts | P1 | ✅ Automated |
| PCCON028 | Every dashboard Active Contract should appear as Active in My Contracts | P2 | ✅ Automated |
| PCCON029 | An account with no contracts should show zero counts and the empty state | P2 | ✅ Automated |
| PCCON030 | Unauthenticated user should be redirected away from My Contracts | P1 | ✅ Automated |
| PCCON031 | A contract whose Effective To equals the Start Date should still be listed | P2 | ✅ Automated (bug fixed by 2026-11-18) |

---

## Feature Overview

**My Contracts** (`/accounts/contracts`) lists the customer's contracts.

- **Access:** the sidebar link appears only after a specific account is picked in the header account switcher, and then the page shows that account's contracts only. In **All Accounts** mode there is no sidebar link, but opening the URL directly works and lists the contracts of **every** linked account.
- **Heading:** "My Contracts" — subtitle "View contracts linked to your accounts".
- **Status tabs:** **All N** (default), **Active N**, **Suspended N**, **Terminated N**. The active tab has class `active`. The counts **do not** change with search or date filters.
- **Filters:** **Start Date** / **End Date** (Material date pickers, typed as `MM/DD/YYYY`, applied on blur) and a search box, placeholder "Search contracts...". Search is server-side, case-insensitive and trimmed, and matches contract name, account name and code.
- **Date filter logic:** a contract is kept when its effective period **overlaps** the chosen range. Open-ended contracts ("No end Date") match any Start Date.
- **Summary:** "Showing X to Y of Z contracts" (or "Showing all N contracts" when opened with a `contractId` deep link).
- **Table:** expand arrow, Contract, Account, Code, Relationship, Billing, Lines, Total, Status (badge), Effective ("M/D/YYYY – M/D/YYYY" or "M/D/YYYY – No end Date").
- **Order:** newest Effective From first.
- **Expand arrow:** inserts a `tr.lines-row` with **Contract Lines** (Service, Description, UOM, Qty, Unit Price, Total, Status) and **Documents** ("No documents on this contract." when empty). Only one contract is expanded at a time.
- **Pagination:** "Show 5 / 10 / 20 items per page" (default 10), with First / Previous / page numbers / Next / Last ("Contracts pagination").
- **Empty state:** "No contracts linked to your account yet." (also shown when a search matches nothing).
- **Deep link:** `?contractId=<id>&isPagination=false` opens the **Active** tab without pagination and expands that contract. This is what the dashboard **Active Contracts → View** button uses; the app then strips the query string and **switches the header account** to the contract's account.

### Test data (2026-10-27)
| Account / mode | Contracts |
|---|---|
| **Smoke Testing** | 3 — Water_billing ×3: Active (10/5/2026 – No end Date), Suspended (10/1 – 10/3/2026), Terminated (10/5 – 10/6/2026). Used by PCCON001–020. |
| **All Accounts** | 8 — the 3 above plus 5 on **Commercial** (incl. code `CSD-124` on "abc"). Used by PCCON021–026, 028. |
| **child residential · TestCustomer@yopmail.com** | None. Used by PCCON029. |

Tests read names, dates and counts from the page at run time. Data-dependent cases **skip** when the account doesn't have what they need.

---

## Key Locators

| Element | Locator |
|---------|---------|
| Sidebar link | `getByRole('complementary').getByRole('link', { name: 'My Contracts' })` |
| Tabs | `getByRole('tab', { name: /^All \d+$/ })` (likewise Active / Suspended / Terminated) |
| Search | `input[placeholder="Search contracts..."]` (not `placeholder^="Search"` — the header has "Search accounts...") |
| Date filters | `getByRole('textbox', { name: 'Start Date' / 'End Date' })` |
| Contract rows | `tr.contract-row` (cells: 2 Contract, 3 Account, 4 Code, 7 Lines, 8 Total, 9 Status, 10 Effective) |
| Expand | `button.expand-btn` with `aria-expanded`; detail is the next sibling `tr.lines-row` |
| Line items | `tr.lines-row table.lines-table tbody tr` |
| Page size | `select.page-size-select` |
| Pagination | `getByRole('navigation', { name: 'Contracts pagination' })` |

---

## Test Cases

**Common pre-condition (PCCON001–020):** open the dashboard, reset to All Accounts, select **Smoke Testing**, click **My Contracts** in the sidebar, then reset: All tab, empty search, empty dates, 10 per page.

### TC PCCON001 — My Contracts page should load from the sidebar after selecting an account
**Priority:** P0 · **Type:** Smoke / Navigation
**Expected:** URL contains `/accounts/contracts`; "My Contracts" h1 and the subtitle are visible.

### TC PCCON002 — All tab should be selected by default and its count should equal the sum of the status tabs
**Priority:** P1 · **Type:** UI / Data consistency
**Expected:** All is active; All = Active + Suspended + Terminated; placeholder "Search contracts...".

### TC PCCON003 — Contracts table should display its columns
**Priority:** P2 · **Type:** UI
**Expected:** Contract, Account, Code, Relationship, Billing, Lines, Total, Status, Effective headers are visible.

### TC PCCON004 — All tab count should match the number of contracts listed
**Priority:** P1 · **Type:** Data consistency
**Expected:** The "of Z" total equals the All count; rows shown = `min(count, 10)`.

### TC PCCON005 — Each status tab should list only contracts with that status and match its count
**Priority:** P1 · **Type:** Functional
**Steps:** Open Active, Suspended, Terminated in turn.
**Expected:** Every row's Status badge equals the tab; row count equals the tab count.

### TC PCCON006 — Only contracts of the selected account should be listed
**Priority:** P1 · **Type:** Security / Account scoping
**Expected:** Every row's Account is "Smoke Testing".

### TC PCCON007 — Expanding a contract should show its Contract Lines and Documents
**Priority:** P1 · **Type:** Functional
**Steps:** Click the first row's expand arrow.
**Expected:** "Contract Lines" with Service, Description, UOM, Qty, Unit Price, Total, Status headers; the number of line rows equals the row's **Lines** value; "Documents" is shown; the arrow has `aria-expanded="true"`.

### TC PCCON008 — Contract Total should equal the sum of its line totals; each line = Qty × Unit Price
**Priority:** P1 · **Type:** Data integrity
**Steps:** Expand each contract in turn.
**Expected:** For each line, Total = Qty × Unit Price; the contract's Total = sum of line Totals.

### TC PCCON009 — Expanding a second contract should collapse the first one
**Priority:** P3 · **Type:** UI
**Expected:** Only one Contract Lines panel is open; row 1's arrow is `aria-expanded="false"`.

### TC PCCON010 — Clicking the expand arrow again should collapse the contract lines
**Priority:** P3 · **Type:** UI
**Expected:** No Contract Lines panel is shown.

### TC PCCON011 — Searching by contract name should be case-insensitive
**Priority:** P2 · **Type:** Functional
**Steps:** Search the first contract's name in UPPER case, then lower case (e.g. `WATER_BILLING`).
**Expected:** Both return the same contracts, all with a matching name.

### TC PCCON012 — Searching with no match should show the empty state
**Priority:** P2 · **Type:** Negative
**Steps:** Note the tab counts (Smoke Testing: All 3 / Active 1 / Suspended 1 / Terminated 1), then search `nomatch999`.
**Expected:** No rows; "No contracts linked to your account yet." is shown; every tab count drops to 0 *(counts follow the search since 2026-11-17 — see Observations 1–2)*.

### TC PCCON013 — Clearing the search should restore the full list
**Priority:** P3 · **Type:** Functional
**Steps:** Search `nomatch999`, then clear the box.
**Expected:** The original rows return in the original order.

### TC PCCON014 — Search text should stay applied when switching status tabs
**Priority:** P2 · **Type:** Functional
**Steps:** Search a contract name, then open the Active tab.
**Expected:** The search box keeps the text; rows are Active and match the name.

### TC PCCON015 — Start + End Date should list only contracts whose effective period overlaps the range
**Priority:** P2 · **Type:** Functional
**Steps:** Set Start/End to the oldest contract's own effective period (Smoke Testing: `10/01/2026`–`10/02/2026`). The date fields are read-only since 2026-11-17: open each field's calendar icon, page to the month and click the day.
**Expected:** Exactly the contracts whose period overlaps the range (Smoke Testing: only the Suspended one).

### TC PCCON016 — Start Date alone should hide contracts that ended before it and keep open-ended ones
**Priority:** P2 · **Type:** Functional / Boundary · **Status:** 🐞 Known bug, automated with `test.fail()`
**Steps:** Pick a Start Date from the calendar: the day after the newest Effective From (Smoke Testing: `10/06/2026`).
**Expected:** Only contracts with no end date or an end date on/after it remain (Smoke Testing: the Active, open-ended Water_billing, 10/5/2026 – No end Date). The test moves the date forward if it lands on a contract's last day; that boundary is PCCON031.
**Actual (2026-11-18):** No contracts are listed — the open-ended Active contract is dropped, although it overlaps every later range (Start `10/05/2026` still lists it). When fixed, the test reports "expected to fail but passed"; then remove `test.fail()`.

### TC PCCON031 — A contract whose Effective To equals the Start Date should still be listed
**Priority:** P2 · **Type:** Boundary
**Steps:** Pick a Start Date equal to a contract's Effective To (Smoke Testing: Terminated Water_billing, 10/5 – 10/5/2026 → Start `10/05/2026`).
**Expected:** That contract is still listed — it is effective on that day, and the other boundaries are inclusive.
**History:** Failed on 2026-10-27 (contract dropped); passes on 2026-11-18, so `test.fail()` was removed.

### TC PCCON017 — Clearing the date filters should restore the full list
**Priority:** P3 · **Type:** Functional
**Steps:** Set a Start Date one year ahead, then clear it.
**Expected:** The original rows return.

### TC PCCON018 — The Start Date calendar should not allow a day after the End Date
**Priority:** P3 · **Type:** Negative / Boundary
**Steps:**
1. Pick End Date `10/03/2026` from its calendar.
2. Open the Start Date calendar (it opens on OCT 2026).
3. Check October 3, October 4 and the Next month arrow.
4. Click October 3 to close the picker.
**Expected:** October 3, 2026 is enabled; October 4, 2026 and the Next month arrow are disabled, so a Start Date after the End Date cannot be chosen. The End Date stays `10/3/2026`.
*(Until 2026-11-17 the fields were typeable and a later Start Date silently cleared the End Date — Observation 6.)*

### TC PCCON019 — Contracts should be listed newest Effective From date first
**Priority:** P3 · **Type:** Ordering
**Expected:** Effective From dates are in descending order.

### TC PCCON020 — Every contract should have a valid effective period
**Priority:** P2 · **Type:** Data integrity
**Expected:** Effective From is a valid date; Effective To is "No end Date" or on/after Effective From.

### All Accounts mode (PCCON021–026)
**Pre-condition:** dashboard → All Accounts → open `/accounts/contracts` directly → reset filters.

### TC PCCON021 — All Accounts mode should list contracts from every linked account
**Priority:** P2 · **Type:** Functional / Access
**Expected:** The sidebar has no My Contracts link; with 20 per page the list contains more than one account, including Smoke Testing *(see Observation 5)*.

### TC PCCON022 — Searching by account name should list only that account's contracts
**Priority:** P2 · **Type:** Functional
**Steps:** Search `Smoke Testing`.
**Expected:** Exactly the Smoke Testing contracts from the unfiltered list.

### TC PCCON023 — Searching by contract code should find the contract
**Priority:** P3 · **Type:** Functional
**Steps:** Search the first real code with surrounding spaces (e.g. `"  CSD-124  "`).
**Expected:** Only contracts with that code are listed.

### TC PCCON024 — Page size 5 should paginate the contracts and Next should show the rest
**Priority:** P2 · **Type:** Pagination · *Needs >5 contracts*
**Steps:** Choose 5 per page, click Next page.
**Expected:** Page 1 has 5 rows with Previous disabled; page 2 has the rest, none repeated, Page 2 is current, "Showing 6 to 8 of 8 contracts"; Next and Last are disabled when there are only 2 pages.

### TC PCCON025 — Switching tabs should go back to page 1 and keep the page size
**Priority:** P3 · **Type:** Pagination
**Steps:** 5 per page → Page 2 → Active tab → All tab.
**Expected:** Page 1's contracts again; page size still 5.

### TC PCCON026 — An unknown `contractId` in the URL should not expand any contract
**Priority:** P3 · **Type:** Negative / Deep link
**Steps:** Open `/accounts/contracts?contractId=999999&isPagination=false`.
**Expected:** The list loads with nothing expanded and no error *(see Observation 7)*.

### TC PCCON027 — Dashboard Active Contracts View should open that contract expanded in My Contracts
**Priority:** P1 · **Type:** Cross-page navigation
**Steps:** Dashboard in All Accounts mode; note the first Active Contracts row's Contract and Account; click **View**.
**Expected:** My Contracts opens on the **Active** tab; the header account switches to that row's account; exactly one contract is expanded and it is the same Contract/Account with status Active.

### TC PCCON028 — Every dashboard Active Contract should appear as Active in My Contracts
**Priority:** P2 · **Type:** Cross-page consistency
**Steps:** Read the dashboard Active Contracts rows (All Accounts), then open My Contracts → Active tab, 20 per page.
**Expected:** Each dashboard Contract/Account pair is listed.

### TC PCCON029 — An account with no contracts should show zero counts and the empty state
**Priority:** P2 · **Type:** Empty state
**Pre-condition:** **child residential · TestCustomer@yopmail.com** is selected.
**Expected:** All/Active/Suspended/Terminated are all 0; "No contracts linked to your account yet."; no rows.

### TC PCCON030 — Unauthenticated user should be redirected away from My Contracts
**Priority:** P1 · **Type:** Security
**Steps:** In a fresh browser with no cookies, open `/accounts/contracts`.
**Expected:** The URL no longer contains `/accounts/contracts`.

---

## Notes
- Each test costs about 30 s of setup (dashboard → All Accounts → select account → My Contracts).
- Search hits the server ("Loading contracts..." flashes); the page object waits 2.5 s after typing.
- The dashboard **View** button switches the sticky header account, so later tests must reset to All Accounts (the helpers already do).

### Observations to raise with the team (found 2026-10-27, not asserted as bugs)
| # | Observation | Why it matters |
|---|---|---|
| 1 | ~~Tab counts ignore search and date filters.~~ Resolved 2026-11-18: counts now follow the search (a no-match search shows 0 everywhere), like My Invoices. | — |
| 2 | A search with no match shows "No contracts linked to your account yet." | Reads as "you have no contracts", not "no results". |
| 3 | Contracts whose Effective To is in the past still show **Active** (e.g. Commercial Water_billing 10/2–10/3/2026; "numan umer" 9/22/2026). The dashboard "effective today" card correctly leaves them out. | Status may not be updated when a contract ends. |
| 4 | The "numan umer" contract shows the literal text **null** in the Code column (others show "—"). | Display bug for a missing code. |
| 5 | My Contracts has no sidebar link in All Accounts mode, but the URL works and lists every account's contracts. | Confirm this is intended (compare My Invoices, which is account-only). |
| 6 | ~~Start Date after End Date silently clears the End Date.~~ Resolved 2026-11-17: the date fields are read-only datepickers and each calendar caps the other's range. | — |
| 7 | `?contractId=` with an unknown ID shows the Active tab with no message; `?status=active` is ignored. | No feedback on a bad link. |
| 8 | Dashboard **View** silently switches the header account (same as Pay Now on the dashboard). | Users land in a different account context than before. |
| 9 | ~~**Bug (PCCON031):** Start Date = a contract's Effective To drops that contract.~~ Fixed by 2026-11-18. | — |
| 10 | **Bug (PCCON016, 2026-11-18):** a Start Date after an open-ended contract's Effective From hides it (Start `10/06/2026` hides Active Water_billing 10/5/2026 – No end Date). | Open-ended contracts disappear from any filter starting after they began. |
