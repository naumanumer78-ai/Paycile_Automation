# Super Admin — Autopay Report Test Cases

<!-- run-status:start -->
> **Run status (2026-12-15, dev):** ✅ Automated: 23 · 🐞 Bug: 2 (25/25 as expected)
> - **2026-12-15:** PSAR002 / PSAR016 / PSAR019 fixed. Outcome is no longer a native `<select>`: it's a dropdown (toggle button `#autopayOutcome` + menu `.outcome-menu .dropdown-item`, chosen item `.active`). Options, request parameters and behavior are unchanged, so this is a UI change, not a bug. PSAR016 now also checks the menu closes and the toggle shows the choice; PSAR019 checks the toggle and search box keep their values.
<!-- run-status:end -->

## Test Suite Information
- **Module:** Autopay Report (Super Admin portal, org-scoped; sidebar Reports › Autopay Report)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/autopay-report/autopayreport.spec.ts`
- **Page Object:** `Pages/superadmin/autopay-report/AutopayReportPage.ts`
- **Locators:** `locators/superadmin/autopay-report/AutopayReportLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl`)
- **Page URL:** `/reports/autopay`
- **Total Test Cases:** 25 (PSAR001–PSAR025)
- **Written:** 2026-11-06

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 23 | PSAR001–PSAR005, PSAR007–PSAR010, PSAR012–PSAR025 |
| 🐞 Automated as known bug (`test.fail`) | 2 | PSAR006, PSAR011 |

## Test Data and Write Policy
- **The page is read-only.** It makes two GETs and no writes:
  - `GET /api/v1/payments/autopay-attempts?FromUtc&ToUtc[&Outcome][&Search]&Page&PageSize=10` returns `{ items, totalCount, page, pageSize, summary }`.
  - `GET /api/v1/payments/autopay-attempts/{id}` returns the detail.
- **No auto-pay data exists on dev.** Nauman Umer Property returns 0 for every range from 2025-01-01, every outcome, and even "Autopay Enabled".
- **So the data tests answer both GETs from `ATTEMPTS`:** 23 attempts (3 pages) cycling Succeeded / Failed / Skipped / Disabled, one without customer, account or invoice, plus two full details (a failed card attempt and a successful ACH one). The mock filters by `Outcome` / `Search` and pages by `Page`, like the server.
- **PSAR010 is the one live test.** It checks the cards and rows against whatever the API returns for Last Month.
- **Expected behaviour comes from the page's source** (read 2026-11-06), because the table and detail modal can't be seen without data.
- **Org:** `config.superadminOrgs.readOnlyOrg` (Nauman Umer Property).

## Feature Overview
- **Header:** title "Autopay Report", breadcrumb Home > Autopay Report.
- **Date range:**
  - Quick ranges Today / Yesterday / This Week / Last Week / This Month / Last Month (weeks Sunday–Saturday). The chosen one is highlighted (`btn-primary`), and they are disabled while loading.
  - Start Date / End Date (`#autopayStartDate`, `#autopayEndDate`). There is **no GO button**: a change reloads at once and clears the quick-range highlight.
  - Each date limits the other in the calendar (`min` / `max`).
  - An empty date shows "Start Date is required" / "End Date is required", sends nothing and disables Outcome.
  - Requests ask for full UTC days: `<start>T00:00:00.000Z` to `<end>T23:59:59.999Z`. Opens on today.
- **Outcome:** dropdown since 2026-12-15 (toggle button `#autopayOutcome` showing the choice, menu items `.outcome-menu .dropdown-item`; was a native select) with All outcomes / Succeeded / Failed / Skipped / Disabled. It is sent as `Outcome=` ("All outcomes" sends none) and goes back to page 1.
- **Cards:** Autopay Enabled, Succeeded, Failed, Skipped, Disabled and Success Amount.
  - Taken straight from the API's `summary`, not counted from the rows. They show "-" while loading.
  - Colours: Autopay Enabled blue, Succeeded and Success Amount green, Failed red.
- **Search:** "Search customer, invoice #, failure...".
  - Debounced 300 ms, trimmed, and sent as `Search=`. Goes back to page 1.
  - A "Clear search" button appears while there is text.
  - Outcome and search are kept when the dates change.
- **Table:**
  - Columns: Date (Angular medium, local), Customer, Account, Invoice #, Amount, Outcome badge, Attempt #, Failure Code, Message. Missing values show "-".
  - Badges: Succeeded `bg-success`, Failed `bg-danger`, Disabled `bg-dark`, Skipped `bg-light text-dark border`.
  - The Message cell is truncated, with the full text in `title`.
  - The order is as returned. Columns don't sort.
  - "Showing x to y of N Records".
  - `ngb-pagination` (First / Previous / pages / Next / Last) appears only above 10 rows. Each page is a new request.
- **Empty:** "No auto-pay matches the selected filters." with no table.
- **Error:** a red toast with the API's `error`, falling back to "Failed to load the auto-pay report.".
- **AutoPay Detail (row click; only when the row has an `autopayAttemptId`):**
  - **General:** Outcome badge, Date, Customer, Account, Attempt #, Amount; then Failure Code, Retryable (Yes / No), Failure Message and Payment ID when present; Schedule ID. Payment ID and Schedule ID each have a copy button, with toasts "Payment ID copied." / "Schedule ID copied.".
  - **Invoice:** Invoice #, Status, Invoice Date, Due Date, Subtotal, Adjusted Amount, Amount Paid, Balance Due, Memo.
  - **Payment Instrument:**
    - Card: Card Type, Card Number "•••• •••• •••• 1234", Cardholder Name.
    - ACH: Type "ACH", Account Number, Account Holder.
  - **Billing Address:** Address (+ line 2), City/State/Zip, Country, Email.
  - **Charges:** table of Description / Total / Paid.
  - A section is hidden when its data is missing.
  - Closes with the footer Close or the header X.
  - A failed load shows a toast (API error or "Failed to load the auto-pay attempt detail.") and closes the modal.

