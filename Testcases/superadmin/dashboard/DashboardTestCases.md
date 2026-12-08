# Super Admin — Dashboard Test Cases

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 14 · 🐞 Known bug (`test.fail`): 1
> - **2026-12-01:** PSAD015: built the URL as "//dashboard" and waited a fixed 3 s; now uses `new URL()` and polls up to 45 s for the sign-in redirect.
<!-- run-status:end -->

## Test Suite Information
- **Module:** Dashboard (Super Admin / Finance Portal)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/dashboard/dashboard.spec.ts`
- **Page Object:** `Pages/superadmin/dashboard/DashboardPage.ts`
- **Locators:** `locators/superadmin/dashboard/DashboardLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl` + `/dashboard`)
- **Organization:** Nauman Umer Property (`config.superadminOrgs.readOnlyOrg`, real data)
- **Total Test Cases:** 15 (PSAD001–PSAD015), rewritten 2026-11-18

> **Rewrite (2026-11-18).** The dashboard was redesigned (first seen 2026-11-12): the old
> "System Administration" view (Total Organizations / Users / System Health / Last Backup,
> Organization Management, Recent System Activities, Quick Actions) is gone. The old PSAD001–024
> were replaced by the cases below. The old sidebar-link checks (PSAD011–019) were not carried
> over: each page's own suite already opens its page from the sidebar.

## Feature Overview
The dashboard is a **read-only org metrics page** for the organization picked in the header.
Everything on it comes from one call:
`GET /api/v1/dashboard/metrics?accountId=<id>&days=<7|30|90>&months=12`, or
`…&months=12&fromUtc=<start>T00:00:00.000Z&toUtc=<end>T23:59:59.999Z` for a custom range.

1. **Header card:** the org name, plus two pickers:
   - **Viewing metrics for**: the org root first, then its sub-accounts from `/api/v1/accounts/tree`, indented with one "— " per level (e.g. "— Residential", "— — Sub Residential").
   - **Trend lookback**: Last 7 days, Last 30 days (default), Last 90 days, Custom range... A custom range shows Start date / End date inputs and an **Apply** button.
2. **Metric cards:** TOTAL CUSTOMERS (with "+N new (last N days)"), ACTIVE CONTRACTS, REVENUE, SETTLEMENT RATE (`N/A` when there is no rate).
3. **Alert cards:** "N Overdue Invoices / Total outstanding: $X", "Payment Trends / N payments (last N days)" (the sum of `paymentTrend` counts), "X% Failed Rate / Declined/returned gateway payments" (`N/A` when there is no rate).
4. **Charts:** Revenue Trend, Revenue by Service, Contract Status, Payment Status, Payment Method Mix. A card with nothing to plot shows a message instead of a chart.
5. **Overdue Invoice Aging:** 0-30 / 31-60 / 61-90 / 90+ days, each as "count · $amount".
6. **Recent Payments:** a table with Date / Customer / Amount / Status, newest first (the API sends the latest 8).
7. **Top Accounts by Revenue:** account name and amount, highest first. Empty: "No revenue recorded yet."

Live numbers change all the time (new payments arrive during a run), so every test compares the page with the metrics response it was rendered from. The empty state uses a mocked response.

## Test Cases
| Status (2026-11-18) | ID | Title | Priority |
| --- | --- | --- | --- |
| ✅ Automated | PSAD001 | Dashboard loads for the selected organization with its header and four metric cards | P0 |
| ✅ Automated | PSAD002 | "Viewing metrics for" starts on the organization and lists its sub-accounts indented by tree level | P1 |
| ✅ Automated | PSAD003 | Trend lookback offers 7/30/90 days and a custom range, and defaults to the last 30 days | P1 |
| ✅ Automated | PSAD004 | The four metric cards show the values from the metrics API for the last 30 days | P0 |
| ✅ Automated | PSAD005 | Alert cards show overdue invoices, the payment count and the failed rate from the API | P1 |
| ✅ Automated | PSAD006 | Switching Trend lookback to 7 and 90 days reloads the metrics for that period | P1 |
| ✅ Automated | PSAD007 | A custom range needs both dates, then Apply loads that range and labels the cards with it | P1 |
| 🐞 Automated as `test.fail()` — known bug | PSAD008 | A custom range with Start date after End date cannot be applied | P2 |
| ✅ Automated | PSAD009 | Choosing a sub-account in "Viewing metrics for" loads that account's metrics | P1 |
| ✅ Automated | PSAD010 | The five chart cards are shown, each with a chart or an empty message | P2 |
| ✅ Automated | PSAD011 | Overdue Invoice Aging shows each bucket's count and amount from the API | P2 |
| ✅ Automated | PSAD012 | Recent Payments lists the API's latest payments with date, customer, amount and status | P1 |
| ✅ Automated | PSAD013 | Top Accounts by Revenue lists the accounts and amounts from the API, highest first | P2 |
| ✅ Automated | PSAD014 | An account with no activity shows zeros, N/A rates and "No revenue recorded yet." (mocked) | P2 |
| ✅ Automated | PSAD015 | An unauthenticated user is redirected away from the dashboard | P1 |

---

## Test Case Details
**Common setup:** switch to Nauman Umer Property in the header, then open `/dashboard` and keep the metrics response the page was rendered from.

### TC PSAD001 — Dashboard loads for the selected organization
**Steps:** Open the dashboard.
**Expected:** URL path is `/dashboard`; the header card shows "Nauman Umer Property", "Viewing metrics for" and "Trend lookback"; the API returns that org (`accountName`, `isOrganizationRoot: true`); the metric cards are TOTAL CUSTOMERS, ACTIVE CONTRACTS, REVENUE, SETTLEMENT RATE.

### TC PSAD002 — Account picker lists the org and its sub-accounts
**Steps:** Read the "Viewing metrics for" options.
**Expected:** The first option is the org and it is selected; there is at least one more option; every other option is "— " × depth + name of an account in `/api/v1/accounts/tree` with that depth (e.g. "— Commercial", "— — Sub Residential", "— — — sub sub child"); the metrics call used the root account's ID.

### TC PSAD003 — Trend lookback options and default
**Expected:** Options are exactly Last 7 days, Last 30 days, Last 90 days, Custom range...; Last 30 days is selected; the first metrics call has `days=30&months=12`.

### TC PSAD004 — Metric cards match the API (last 30 days)
**Expected:** TOTAL CUSTOMERS = `totalCustomers` (caption "+`newCustomers` new (last 30 days)" when above 0); ACTIVE CONTRACTS = `activeContracts`; REVENUE = `revenue` as `$1,234.00` with caption "last 30 days"; SETTLEMENT RATE = `settlementRatePercent` as e.g. "83.3%" (or "N/A" when null), caption "last 30 days".

### TC PSAD005 — Alert cards match the API
**Expected:** "`overdueInvoiceCount` Overdue Invoices" + "Total outstanding: `overdueInvoiceAmount`"; "Payment Trends" + "N payments (last 30 days)" where N = sum of `paymentTrend[].count`; "`failedPaymentRatePercent`% Failed Rate" (or "N/A Failed Rate") + "Declined/returned gateway payments (last 30 days)".

### TC PSAD006 — 7 and 90 day lookback
**Steps:** Pick Last 7 days, then Last 90 days.
**Expected:** Each pick sends a metrics call with `days=7` / `days=90`, and the metric cards show that response with captions "last 7 days" / "last 90 days".

### TC PSAD007 — Custom range
**Steps:**
1. Pick Custom range....
2. Check the Apply button.
3. Fill Start date `2026-11-01`, then End date `2026-11-10`.
4. Click Apply.
**Expected:** Start date / End date inputs appear. Apply stays disabled until both dates are filled. Apply sends `fromUtc=2026-11-01T…&toUtc=2026-11-10T…` and no `days`. The cards show that response with the caption "Nov 1, 2026 – Nov 10, 2026".

### TC PSAD008 — Start date after End date 🐞
**Steps:** Custom range..., Start `2026-11-12`, End `2026-11-10`.
**Expected:** The range can't be applied (Apply disabled or an error).
**Actual (2026-11-18):** Apply stays enabled and no message is shown. Automated with `test.fail()`; remove it once fixed.

### TC PSAD009 — Sub-account metrics
**Steps:** Pick the first sub-account in "Viewing metrics for".
**Expected:** A metrics call with that `accountId`; the response is for that account (`accountName` matches the option without its "— " indent, `isOrganizationRoot: false`); the metric cards show it.

### TC PSAD010 — Chart cards
**Expected:** Cards titled Revenue Trend, Revenue by Service, Contract Status, Payment Status, Payment Method Mix are shown; each has one chart (canvas), or a message when there is nothing to plot (Revenue by Service had no chart on 2026-11-18: no revenue in the last 30 days).

### TC PSAD011 — Overdue Invoice Aging
**Expected:** Lines are "0-30 days", "count · $amount", … for each `overdueInvoiceAging` bucket in order; the bucket counts add up to `overdueInvoiceCount`.

### TC PSAD012 — Recent Payments
**Expected:** Columns Date / Customer / Amount / Status; one row per `recentPayments` item: date as "Oct 13, 2026" (local), customer name, amount as `$1,600.00`, status; newest first.

### TC PSAD013 — Top Accounts by Revenue
**Expected:** Name and amount for each `topAccountsByRevenue` item, in order, highest amount first (2026-11-18: Commercial $17,630.00, Bahria Heights $6,626.80, child residential $5,000.00).

### TC PSAD014 — No activity (mocked)
**Steps:** Answer the metrics call with the live response changed to: revenue 0, no rates, no overdue invoices, zero payments, no top accounts.
**Expected:** REVENUE "$0.00", SETTLEMENT RATE "N/A"; "0 Overdue Invoices" + "Total outstanding: $0.00"; "0 payments (last 30 days)"; "N/A Failed Rate"; Top Accounts shows "No revenue recorded yet."

### TC PSAD015 — Unauthenticated access
**Expected:** In a fresh browser, opening `/dashboard` ends on a URL without `/dashboard`.

## Observations
| # | Observation | Why it matters |
|---|---|---|
| 1 | **Bug (PSAD008):** a custom range with Start date after End date can still be applied; no message. | The user can request an impossible range. |
| 2 | The custom range is sent as UTC midnight of the picked dates (`2026-11-01T00:00:00.000Z` … `2026-11-10T23:59:59.999Z`), not the user's local midnight. | Same family as the Platform Fee Report time-zone bug (PSFR007); not asserted as a bug here. |
| 3 | With a custom range the TOTAL CUSTOMERS card drops its "+N new" caption. | Minor inconsistency. |
