# Super Admin — Transaction Register Test Cases

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 27 · 🐞 Bug: 4
> - TSPR016: fixed 2026-11-18 — the rows sort correctly; the icon check moved to the new TSPR031, a known bug (icons stay on the neutral "sort" icon)
<!-- run-status:end -->

## Test Suite Information
- **Module:** Transaction Register (Super Admin portal, org-scoped; sidebar Reports › Transaction Register)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/transaction-register/transactionregister.spec.ts`
- **Page Object:** `Pages/superadmin/transaction-register/TransactionRegisterPage.ts`
- **Locators:** `locators/superadmin/transaction-register/TransactionRegisterLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl`)
- **Page URL:** `/reports/transaction-register` (also `?date=YYYY-MM-DD&search=…`)
- **Total Test Cases:** 31 (TSPR001–TSPR031)
- **Rewritten:** 2026-11-04 for the redesigned page (gateway transactions). The July 2026 suite tested the old insurance register (Premium / Claim / Refund cards, Claim Summary, Escrow Accounts, 13 columns, Auto Refresh). Those elements no longer exist, and its IDs were reused.

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 27 | TSPR001–TSPR005, TSPR007–TSPR018, TSPR020–TSPR029 |
| 🐞 Automated as known bug (`test.fail`) | 4 | TSPR006, TSPR019, TSPR030, TSPR031 |

Last run 2026-11-04: 30/30 as expected (27 passed, 3 known bugs failed as expected).

## Test Data and Write Policy
- **No transaction data exists on dev.** The page's only data source, `GET /payments/gateway-transactions?fromUtc&toUtc`, returns:
  - **501** for Nauman Umer Property: "No payment gateway adapter is registered for provider code 'Deluxe QA'."
  - **422** for orgs without a gateway: "No active payment gateway is configured for this organization."
  - **200 with no rows** for the orgs that work (MSG Payment Systems, Palm Properties), even from 2025-01-01.
- **So the data tests answer that GET with `TXNS`:** 14 fixed transactions. They cover card and ACH, payments and refunds, settled and unsettled, and Approved / Pending / Declined / Voided, with one fully detailed card transaction and one without a transaction ID. TSPR010 is the one live test: it accepts either real data or the gateway's error.
- **Expected values are computed with the page's own rules,** read from the page's source on 2026-11-04 because the table, detail panel and actions can't be seen without data.
- **Cancel and Refund move real money** through the payment gateway. Every test that can reach them uses `interceptWrites()`, which records every non-GET call and returns a fake success.
- **Org:** `config.superadminOrgs.readOnlyOrg` (Nauman Umer Property).

## Feature Overview
- **Header:** title "Transaction Register", breadcrumb Home > Transaction Register.
- **Date range:**
  - Quick ranges Today / Yesterday / This Week / Last Week / This Month / Last Month (weeks Sunday–Saturday). The chosen one is highlighted (`btn-primary`).
  - Start Date and End Date. There is **no GO button**: changing either date reloads at once and clears the quick-range highlight.
  - Each date limits the other in the calendar (`min` / `max`).
  - Requests ask for full UTC days: `fromUtc=<start>T00:00:00.000Z`, `toUtc=<end>T23:59:59.999Z`.
  - Opens on today.
  - `?date=D` opens D−1 to D+1; `?search=` pre-fills the search.
- **Cards:**
  - **Transactions:** number of listed rows.
  - **Payments:** sum of amounts for non-refunds.
  - **Refunds:** sum of amounts where `paymentType` contains "credit" or "refund".
  - **Net Volume:** Payments − Refunds; green, or red when negative.
  - **Processing Fees:** sum of `processingFee`.
  - Voided / failed transactions (outcome other than Approved or Pending) are counted but excluded from all amounts. The cards follow the search and filters.
- **States:**
  - "No transactions found for the selected date range." when the range is empty.
  - An API error shows a red toast with the API's `error`, falling back to "Failed to load the transaction register from the gateway.".
- **Toolbar:**
  - Filter button (a badge shows the count of active filters).
  - Search: "Search transactions...", with a "Clear search" button. Matches transaction ID, reference number, status, card type, type label, date and amount.
- **Filter:**
  - Fields Status / Type / Settlement Status. Value is disabled until a field is chosen, and Add is disabled until both are set.
  - Add closes the panel. Each filter shows a "Field: Value" chip with a remove icon, plus "Clear all".
  - Values of the same field are combined with OR; different fields with AND.
- **Table:**
  - Columns: Date ("Oct 2, 2026, 8:01:00 PM", local), Transaction ID ("-" when missing), Type ("Card Payment", "ACH Refund", "Card Authorization", …), Amount, Fee ("-" when missing), Status (outcome; a declined row's `title` is the gateway reason), Settlement Status badge (Settled green / Pending yellow / Not Applicable grey), Actions.
  - 10 per page, newest first. "Showing x to y of N transactions". Pagination appears only above 10.
  - Only Date, Amount and Settlement Status sort (first click ascending; Date starts descending).
- **Row actions ("More actions"):**
  - **Refund transaction** when Approved and settled.
  - **Cancel transaction** when Approved and unsettled for cards; for ACH, only on the transaction's day before 3 PM Chicago.
  - Both also need the Payments.Refund / Payments.Void permissions (System Admin has them).
- **Transaction Detail (row click; the Actions cell doesn't open it):**
  - **General:** Transaction Type, Status, Gateway Message (when not Approved), Date, Settlement Status (+ settled date), Transaction ID with "Copy transaction ID" (toast "Transaction ID copied."), Batch Number, Partial Payment, Order ID, Reference Number.
  - **Amounts:** Amount, Original Amount (when different), Processing Fee, Gratuity, Tip.
  - **Payment Instrument** (cards only): Card Type, Card Number "•••• •••• •••• 1234", Cardholder Name, AVS Result, CVV Result.
  - **Billing Address** and **Additional Data** (metadata).
  - **Footer:** Refund / Cancel transaction (same rules as the row menu) and Close.
- **Refund:**
  - Confirm "Refund Transaction": `Refund this transaction "<id>" in full ($x)?` with a Refund button.
  - Sends POST `/payments/gateway-transactions/{id}/refund` `{amount, isAch, tenantGatewayId}`.
  - Toast "Transaction refunded."; the detail closes and the list reloads.
- **Cancel:**
  - Confirm "Cancel Transaction": `Cancel transaction "<id>"? This cannot be undone.` with a "Cancel Transaction" button.
  - Sends POST `…/{id}/cancel` `{isAch, tenantGatewayId}`. Toast "Transaction cancelled.".
- Failed actions show the gateway's error in a toast.

## Test Cases

### Layout and date range
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | TSPR001 | Route and header | Sidebar link → `/reports/transaction-register`; title and breadcrumb Home > Transaction Register |
| ✅ Automated | TSPR002 | Opening state | Start = End = today; Today highlighted; request `today T00:00:00.000Z` → `today T23:59:59.999Z`; labels "Start Date" / "End Date" |
| ✅ Automated | TSPR003 | Quick ranges | Each fills the expected dates (weeks Sun–Sat), requests that full UTC range and is highlighted |
| ✅ Automated | TSPR004 | Manual date | Changing Start reloads immediately with the new range; no quick range highlighted; End `min` / Start `max` follow the other date |
| ✅ Automated | TSPR005 | Cleared date | Clearing Start sends no request |
| 🐞 Bug | TSPR006 🐞 | Inverted range | **Expected:** Start after End is rejected. **Actual:** the inverted range is requested and reported as "No transactions found" |
| ✅ Automated | TSPR007 | Deep link | `?date=2026-10-12&search=<id>` → range 10-11 to 10-13, search pre-filled, only that transaction listed |

### Empty, error and live states
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | TSPR008 | Empty range (mocked) | Cards 0 / $0.00; "No transactions found for the selected date range."; no table or search |
| ✅ Automated | TSPR009 | API error (mocked 422) | Toast with the API's error; no "No transactions found" text; cards zero |
| ✅ Automated | TSPR010 | Live org | Last Month: the cards match the API data if it succeeds, otherwise a toast shows the API's error (on dev: the 501 "Deluxe QA" message) |

### Cards and table (mocked)
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | TSPR011 | Card rules | Transactions = 14; Payments / Refunds / Net Volume / Processing Fees follow the rules above (voided and declined excluded); Net Volume green |
| ✅ Automated | TSPR012 | Negative net | $10 payment + $50 refund → Net Volume "-$40.00" in red |
| ✅ Automated | TSPR013 | Columns and first page | 8 columns; newest 10 rows formatted as above; "Showing 1 to 10 of 14 transactions" |
| ✅ Automated | TSPR014 | Badges and decline reason | Settlement badge classes by state; the declined row's Status cell has `title` "Insufficient funds" |
| ✅ Automated | TSPR015 | Pagination | Page 1 active, First / Previous disabled; Next → rows 11–14 with Next disabled; First → rows 1–10 |
| ✅ Automated | TSPR016 | Sorting | Opens Date descending (newest first); Date toggles to ascending; Amount and Settlement Status sort ascending then descending; the other headers don't change the order. Icons are checked in TSPR031 |
| ✅ Automated | TSPR017 | Search | Transaction ID, reference "REF-1000", type "ach refund" and amount "1200" each find their row; cards follow the search; no match → "No transactions match your search."; Clear search restores all |
| 🐞 Bug | TSPR030 🐞 | Search a displayed amount | **Expected:** "$1,200.00" finds the $1,200 transaction. **Actual:** nothing, because commas are stripped from the values but not from the search text |
| 🐞 Bug | TSPR031 🐞 | Sort icon direction | **Expected:** Date shows sort-down on open and sort-up after one click; Amount shows sort-up, then sort-down. **Actual (2026-11-18):** every sortable header keeps the neutral `sort` icon while the rows do sort. Automated with `test.fail()` |

### Filter (retries: 2)
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | TSPR018 | Filter panel | Fields Status / Type / Settlement Status; Value and Add disabled at first; Type and Settlement values = sorted distinct values; Cancel closes |
| 🐞 Bug | TSPR019 🐞 | Status values | **Expected:** every outcome in the table (Approved, Declined, Pending, Voided). **Actual:** Pending is missing, because Status values only come from transactions with a gateway status message |
| ✅ Automated | TSPR020 | Combine, chips, clear | Type = Card Payment + Settlement = Settled → 2 chips, Filter badge 2, matching rows and cards; removing a chip widens it; Clear all restores everything |
| ✅ Automated | TSPR021 | Same-field OR | Settlement Pending + Not Applicable → all transactions in either state |

### Row actions and detail (writes mocked)
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | TSPR022 | Row menu rules | Settled approved → Refund only; unsettled approved card → Cancel only; declined / pending / voided / unsettled ACH refund → no menu |
| ✅ Automated | TSPR023 | Full detail | All five sections and every field of the detailed card transaction; Refund shown, Cancel hidden; footer Close closes |
| ✅ Automated | TSPR024 | Declined and ACH detail | Declined: Status Declined, Gateway Message "Insufficient funds", Not Applicable, no actions. ACH: no Payment Instrument section, type "ACH Payment" |
| ✅ Automated | TSPR025 | Actions cell and copy | Clicking the Actions cell doesn't open the detail; "Copy transaction ID" puts the ID on the clipboard with "Transaction ID copied." |
| ✅ Automated | TSPR026 | Refund confirm + dismiss | "Refund Transaction" with the full-amount message; Cancel sends nothing |
| ✅ Automated | TSPR027 | Refund (mocked) | One POST `…/{id}/refund` = `{amount, isAch: true, tenantGatewayId}`; "Transaction refunded."; list reloads |
| ✅ Automated | TSPR028 | Cancel (mocked) | From the detail: "Cancel Transaction" confirm; one POST `…/{id}/cancel` = `{isAch: false, tenantGatewayId}`; "Transaction cancelled."; modals close |
| ✅ Automated | TSPR029 | Failed refund (mocked 400) | Toast shows the gateway's error ("Refund rejected by gateway.") |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| TSPR006 | A Start Date after the End Date (typed) is sent to the API and reported as "No transactions found" instead of being rejected | 2026-11-04 |
| TSPR019 | The Status filter only offers outcomes of transactions that also have a gateway status message, so e.g. Pending ones can't be filtered | 2026-11-04 |
| TSPR030 | Searching an amount as displayed ("$1,200.00") finds nothing: commas are stripped from values but not from the search text | 2026-11-04 |
| TSPR031 | Sort icons never show the direction (stay on the neutral `sort` icon); same on Platform Fee Report (PSFR023) | 2026-11-18 |

## Observations (not filed as bugs)
- **No transactions can be seen on dev for any org** (see Test Data). Nauman Umer Property's gateway "Deluxe QA" has no adapter registered on the server.
- **The register only shows a toast for API errors.** Once it fades, the page looks the same as a genuinely empty day (zeros), with no "No transactions found" text either.
- **The ACH cancel window is hard-coded** to the transaction's day before 3 PM America/Chicago, using the viewer's clock.

## Not Automated
- Real refunds or cancels (real money).
- The ACH "same day before 3 PM Chicago" cancel rule (depends on the time of the run).
- Non-System-Admin permission cases (Payments.Refund / Payments.Void).
- End-to-end check that a real customer-portal payment appears in the register (old RTPR021 idea). It needs real money and a gateway that returns data, and dev has neither.

## Removed: Rent Transaction Register (RTPR001–021)
- Removed 2026-11-06. The live sidebar no longer has "Rent Transaction Register"; reports are Platform Fee Report, Transaction Register and Autopay Report. A hard load of `/reports/pm-transaction-register` goes to login.
- No case was carried over. Navigation, quick ranges, the empty state, cards, search, sort, filter and pagination are already covered by TSPR001–021. Auto Refresh and Show/Hide Columns no longer exist.
