# My Invoices Test Cases

> **Changes 2026-12-01 (dev):**
> - **2026-12-01:** PCINV030: used a fixed 11/01/2026 and expected the End calendar on November; it now uses the 1st of the current month.
> - **2026-12-01:** `InvoicePage.waitForInvoicesLoaded()` waits out "Loading invoices..." (used by setPageSize and PCLED005).

## Test Suite Information
- **Module:** My Invoices (Customer Portal)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/client/my-invoices/invoice.spec.ts`
- **Page Object:** `Pages/client/my-invoices/InvoicePage.ts`
- **Locators:** `locators/client/my-invoices/InvoiceLocators.ts`
- **Total Test Cases:** 44 (41 active, 3 parked as `fixme`)
- **Environment:** Dev (Customer Portal) — test user `TestCustomer@yopmail.com`
- **Page URL:** `https://customerportal.dev.paycile.com/accounts/invoices`
- **Last verified live:** 2026-10-26

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCINV001 | My Invoices page should load from the sidebar after selecting an account | P0 | ✅ Automated |
| PCINV002 | Unpaid tab should be selected by default and both tabs should show a count | P1 | ✅ Automated |
| PCINV003 | Unpaid tab should display its columns | P2 | ✅ Automated |
| PCINV004 | Unpaid tab count should match the number of unpaid invoices listed | P1 | ✅ Automated |
| PCINV005 | Every unpaid invoice should show Unpaid status with Pay Now and PDF | P1 | ✅ Automated |
| PCINV006 | Paid tab should display the Paid column and switch the search placeholder | P2 | ✅ Automated |
| PCINV007 | Every paid invoice should show Paid status with PDF and no Pay Now | P1 | ✅ Automated |
| PCINV008 | Paid tab count should match the total number of paid invoices | P2 | ✅ Automated |
| PCINV009 | Expanding an invoice should show its charges with a total equal to the subtotal | P1 | ✅ Automated |
| PCINV010 | Searching by invoice number should show only the matching invoice | P1 | ✅ Automated |
| PCINV011 | Searching with no match should show an empty list and zero counts | P2 | ✅ Automated |
| PCINV012 | Start Date filter should hide invoices dated before it | P2 | ✅ Automated |
| PCINV013 | End Date filter should hide invoices dated after it | P2 | ✅ Automated |
| PCINV014 | Changing the page size to 5 should paginate the paid invoices | P2 | ✅ Automated |
| PCINV015 | Clicking PDF should download the invoice as a PDF file | P1 | ✅ Automated |
| PCINV016 | Pay Now should open the Pay Invoice page and Back should return to My Invoices | P0 | ✅ Automated |
| PCINV017 | An account with no invoices should show zero counts and the empty state | P2 | ✅ Automated |
| PCINV018 | Unauthenticated user should be redirected away from My Invoices | P1 | ✅ Automated |
| PCINV022 | `?invoiceType=past` should open the Paid tab | P2 | ✅ Automated |
| PCINV023 | `?invoiceType=current` should open the Unpaid tab | P2 | ✅ Automated |
| PCINV024 | Invoices should be listed newest invoice number first on both tabs | P2 | ✅ Automated |
| PCINV025 | Searching by part of an invoice number should find the invoice | P2 | ✅ Automated |
| PCINV026 | Searching by customer name should be case-insensitive | P3 | ✅ Automated |
| PCINV027 | Leading and trailing spaces in the search should be ignored | P3 | ✅ Automated |
| PCINV028 | Search text should stay applied when switching between tabs | P2 | ✅ Automated |
| PCINV029 | Same Start and End Date should include invoices from that day only | P2 | ✅ Automated |
| PCINV030 | The End Date calendar should not allow a day before the Start Date | P2 | ✅ Automated |
| PCINV031 | Start Date in the future should return no invoices | P3 | ✅ Automated |
| PCINV032 | Typing into the Start Date field should be blocked and not filter the list | P3 | ✅ Automated |
| PCINV033 | Picking a Start Date from the calendar should fill the field and filter | P2 | ✅ Automated |
| PCINV034 | Expanding a second invoice should collapse the first one | P3 | ✅ Automated |
| PCINV035 | Clicking the expand arrow again should collapse the charges | P3 | ✅ Automated |
| PCINV036 | Last page should show the final invoices and disable Next and Last | P2 | ✅ Automated |
| PCINV037 | First page should return to the first page of invoices | P3 | ✅ Automated |
| PCINV038 | Clicking a page number should open that page | P3 | ✅ Automated |
| PCINV039 | Switching tabs should go back to page 1 and keep the page size | P3 | ✅ Automated |
| PCINV040 | Pagination should be hidden when all invoices fit on one page | P3 | ✅ Automated |
| PCINV041 | Every invoice should have a Due Date on or after its Invoice Date | P2 | ✅ Automated |
| PCINV042 | Every paid invoice should have a Paid amount equal to its Subtotal | P1 | ✅ Automated |
| PCINV043 | Every unpaid invoice should have a Balance > 0 and not above its Subtotal | P1 | ✅ Automated |
| PCINV044 | Dashboard Make a Payment should list the same unpaid invoices and amounts as the Unpaid tab | P1 | ✅ Automated |
| PCINV019 | User can pay an unpaid invoice | P0 | ⏸ `fixme` — old flow, needs rewrite for the Pay Invoice wizard |
| PCINV020 | Payment with a declined card should not succeed | P1 | ⏸ `fixme` — old flow, needs rewrite |
| PCINV021 | Default payment method can be changed back to a valid card | P2 | ⏸ `fixme` — old flow, needs rewrite |

