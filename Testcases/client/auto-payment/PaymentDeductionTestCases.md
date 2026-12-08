# Auto Payment Test Cases

> **Changes 2026-12-01 (dev):**
> - **2026-12-01:** PCPD017: in All Accounts mode the URL now redirects to Home. This resolves Observation 4 (the full form used to open and Save asked for an account).

## Test Suite Information
- **Module:** Auto Payment (Customer Portal) — sidebar link "Auto Payment" (formerly "Payment Deduction")
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/client/auto-payment/paymentdeduction.spec.ts`
- **Page Object:** `Pages/client/auto-payment/PaymentDeductionPage.ts`
- **Locators:** `locators/client/auto-payment/PaymentDeductionLocators.ts`
- **Total Test Cases:** 18
- **Environment:** Dev (Customer Portal) — test user `TestCustomer@yopmail.com`
- **Page URL:** `https://customerportal.dev.paycile.com/accounts/payment-deduction` (the old `/payment-deduction` redirects to the dashboard)
- **API:** `GET /api/v1/customers/payment-schedules/by-customer?accountId&customerId` (404 = no schedule) · `POST /api/v1/customers/payment-schedules`
- **Last verified live:** 2026-10-28

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCPD001 | Auto Payment page should load from the sidebar after selecting an account | P0 | ✅ Automated |
| PCPD002 | Without a saved schedule autopay should be off with the dates and Save disabled | P1 | ✅ Automated |
| PCPD003 | Switching autopay on should enable the dates and Save; switching it off should reset them | P1 | ✅ Automated |
| PCPD004 | Start Date calendar should block past days and fill the field with the picked day | P2 | ✅ Automated |
| PCPD005 | Saving without a Start Date should show a validation toast and not save | P1 | ✅ Automated |
| PCPD006 | Saving with an End Date before the Start Date should show a validation toast and not save | P1 | ✅ Automated |
| PCPD007 | Saving with only a Start Date should send the schedule and show a success toast | P0 | ✅ Automated (save mocked) |
| PCPD008 | Saving with a Start Date and an End Date should send both dates | P1 | ✅ Automated (save mocked) |
| PCPD009 | A failed save should show the server error in an error toast | P1 | ✅ Automated (save mocked) |
| PCPD010 | A Start Date in the past should be rejected | P1 | 🐞 Automated as `test.fail()` — known bug |
| PCPD011 | The End Date minimum should be the Start Date | P3 | 🐞 Automated as `test.fail()` east of UTC — known bug |
| PCPD012 | A saved enabled schedule should load with autopay on and its dates filled | P1 | ✅ Automated (schedule mocked) |
| PCPD013 | A saved disabled schedule should load with autopay off and its dates read-only | P2 | ✅ Automated (schedule mocked) |
| PCPD014 | The dashboard should show the saved schedule dates | P2 | ✅ Automated (schedule mocked) |
| PCPD015 | Switching off a saved schedule should save it as disabled | P0 | 🐞 Automated as `test.fail()` — known bug |
| PCPD016 | Disable Autopay on the dashboard should turn autopay off | P0 | 🐞 Automated as `test.fail()` — known bug |
| PCPD017 | In All Accounts mode the sidebar link should be hidden and saving should ask for an account | P2 | ✅ Automated |
| PCPD018 | Unauthenticated user should be redirected away from Auto Payment | P1 | ✅ Automated |

### What happened to the old cases
The old suite (PCPD001–015) was written for the pre-redesign page: a "Payment Deduction" link, an Auto Payment *tab*, "Save Preferences" and `/payment-deduction`. Its locators were never verified, and none of it matched the current page.

| Old ID | Now | Why |
|---|---|---|
| PCPD001 | PCPD001 | Updated; checks the real URL and page content instead of `paycile.com`. |
| PCPD002, 003 | Removed | There is no Auto Payment tab any more. |
| PCPD004, 012 | PCPD001, 002 | Merged into the load and initial-state checks. |
| PCPD005, 006, 011 | PCPD003 | Merged: switching on/off and enabling the date fields. |
| PCPD007 | PCPD005 | The error is a toast, "Please select a start date". |
| PCPD008, 010, 015 | PCPD007 | Duplicates of one flow; the save is now mocked (see below). |
| PCPD009 | PCPD008 | Save is now mocked. |
| PCPD013 | PCPD018 | URL updated. |
| PCPD014 | PCPD012 | Persistence is checked with a mocked saved schedule instead of a real one. |

---

## Feature Overview

**Auto Payment** (`/accounts/payment-deduction`) sets up automatic payment of new invoices for the **account selected in the header**, using that account's default payment method.

