# Super Admin — Platform Fee Report Test Cases

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 20 · 🐞 Bug: 3
> - **2026-12-15:** PSFR006 (and PSFR004/PSFR011) fixed: they timed out when the Start Date change landed while the page was still busy after opening and was ignored. `loadRange()` now clears and re-enters each date until its reload happens (12/12 on repeat). PSFR024 passed unexpectedly in one full run that day but failed as expected (bug reproduced) in the next, so the bug is intermittent, not fixed; it stays a known bug.
> - **2026-12-04:** GO and Auto Refresh were removed from the page; changing a date reloads the report by itself. PSFR002, PSFR004–006 and PSFR011 updated; PSFR022 retired. New known bug PSFR024.
> - **2026-12-01:** PSFR010: the cards show "-" placeholders until the (empty) report is applied; the test now polls the cards.
> - PSFR014: fixed 2026-11-18 — the rows sort correctly; the icon check moved to the new PSFR023, a known bug (icons stay on the neutral "sort" icon)
<!-- run-status:end -->

## Test Suite Information
- **Module:** Platform Fee Report (Super Admin portal, org-scoped; sidebar Reports › Platform Fee Report)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/platform-fee-report/platformfeereport.spec.ts`
- **Page Object:** `Pages/superadmin/platform-fee-report/PlatformFeeReportPage.ts`
- **Locators:** `locators/superadmin/platform-fee-report/PlatformFeeReportLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl`)
- **Page URL:** `/reports/platform-fee-report`
- **Total Test Cases:** 23 (PSFR001–PSFR021, PSFR023, PSFR024; PSFR022 retired)
- **Created:** 2026-11-04

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 20 | PSFR001–PSFR006, PSFR008–PSFR021 |
| 🐞 Automated as known bug (`test.fail`) | 3 | PSFR007, PSFR023, PSFR024 |

Last run 2026-11-04: 22/22 as expected (21 passed, 1 known bug failed as expected).

## Test Data
- **Org:** `config.superadminOrgs.readOnlyOrg` = **"Nauman Umer Property"**. It has only 3 real platform fees, all in October 2026. The default range (today) is empty.
- **Mocked data set (`FEES` in the spec):** 25 fees, one per day from 2026-10-01, cycling through the 4 payment methods, 3 statuses, 3 fee labels and 2 fee types. Cards, paging, sorting, search, filters, columns and export run against it, by answering `GET /payments/partner-fees/report` with `mockReport()`.
- **Live data:** PSFR011 loads October 2026 and checks the cards and table against the API response.
- **No writes:** the page makes none. PSFR021 downloads the CSV into Playwright's temporary folder, reads it and deletes it.
- Filter and Show/Hide Columns tests run in a `retries: 2` describe block. They use the same report-shell panels as Transaction Register, whose clicks can intermittently crash the headed browser on this machine.

## Feature Overview
- **Header:** title "Platform Fee Report", breadcrumb Home > Platform Fee Report.
- **Date range:**
  - Quick ranges: Today, Yesterday, This Week, Last Week, This Month, Last Month. Weeks run Sunday to Saturday. The chosen button is highlighted (`btn-primary`).
  - Start Date\* and End Date\* (date inputs). Each limits the other (End `min` = Start, Start `max` = End). Changing a date reloads the report (no GO button since 2026-12-04).
  - An empty Start shows "Start date required" and does not reload. End before Start does not reload, with no message.
  - The page opens on today.
- **Auto Refresh:** removed (seen 2026-12-04).
- **API:**
  - `GET /payments/partner-fees/report?FromUtc=<start>T00:00:00.000Z&ToUtc=<end, local end of day in UTC>`
  - Each load also calls `GET /payments/gateway-transactions`, which returns 501 on dev (see Observations).
- **Total Platform Fees card:**
  - Sum of `reportedFeeAmount` per payment method (Credit Card, Debit Card, ACH, Other), plus the overall Total.
  - Counts of Pending / Approved / Declined fees.
- **Average Platform Fees card:** each method's total divided by its fee count ($0.00 when none), plus Total / all fees.
- **Table:**
  - Columns: Customer Email, Transaction ID, Fee Label, Payment Method (raw API value, e.g. "CreditCard"), Fee Type, Fee Amount (`reportedFeeAmount`, $x.xx), Transaction Status, Date (MM/DD/YYYY hh:mm:ss AM/PM, local time).
  - 10 rows per page, newest first. "Showing x to y of N results". First / Previous / numbered pages / Next / Last.
  - Every column sorts: ascending first (`fa-sort-up`), then descending (`fa-sort-down`).
  - With no fees: "No data found for the selected filters", and no table.
- **Search:** filters the table by customer email or transaction ID.
- **Filter:**
  - Field choices: Fee Label, Fee Type and Payment Method. The Value select is disabled until a field is chosen, then offers that field's distinct values.
  - Add creates a "Field: Value" chip and shows a count on the Filter button. Filters combine. "Clear all" removes them.
- **Show/Hide Columns:** one checkbox per column, all checked; unchecking hides that column; Reset restores all.
- **Export to CSV:** `partner-fee-report-<today>.csv`.
  - Every fee in the range, not just the current page, newest first, all values quoted.
  - Fee Amount is the raw number (e.g. "37.5"). Date is the UTC ISO timestamp.

## Test Cases

### Layout and date range
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSFR001 | Route and header | Sidebar link → `/reports/platform-fee-report`; title and breadcrumb Home > Platform Fee Report |
| ✅ Automated | PSFR002 | Opening state | Start = End = today; 6 quick ranges; "Start Date\*" / "End Date\*"; no GO button and no Auto Refresh |
| ✅ Automated | PSFR003 | Quick ranges | Each fills the expected Start/End (weeks Sun–Sat), requests `FromUtc=<start>T00:00:00.000Z`, and is highlighted |
| ✅ Automated | PSFR004 | Manual range | Entering 2026-10-01 → 2026-10-12 requests that range by itself; End `min` = Start, Start `max` = End |
| ✅ Automated | PSFR005 | Empty start | "Start date required"; the report is not reloaded |
| ✅ Automated | PSFR006 | End before start | The report is not reloaded |
| 🐞 Bug | PSFR007 🐞 | One-day window | **Expected:** ToUtc − FromUtc = 24 h − 1 ms. **Actual:** FromUtc is UTC midnight but ToUtc is the local end of day in UTC (e.g. `T18:59:59.999Z` at UTC+5), so the window is 19 h on this machine |

### Summary cards
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSFR008 | Total card (mocked) | Per-method sums of `reportedFeeAmount`, overall Total, Pending/Approved/Declined counts; note text |
| ✅ Automated | PSFR009 | Average card (mocked, no "Other" fees) | Per-method average, Total average, "Other" = $0.00; note text |
| ✅ Automated | PSFR010 | Empty range (mocked) | Every amount $0.00, counts 0; "No data found for the selected filters"; no table |
| ✅ Automated | PSFR011 | Live October 2026 | Cards and first page of rows equal values computed from the API response (skipped if there are no fees) |

### Table
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSFR012 | Columns and first page | 8 columns; first 10 fees newest first, formatted; "Showing 1 to 10 of 25 results" |
| ✅ Automated | PSFR013 | Pagination | Page 1 active, First/Previous disabled; page 2 = rows 11–20; Last = rows 21–25 with Next disabled; Previous → 2; First → 1 |
| ✅ Automated | PSFR014 | Sorting | Every column: first click sorts ascending, second click descending (amounts numeric, dates chronological). Icons are checked in PSFR023 |
| ✅ Automated | PSFR015 | Search | Transaction ID or email → that single row, "Showing 1 to 1 of 1 results"; no match → no rows; clearing restores all |
| ✅ Automated | PSFR016 | Cards vs search | Searching narrows the table, but the cards keep the full-range totals (documents current behavior) |

### Filter and Show/Hide Columns (retries: 2)
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSFR017 | Filter panel | Fields Fee Label / Fee Type / Payment Method; Value disabled until a field is chosen, then lists that field's distinct values (sorted) |
| ✅ Automated | PSFR018 | Add filter | Payment Method = ACH → chip "Payment Method: ACH", Filter button shows 1, only ACH fees listed |
| ✅ Automated | PSFR019 | Combine and clear | Fee Label = Fee 0 + Fee Type = Fixed → 2 chips, only matching fees; "Clear all" → no chips, all 25 fees |
| ✅ Automated | PSFR020 | Show/Hide Columns | 8 checkboxes all checked; unchecking Transaction ID hides it; Reset restores all |

### Export and auto refresh
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSFR021 | Export CSV | `partner-fee-report-<today>.csv`; quoted header row; all 25 fees (even when on page 2), newest first; raw amounts and UTC ISO dates |
| 🐞 Bug | PSFR024 🐞 | Date changed while loading | **Steps:** change Start Date, then End Date before the report finishes loading. **Expected:** the report loads the range on screen. **Actual:** the End Date change is ignored; the page shows the new dates with the previous range's figures |
| 📝 Retired 2026-12-04 (Auto Refresh removed from the page) | PSFR022 | Auto refresh | "30 sec" + GO → the same range is requested again after about 30 s; reset to None afterwards |
| 🐞 Bug | PSFR023 🐞 | Sort icon direction | **Expected:** after one click on Transaction ID / Fee Amount the header icon is `fa-sort-up`, after a second click `fa-sort-down`. **Actual (2026-11-18):** the icon stays on the neutral `fa-sort` while the rows do sort. Same bug as Transaction Register TSPR031. Automated with `test.fail()` |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSFR007 | The report window mixes time zones: FromUtc is the start date at UTC midnight, but ToUtc is the end date's local end of day converted to UTC. At UTC+5 every range is 5 hours short at the end, so fees from the last 5 hours of the last day are missing. The page's own gateway-transactions call uses `23:59:59.999Z`. | 2026-11-04 |

## Observations (not filed as bugs)
- **Failing gateway call on every load:** `GET /payments/gateway-transactions` returns 501 ("No payment gateway adapter is registered for provider code 'Deluxe QA'"). The page doesn't show an error, and nothing on the page appears to use it.
- **Search doesn't match the status column:** "Declined" (a visible Transaction Status) finds nothing, while email and transaction ID work.
- **A search with no matches shows nothing:** no "no results" message, while an empty date range shows "No data found for the selected filters".
- **The cards ignore search and filters:** they always show the whole date range.
- **Payment Method shows raw API values** ("CreditCard", "DebitCard") in the table, the filter and the CSV, while the cards say "Credit Card" / "Debit Card".
- **End Date has no upper limit:** future dates are accepted.

## Not Automated
- Auto Refresh intervals other than 30 sec (too slow to wait for).
- Org scoping across other orgs (the report reads the current org; only Nauman Umer Property has fees).