---

## Feature Overview

**My Invoices** (`/accounts/invoices`) is account-scoped. The sidebar link only appears after a specific account is picked in the header account switcher (see `DashboardTestCases.md`). The page shows the selected account's invoices only.

- **Heading:** "My Invoices" — subtitle "Review unpaid balances and paid invoice history".
- **Tabs** ("Invoice type"): **Unpaid N** (default) and **Paid N**. The counts reflect the current search and date filters.
- **Filters:** **Start Date** / **End Date** (Material date pickers, typed as `MM/DD/YYYY` and applied on blur; they filter on Invoice Date) and a **search box** whose placeholder follows the tab ("Search unpaid invoices..." / "Search paid invoices...").
- **Summary:** "Showing X to Y of Z invoices".
- **Table — Unpaid:** expand arrow, Invoice # (with customer name underneath), Invoice Date, Due Date, Subtotal, **Balance**, Status ("Unpaid" + **Pay Now**), **PDF**.
- **Table — Paid:** same, but **Paid** replaces Balance and there is no Pay Now.
- **Expand arrow:** inserts an "Invoice Charges" row — Date, Description, Qty, Unit Price, Amount, and **Invoice Total**.
- **PDF:** downloads `Invoice-<number>.pdf` (no new tab).
- **Pagination:** "Show 5 / 10 / 20 items per page" (default 10), plus First / Previous / page numbers / Next / Last buttons ("Invoices pagination").
- **Pay Now:** opens the **Pay Invoice** wizard at `/accounts/pay-rent?portalInvoiceId=…`. Its **Back** button returns to `/accounts/invoices?invoiceType=current`.
- **Empty states:** "No unpaid invoices right now." / "No paid invoices found."