- **Access:** the sidebar link appears only once a specific account is selected. In All Accounts mode the URL still opens the full form, but Save shows "Validation Error / Select an account before saving changes".
- **Layout:**
  - Header "Auto Payment" — "Manage automatic invoice payments for your account".
  - An **Automated Payments** row — "Payments will be automatically deducted as soon as the invoice is generated." — with a switch labelled "Disabled" / "Enabled".
  - **Start Date** and **End Date** pickers.
  - A "How it works" note and **Save Changes**.
- **State rules:**
  - With autopay off, both dates are disabled and Save is disabled.
  - Switching autopay on enables them and Save.
  - Switching it off clears the dates and disables Save again.
- **Validation:** toasts, not field errors. "Please select a start date"; "End date cannot be earlier than start date". The calendar blocks days before today, but typed dates are not checked against that limit *(PCPD010)*.
- **Save:** `POST …/payment-schedules` with `{ accountId, customerId, startDate, endDate, isEnable }` → toast "Success / Changes saved successfully". On error: "Error / <server message>".
- **Saved schedule:** the page loads it (switch on, dates filled). The dashboard shows a card with START DATE / END DATE and a **Disable Autopay** button.

### Why saves are mocked
Saving switches on real automatic payments for the account, and the UI currently can't switch them off again (PCPD015, PCPD016). So:
- Every test answers the `POST` with a mock in the API's own envelope.
- Saved-schedule states (PCPD012–016) are created by faking the `GET` response.
- Nothing in this suite writes a schedule.

A real save → reload → disable round trip should only be automated once PCPD015/016 are fixed.

### Test data (2026-10-28)
**child residential · TestCustomer@yopmail.com** (accountId 68) has no schedule; the `GET` returns 404. The "no saved schedule" group skips itself if that changes.

---

## Key Locators

| Element | Locator |
|---------|---------|
| Sidebar link | `getByRole('complementary').getByRole('link', { name: 'Auto Payment' })` |
| Page root | `app-payment-deduction` |
| Switch / its label | `#autoSwitch` (bare checkbox) / `.toggle-label` ("Enabled"/"Disabled") |
| Dates | `getByRole('textbox', { name: 'Start Date' \| 'End Date' })`; typed as `M/D/YYYY`; `min` attribute = earliest allowed day |
| Calendar | `getByRole('button', { name: 'Open calendar' })` → `mat-calendar`, `.mat-calendar-body-disabled`, `.mat-calendar-body-today` |
| Save | `getByRole('button', { name: 'Save Changes' })` |
| Toast | `app-toasts ngb-toast` |
| Dashboard autopay card | the `.card` around `getByRole('button', { name: 'Disable Autopay' })` |

---

## Test Cases

**Common pre-condition:** open the dashboard, reset to All Accounts, select **child residential**, click **Auto Payment** in the sidebar. Save requests are mocked.

### TC PCPD001 — Auto Payment page should load from the sidebar after selecting an account
**Priority:** P0 · **Type:** Smoke / Navigation
**Expected:** URL contains `/accounts/payment-deduction`; h3 "Auto Payment" and its subtitle; h4 "Automated Payments" and its description; h5 "How it works" and its text.

### TC PCPD002 — Without a saved schedule autopay should be off with the dates and Save disabled
**Priority:** P1 · **Type:** Initial state
**Expected:** Switch unchecked, label "Disabled"; Start and End Date disabled and empty; Save Changes disabled.

### TC PCPD003 — Switching autopay on should enable the dates and Save; switching it off should reset them
**Priority:** P1 · **Type:** Functional
**Expected:**
- When switched on: label "Enabled", both dates and Save enabled.
- After entering a Start Date and switching off: label "Disabled", Start Date disabled and empty, Save disabled.
- No save is sent.

### TC PCPD004 — Start Date calendar should block past days and fill the field with the picked day
**Priority:** P2 · **Type:** UI
**Expected:** Start Date `min` = today. In the calendar, every earlier day of the current month is disabled. Picking today closes the calendar and fills `M/D/YYYY`.

### TC PCPD005 — Saving without a Start Date should show a validation toast and not save
**Priority:** P1 · **Type:** Validation
**Expected:** Toast "Validation Error / Please select a start date"; no request.

### TC PCPD006 — Saving with an End Date before the Start Date should show a validation toast and not save
**Priority:** P1 · **Type:** Validation
**Steps:** Start = today+10, End = today+5.
**Expected:** Toast "Validation Error / End date cannot be earlier than start date"; no request.

### TC PCPD007 — Saving with only a Start Date should send the schedule and show a success toast
**Priority:** P0 · **Type:** Functional (mocked API)
**Expected:**
- Exactly one `POST`, with the page's account and customer IDs, `startDate` on the chosen day, `endDate: null` and `isEnable: true`.
- Toast "Success / Changes saved successfully".