## Test Cases

### Layout, dates and outcome
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAR001 | Route and header | Sidebar link → `/reports/autopay`; title and breadcrumb Home > Autopay Report |
| ✅ Automated | PSAR002 | Opening state | Start = End = today; Today highlighted; labels "Start Date*" / "End Date*"; Outcome dropdown lists its options, toggle shows "All outcomes" and that item is active; request is exactly today's full UTC day, `Page=1&PageSize=10`, no Outcome / Search |
| ✅ Automated | PSAR003 | Quick ranges | Each fills the expected dates (weeks Sun–Sat), requests that full UTC range and is the only one highlighted |
| ✅ Automated | PSAR004 | Manual date | Changing Start reloads at once with the new range; no quick range highlighted; End `min` / Start `max` follow the other date |
| ✅ Automated | PSAR005 | Cleared date | Clearing Start, then End: "<Date> is required", no request, Outcome disabled; a quick range re-enables it |
| 🐞 Bug | PSAR006 🐞 | Inverted range | **Expected:** a Start Date after the End Date is rejected. **Actual:** it is requested and shown as "No auto-pay matches" |

### Cards and states
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAR007 | Cards | The six cards equal the API summary (Success Amount as currency) with their colour classes |
| ✅ Automated | PSAR008 | Empty range (mocked) | Cards 0 / $0.00; "No auto-pay matches the selected filters."; no table or "Showing" line |
| ✅ Automated | PSAR009 | Load error (mocked 422 / 500) | Toast with the API's error; with no error body, "Failed to load the auto-pay report."; no empty-state text |
| ✅ Automated | PSAR010 | Live org | Last Month: cards equal the live summary; rows match the API, or the empty state when there are none |
| 🐞 Bug | PSAR011 🐞 | Failed reload | **Expected:** after a failed load the previous range's data is cleared. **Actual:** the old rows, "Showing" line and cards stay under the new dates; only a toast appears |

### Table (mocked)
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAR012 | Columns and first page | 9 columns; first 10 attempts formatted (dates, currency, "-" for missing values); "Showing 1 to 10 of 23 Records" |
| ✅ Automated | PSAR013 | Badges and message | Badge text and class per outcome; Message cell `title` = full failure message ("" when none) |
| ✅ Automated | PSAR014 | Pagination | Page 1 active, First / Previous disabled; page 2 requests `Page=2` → rows 11–20; Last → `Page=3`, rows 21–23, Next disabled; First → page 1 |
| ✅ Automated | PSAR015 | No pagination ≤ 10 | 10 attempts → "Showing 1 to 10 of 10 Records" and no pagination |

### Outcome and search (mocked)
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAR016 | Outcome filter | From page 2, each outcome requests `Outcome=<value>&Page=1` and lists only those; the menu closes and the toggle shows the choice; cards still show the API summary; "All outcomes" drops the parameter |
| ✅ Automated | PSAR017 | Search | From page 2, typing sends one request `Search=<term>&Page=1`; spaces are trimmed; "Clear search" appears, empties the box and reloads without Search |
| ✅ Automated | PSAR018 | No match | "No auto-pay matches the selected filters."; no rows |
| ✅ Automated | PSAR019 | Filters kept | After Outcome = Failed and a search, a quick range and a typed date both keep `Outcome` and `Search`, and the toggle / search box still show them |

### Detail modal (mocked)
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAR020 | General | Row click loads `/autopay-attempts/{id}`; "AutoPay Detail"; sections General / Invoice / Payment Instrument / Billing Address / Charges; every General field of the failed attempt (Retryable "Yes"); red Outcome badge |
| ✅ Automated | PSAR021 | Invoice, card, billing, charges | All Invoice fields (dates as "Oct 1, 2026", currency, Memo); card instrument; "1 Main St, Suite 4" / "Austin, TX 73301" / Country / Email; charge rows |
| ✅ Automated | PSAR022 | ACH and success | ACH: only General and Payment Instrument; Type "ACH", Account Number, Account Holder; Payment ID shown; no Failure Code / Retryable / Failure Message |
| ✅ Automated | PSAR023 | Copy IDs | "Copy schedule ID" and "Copy payment ID" put each ID on the clipboard with their toasts |
| ✅ Automated | PSAR024 | Detail error | 404 with error → that toast and the modal closes; 500 with no body → "Failed to load the auto-pay attempt detail." |
| ✅ Automated | PSAR025 | Close / no ID | The header X closes the modal; a row without an `autopayAttemptId` doesn't open one |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSAR006 | A typed Start Date after the End Date is sent to the API (only empty dates are checked) and reported as "No auto-pay matches the selected filters." | 2026-11-06 |
| PSAR011 | When a reload fails, the page only shows a toast and keeps the previous range's rows, "Showing" line and cards under the new dates | 2026-11-06 |

## Observations (not filed as bugs)
- **No auto-pay attempts on dev** for Nauman Umer Property, for any range or outcome.
- **The Payment Instrument section can show empty.** It is shown when the instrument has `maskedNumber` or `expiry`, but neither field is ever displayed, so an instrument with only those gets an empty section.
- **The cards ignore the Outcome filter on the page side.** They show whatever `summary` the API returns, so whether they follow the filter depends on the server. That couldn't be checked without data.

## Not Automated
- Real auto-pay attempts. Creating one means saving a real schedule on the customer portal, which can't be switched off there (see the Auto Payment page notes).
- Server-side search and outcome matching. These are tested only as request parameters, because dev has no data to search.