### Test data
| Account (switcher title) | Notes |
|---|---|
| **Smoke Testing** | Linked from `smokeproperty@yopmail.com`. On 2026-10-26: 2 unpaid (#000020, #000009), 7 paid. Used by PCINV001–016. |
| **child residential · TestCustomer@yopmail.com** | The test user's own account, with no invoices. Used by PCINV017. Replaced "Oak Hill", which was removed from this customer on dev on 2026-10-26. |

Tests read counts, numbers and dates from the page at run time instead of hard-coding them. Data-dependent cases **skip** (rather than fail) when the account doesn't have the invoices they need.

---

## Key Locators

| Element | Locator |
|---------|---------|
| Sidebar link | `getByRole('complementary').getByRole('link', { name: 'My Invoices' })` |
| Tabs | `getByRole('tab', { name: /^Unpaid \d+$/ })`, `getByRole('tab', { name: /^Paid \d+$/ })`; the active tab has class `active` |
| Search | `input[placeholder^="Search"]` |
| Date filters | `getByRole('textbox', { name: 'Start Date' / 'End Date' })` |
| Invoice rows | `tbody > tr` that contain a **PDF** button (excludes expanded detail rows) |
| Expand row | `button.expand-btn`; detail is the next sibling `<tr>` |
| Page size | `select.page-size-select` (options `5`, `10`, `20` by label) |
| Pagination | `getByRole('navigation', { name: 'Invoices pagination' })` → `First page`, `Previous page`, `Page N`, `Next page`, `Last page` |

---

## Test Cases

**Common pre-condition (PCINV001–016):** the test opens the dashboard, resets to All Accounts, selects **Smoke Testing**, clicks **My Invoices** in the sidebar, then resets the page: Unpaid tab, empty search, empty dates, 10 per page.

### TC PCINV001 — My Invoices page should load from the sidebar after selecting an account
**Priority:** P0 · **Type:** Smoke / Navigation
**Expected:** URL contains `/accounts/invoices`; "My Invoices" h1 and the subtitle are visible.

### TC PCINV002 — Unpaid tab should be selected by default and both tabs should show a count
**Priority:** P1 · **Type:** UI
**Expected:** Unpaid tab is active; both tabs end in a number; the search placeholder is "Search unpaid invoices...".

### TC PCINV003 — Unpaid tab should display its columns
**Priority:** P2 · **Type:** UI · *Skips if there are no unpaid invoices*
**Expected:** Invoice #, Invoice Date, Due Date, Subtotal, Balance, Status column headers are visible.

### TC PCINV004 — Unpaid tab count should match the number of unpaid invoices listed
**Priority:** P1 · **Type:** Functional / Data consistency
**Expected:** The total in "Showing X to Y of **Z** invoices" equals the Unpaid tab count, and the visible rows equal `min(count, 10)`.

### TC PCINV005 — Every unpaid invoice should show Unpaid status with Pay Now and PDF
**Priority:** P1 · **Type:** Functional
**Expected:** Each row contains "Unpaid", a Pay Now button and a PDF button.

### TC PCINV006 — Paid tab should display the Paid column and switch the search placeholder
**Priority:** P2 · **Type:** UI
**Steps:** Click the Paid tab.
**Expected:** Placeholder becomes "Search paid invoices..."; columns are Invoice #, Invoice Date, Due Date, Subtotal, **Paid**, Status.

### TC PCINV007 — Every paid invoice should show Paid status with PDF and no Pay Now
**Priority:** P1 · **Type:** Functional
**Expected:** Each row's Status cell is "Paid", there is no Pay Now button, and a PDF button is present.

### TC PCINV008 — Paid tab count should match the total number of paid invoices
**Priority:** P2 · **Type:** Data consistency
**Expected:** The "Showing … of Z" total equals the Paid tab count.

### TC PCINV009 — Expanding an invoice should show its charges with a total equal to the subtotal
**Priority:** P1 · **Type:** Functional
**Steps:** Note the first unpaid row's Subtotal and click its expand arrow.
**Expected:** "Invoice Charges" with Date, Description, Qty, Unit Price, Amount headers; the "Invoice Total" row shows the same amount as the Subtotal.

### TC PCINV010 — Searching by invoice number should show only the matching invoice
**Priority:** P1 · **Type:** Functional
**Steps:** Take the last unpaid row's invoice number (e.g. `000009`) and type it in the search box.
**Expected:** Exactly that one invoice is listed; the Unpaid tab count is 1.

### TC PCINV011 — Searching with no match should show an empty list and zero counts
**Priority:** P2 · **Type:** Negative
**Steps:** Search `nomatch999`.
**Expected:** No invoice rows; Unpaid 0 and Paid 0; "No unpaid invoices right now." is shown.

### TC PCINV012 — Start Date filter should hide invoices dated before it
**Priority:** P2 · **Type:** Functional · *Needs ≥2 paid invoices*
**Steps:** On the Paid tab, set Start Date to the latest Invoice Date shown.
**Expected:** At least one row remains, and every remaining Invoice Date is on or after the start date.

### TC PCINV013 — End Date filter should hide invoices dated after it
**Priority:** P2 · **Type:** Functional · *Needs ≥2 paid invoices*
**Steps:** On the Paid tab, set End Date to the earliest Invoice Date shown.
**Expected:** At least one row remains, and every remaining Invoice Date is on or before the end date.

### TC PCINV014 — Changing the page size to 5 should paginate the paid invoices
**Priority:** P2 · **Type:** Functional · *Needs >5 paid invoices*
**Steps:** On the Paid tab, choose 5 per page, then click Next page.
**Expected:** Page 1 shows 5 rows with Previous page disabled; page 2 shows the remaining invoices (up to 5), none repeated from page 1.

### TC PCINV015 — Clicking PDF should download the invoice as a PDF file
**Priority:** P1 · **Type:** Functional
**Expected:** A download starts with the file name `Invoice-<invoice number>.pdf`.

### TC PCINV016 — Pay Now should open the Pay Invoice page and Back should return to My Invoices
**Priority:** P0 · **Type:** Navigation
**Steps:** Click Pay Now on the first unpaid row, then click Back.
**Expected:** `/accounts/pay-rent` opens with the "Pay Invoice" heading and `Invoice #<same number>` in its header; Back returns to `/accounts/invoices`. No payment is made.

### TC PCINV017 — An account with no invoices should show zero counts and the empty state
**Priority:** P2 · **Type:** Empty state
**Pre-condition:** **child residential · TestCustomer@yopmail.com** is selected instead of Smoke Testing.
**Expected:** Unpaid 0, Paid 0; "No unpaid invoices right now."; no rows.

### TC PCINV018 — Unauthenticated user should be redirected away from My Invoices
**Priority:** P1 · **Type:** Security
**Steps:** In a fresh browser with no cookies, open `/accounts/invoices` directly.
**Expected:** The URL no longer contains `/accounts/invoices`.

### Filters, paging and data checks (PCINV022–044)
Same common pre-condition as PCINV001–016.

### TC PCINV022 — `?invoiceType=past` should open the Paid tab
**Priority:** P2 · **Type:** Navigation / Deep link
**Steps:** Open `/accounts/invoices?invoiceType=past`.
**Expected:** The Paid tab is active and the search placeholder is "Search paid invoices...".

### TC PCINV023 — `?invoiceType=current` should open the Unpaid tab
**Priority:** P2 · **Type:** Navigation / Deep link
**Steps:** Switch to Paid, then open `/accounts/invoices?invoiceType=current` (the URL the Pay Invoice "Back" button uses).
**Expected:** The Unpaid tab is active and the placeholder is "Search unpaid invoices...".

### TC PCINV024 — Invoices should be listed newest invoice number first on both tabs
**Priority:** P2 · **Type:** Functional / Ordering
**Steps:** Set 20 per page; read the invoice numbers on Unpaid, then on Paid.
**Expected:** On each tab the numbers are in descending order.

### TC PCINV025 — Searching by part of an invoice number should find the invoice
**Priority:** P2 · **Type:** Functional
**Steps:** Take the first unpaid invoice number without its leading zeros (`000020` → `20`) and search for it.
**Expected:** That invoice is listed, and every listed number contains `20`.

### TC PCINV026 — Searching by customer name should be case-insensitive
**Priority:** P3 · **Type:** Functional
**Steps:** Search the customer name shown under the invoice number in UPPER case, then in lower case.
**Expected:** Both searches list the same number of rows as the unfiltered Unpaid tab.

### TC PCINV027 — Leading and trailing spaces in the search should be ignored
**Priority:** P3 · **Type:** Functional
**Steps:** Search `"   000020   "`.
**Expected:** Exactly invoice 000020 is listed.

### TC PCINV028 — Search text should stay applied when switching between tabs
**Priority:** P2 · **Type:** Functional
**Steps:** Search an unpaid invoice number, switch to Paid, then back to Unpaid.
**Expected:** The search box keeps the text on Paid, and the Paid list only shows matching numbers (empty for an unpaid-only number). Back on Unpaid, only that invoice is listed.

### TC PCINV029 — Same Start and End Date should include invoices from that day only
**Priority:** P2 · **Type:** Functional / Boundary
**Steps:** On Paid (20 per page), set Start Date and End Date both to the oldest Invoice Date shown.
**Expected:** Exactly the invoices with that Invoice Date are listed. Both boundaries are inclusive.

### TC PCINV030 — The End Date calendar should not allow a day before the Start Date
**Priority:** P2 · **Type:** Negative / Boundary
**Steps:**
1. Pick Start Date `11/01/2026` from its calendar.
2. Open the End Date calendar (it opens on NOV 2026).
3. Check November 1 and the Previous month arrow.
4. Click November 1 to close the picker.
**Expected:** November 1, 2026 is enabled and the Previous month arrow is disabled, so an End Date before the Start Date cannot be chosen. The End Date shows `11/1/2026`.
*(Until 2026-11-17 the fields were typeable and Start after End returned no invoices with no message.)*

### TC PCINV031 — Start Date in the future should return no invoices
**Priority:** P3 · **Type:** Boundary
**Steps:** Set Start Date to one year from today.
**Expected:** No rows; both counts 0; "No unpaid invoices right now.".

### TC PCINV032 — Typing into the Start Date field should be blocked and not filter the list
**Priority:** P3 · **Type:** Negative
**Steps:** Note the Unpaid and Paid counts; check the Start Date field.
**Expected:** The field is read-only (dates can only be picked from the calendar, since 2026-11-17), it stays empty, and the Unpaid and Paid counts are unchanged.

### TC PCINV033 — Picking a Start Date from the calendar should fill the field and filter
**Priority:** P2 · **Type:** Functional
**Steps:** On Paid, open the Start Date calendar, go to the month of the newest Invoice Date and click that day.
**Expected:** The field shows the picked date (the picker writes `M/D/YYYY` without zero-padding, e.g. `10/6/2026`), and every remaining invoice is on or after it.

### TC PCINV034 — Expanding a second invoice should collapse the first one
**Priority:** P3 · **Type:** UI
**Steps:** On Paid, expand row 1, then expand row 2.
**Expected:** Only one "Invoice Charges" panel is open, under row 2.

### TC PCINV035 — Clicking the expand arrow again should collapse the charges
**Priority:** P3 · **Type:** UI
**Steps:** Expand the first unpaid invoice, then click its arrow again.
**Expected:** No "Invoice Charges" panel is shown.

### TC PCINV036 — Last page should show the final invoices and disable Next and Last
**Priority:** P2 · **Type:** Pagination · *Needs >5 paid invoices*
**Steps:** On Paid, set 5 per page and click Last page.
**Expected:** The remaining invoices are listed; "Showing N to Total of Total"; Next page and Last page are disabled; the last page number is marked current.

### TC PCINV037 — First page should return to the first page of invoices
**Priority:** P3 · **Type:** Pagination
**Steps:** 5 per page → Last page → First page.
**Expected:** The same invoices as originally on page 1; Previous page is disabled; Page 1 is current.

### TC PCINV038 — Clicking a page number should open that page
**Priority:** P3 · **Type:** Pagination
**Steps:** 5 per page → click "2".
**Expected:** Page 2 is current and shows invoices that weren't on page 1.

### TC PCINV039 — Switching tabs should go back to page 1 and keep the page size
**Priority:** P3 · **Type:** Pagination
**Steps:** On Paid, 5 per page → page 2 → switch to Unpaid → back to Paid.
**Expected:** Paid shows page 1 again, still with 5 rows.

### TC PCINV040 — Pagination should be hidden when all invoices fit on one page
**Priority:** P3 · **Type:** Pagination
**Steps:** On Paid, choose 20 per page.
**Expected:** All paid invoices are listed and the "Invoices pagination" control is not shown.

### TC PCINV041 — Every invoice should have a Due Date on or after its Invoice Date
**Priority:** P2 · **Type:** Data integrity
**Expected:** On both tabs, Due Date ≥ Invoice Date for every row (currently always +30 days).

### TC PCINV042 — Every paid invoice should have a Paid amount equal to its Subtotal
**Priority:** P1 · **Type:** Data integrity
**Expected:** On the Paid tab, the Paid column equals the Subtotal column for every row.

### TC PCINV043 — Every unpaid invoice should have a Balance > 0 and not above its Subtotal
**Priority:** P1 · **Type:** Data integrity
**Expected:** On the Unpaid tab, 0 < Balance ≤ Subtotal for every row.

### TC PCINV044 — Dashboard Make a Payment should list the same unpaid invoices and amounts as the Unpaid tab
**Priority:** P1 · **Type:** Cross-page consistency
**Steps:** Read the Unpaid invoice numbers and Balances, click Dashboard in the sidebar (still on the same account), and read the Make a Payment table.
**Expected:** The dashboard shows the same account, and the same invoice numbers with Amount Due equal to Balance, in the same order.

### TC PCINV019–021 — Payment flow (parked)
These were written against the pre-redesign flow: invoice "View" page → card iframe → "Pay $X Now", plus the old sidebar Payment Methods link. Pay Now now opens a 3-step **Pay Invoice** wizard (Payment Details → Payment Method → Review & Pay), and Payment Methods is account-scoped. They are marked `test.fixme` until they're rewritten against the new wizard; they make **real payments**, so they should target a dedicated account.

**On hold (2026-10-26):** payments can't currently be made on dev for environment reasons. Rewrite and re-enable these once payments work again.

---

## Notes
- Each test costs about 30 s of setup (dashboard → All Accounts → select account → My Invoices), so the suite takes over 10 minutes.
- Tab, search, date and page-size state reset on navigation and reload, but tests still reset them explicitly. Within a single page visit the state does carry over.
- **Observation:** Smoke Testing has a paid invoice #000012 for **$100,000.00**; it looks like leftover test data.
- Sidebar navigation does **not** always reset the tab: after a `?invoiceType=past` deep link, clicking My Invoices in the sidebar reopened the Paid tab. The tests always click the Unpaid tab first.

### Observations to raise with the team (found 2026-10-26, not asserted as bugs)
| # | Observation | Why it matters |
|---|---|---|
| 1 | Searching `#000020` returns nothing, although the table displays the number as `# 000020`. | Users will copy what they see. |
| 2 | A Start Date after the End Date silently returns an empty list. There's no validation message. | Looks like "no invoices" rather than a bad filter. |
| 3 | Typing an invalid date (e.g. `abc`) stays in the field and is ignored without an error. | Same as above. |
| 4 | `?invoiceType=<anything unknown>` opens the **Paid** tab. | Expected the default (Unpaid). |
| 5 | Column headers look like table headers but can't be clicked to sort. | Usability; confirm if sorting is planned. |
| 6 | Amounts and dates are not searchable. Only invoice number and customer name are. | Confirm intended search scope. |