### TC PCPD008 — Saving with a Start Date and an End Date should send both dates
**Priority:** P1 · **Type:** Functional (mocked API)
**Expected:** `startDate` = today+1 and `endDate` = today+30 (by calendar day); success toast.

### TC PCPD009 — A failed save should show the server error in an error toast
**Priority:** P1 · **Type:** Negative (mocked API)
**Expected:** On a 400 `{ success: false, error: "Mocked server error" }`, the toast reads "Error / Mocked server error".

### TC PCPD010 — A Start Date in the past should be rejected
**Priority:** P1 · **Type:** Validation — **known bug, `test.fail()`**
**Steps:** Switch on, type a date 30 days ago, Save.
**Expected:** A validation error; no request.
**Actual (2026-10-28):** No error. The `POST` is sent with the past `startDate`, and the success toast is shown *(Observation 1)*.

### TC PCPD011 — The End Date minimum should be the Start Date
**Priority:** P3 · **Type:** UI — **known bug, `test.fail()` only when the browser is east of UTC**
**Expected:** After entering Start Date = today+10, the End Date `min` attribute is that same day.
**Actual (2026-10-28, UTC+5):** `min` is the day before *(Observation 2)*.

### TC PCPD012 — A saved enabled schedule should load with autopay on and its dates filled
**Priority:** P1 · **Type:** Functional (`GET` mocked: enabled, start today+5, end today+60)
**Expected:** Switch on, "Enabled", both dates shown as `M/D/YYYY`, Start Date editable.

### TC PCPD013 — A saved disabled schedule should load with autopay off and its dates read-only
**Priority:** P2 · **Type:** Functional (`GET` mocked: disabled)
**Expected:** Switch off, "Disabled", dates shown but disabled, Save disabled.

### TC PCPD014 — The dashboard should show the saved schedule dates
**Priority:** P2 · **Type:** Cross-page (`GET` mocked: enabled)
**Expected:** The dashboard autopay card shows Start Date and End Date as "Mon D, YYYY" and a Disable Autopay button.

### TC PCPD015 — Switching off a saved schedule should save it as disabled
**Priority:** P0 · **Type:** Functional — **known bug, `test.fail()`**
**Steps:** With an enabled schedule loaded, switch autopay off and click Save.
**Expected:** Save is enabled; one `POST` with `isEnable: false`.
**Actual (2026-10-28):** Switching off clears the dates and **disables Save**, so autopay can't be turned off from this page *(Observation 3)*.

### TC PCPD016 — Disable Autopay on the dashboard should turn autopay off
**Priority:** P0 · **Type:** Functional — **known bug, `test.fail()`**
**Expected:** Clicking Disable Autopay sends a request or asks for confirmation.
**Actual (2026-10-28):** Nothing happens: no request, no dialog, the card is unchanged *(Observation 3)*.

### TC PCPD017 — In All Accounts mode the sidebar link should be hidden and saving should ask for an account
**Priority:** P2 · **Type:** Access
**Expected:** No sidebar link. The URL still opens the form; switching on, entering a Start Date and saving shows "Validation Error / Select an account before saving changes", with no request.

### TC PCPD018 — Unauthenticated user should be redirected away from Auto Payment
**Priority:** P1 · **Type:** Security
**Expected:** In a fresh browser the URL no longer contains `/accounts/payment-deduction`.

---

## Notes
- Opening a calendar with no enabled day visible can hang a click until the test times out; type dates instead where possible.
- When mocking a saved schedule, use noon UTC (`…T12:00:00Z`) so the date is the same calendar day in every timezone.

### Observations to raise with the team (found 2026-10-28)
| # | Observation | Why it matters |
|---|---|---|
| 1 | A typed Start Date in the past (e.g. 1/1/2020) passes validation and is saved; only the calendar blocks past days. | A schedule can start in the past, which may pay old invoices automatically. |
| 2 | The End Date `min` is computed through UTC: east of UTC it is one day before the Start Date. An unchanged loaded Start Date is also re-sent shifted (`T05:00:00Z` instead of `T00:00:00Z`). | Timezone handling is inconsistent between load and save. |
| 3 | **Autopay can't be switched off once saved:** switching off on this page disables Save, and Disable Autopay on the dashboard does nothing. Found with a mocked saved schedule, since saving a real one would leave it stuck on. | Customers can't stop automatic payments. |
| 4 | In All Accounts mode the form opens from the URL with no account; only Save blocks it. Account Info redirects instead. | Inconsistent access rules. |
| 5 | With a saved schedule, Save Changes is enabled before anything changes. | Minor: it implies there are unsaved changes. |
