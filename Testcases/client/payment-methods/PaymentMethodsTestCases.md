# Payment Methods Test Cases

> **Changes 2026-12-01 (dev):**
> - **2026-12-01:** PCPM011: in All Accounts mode the URL now redirects to Home (it used to open an empty page).

## Test Suite Information
- **Module:** Payment Methods (Customer Portal) — sidebar link "Payment Methods"
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/client/payment-methods/paymentmethods.spec.ts`
- **Page Object:** `Pages/client/payment-methods/PaymentMethodsPage.ts`
- **Locators:** `locators/client/payment-methods/PaymentMethodsLocators.ts`
- **Total Test Cases:** 23
- **Environment:** Dev (Customer Portal) — test user `TestCustomer@yopmail.com`
- **Page URL:** `https://customerportal.dev.paycile.com/accounts/payments` (the old `/yardi/my-payments` now redirects to the dashboard)
- **Last verified live:** 2026-10-28

> **Update (2026-11-18):** the Deluxe card form loads again, now from `https://hostedform2.deluxe.com/v3/PaymentForm.html` (it was `q-hostedform.deluxe.com`, dead since 2026-10-28). PCPM013–019 run and pass. **Saving is still blocked:** the save `POST /api/v1/payments/me/payment-methods` answers **501** `No payment gateway adapter is registered for provider code 'Deluxe QA'.` (error toast, nothing saved), so PCPM020–023 are `test.fail()`.

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCPM001 | Payment Methods page should load from the sidebar after selecting an account | P0 | ✅ Automated |
| PCPM002 | Table should list every saved method with its type, masked number and expiry | P1 | ✅ Automated |
| PCPM003 | Default method should show the Default badge and its Remove should be disabled with a tooltip | P1 | ✅ Automated |
| PCPM004 | Every non-default method should offer Set Default and an enabled Remove | P2 | ✅ Automated |
| PCPM005 | Set Default should move the Default badge to the chosen method | P0 | ✅ Automated (restores the original default) |
| PCPM006 | Cancelling or closing the Remove confirmation should keep the method | P1 | ✅ Automated |
| PCPM007 | Confirming Remove should send the delete for that method | P1 | ✅ Automated (DELETE mocked) |
| PCPM008 | Add New Payment Method should open the add view and Back should return to the list | P1 | ✅ Automated |
| PCPM009 | Platform Fees panel should show the fees configured for the account | P2 | ✅ Automated |
| PCPM010 | Account with no saved methods should show the empty message and no table | P2 | ✅ Automated |
| PCPM011 | In All Accounts mode the sidebar link should be hidden and the URL should show no list | P2 | ✅ Automated |
| PCPM012 | Unauthenticated user should be redirected away from Payment Methods | P1 | ✅ Automated |
| PCPM013 | Deluxe hosted card form should load in the add view | P0 | ✅ Automated (fixed 2026-11-18) |
| PCPM014 | Submitting the empty card form should show all three field errors | P1 | ✅ Automated |
| PCPM015 | Invalid card number should be rejected | P1 | ✅ Automated |
| PCPM016 | Expired expiry date should be rejected | P1 | ✅ Automated |
| PCPM017 | Invalid CVV2 should be rejected | P1 | ✅ Automated |
| PCPM018 | Billing form should require First Name and enable Continue once all fields are filled | P1 | ✅ Automated |
| PCPM019 | Cancel on the billing form should return to the card step and Back to the list without saving | P2 | ✅ Automated |
| PCPM020 | Mastercard should be saved, listed and then removed | P0 | 🐞 Automated as `test.fail()` — save returns 501 |
| PCPM021 | Visa card should be saved, listed and then removed | P1 | 🐞 Automated as `test.fail()` — save returns 501 |
| PCPM022 | US bank account (checking) should be saved, listed and then removed | P0 | 🐞 Automated as `test.fail()` — save returns 501 |
| PCPM023 | US bank account (savings) should be saved, listed and then removed | P1 | 🐞 Automated as `test.fail()` — save returns 501 |

### What happened to the old cases
The old suite was written for the pre-redesign portal (`/yardi/my-payments`, no account selection), so none of it ran as written.

| Old ID | Now | Why |
|---|---|---|
| PCPM001, 002 | PCPM001 | Merged; the URL check is now `/accounts/payments` instead of `paycile.com`. |
| PCPM003, 004, 005 | Removed | They only checked that a field kept the typed text; the add and validation tests cover the fields. |
| PCPM006, 019 | PCPM020 | Duplicates; now self-cleaning. |
| PCPM007 / 008 / 009 / 010 | PCPM015 / 016 / 017 / 014 | Same checks, updated to the new add view. |
| PCPM011 | PCPM006, 007 | The old test removed whichever card came first and asserted nothing. It now checks the confirmation modal and the exact delete request. |
| PCPM012 | PCPM012 | The old test opened `/payment-methods` and checked for `my-payments`, so it always passed. It now uses the real URL. |
| PCPM013, 014, 015, 018 | PCPM018 | Merged into one billing-form validation test. |
| PCPM016 | Removed | Only checked that the billing fields kept their values. |
| PCPM017 | PCPM019 | Now also checks that nothing was saved. |
| PCPM020, 021 | PCPM021 | Merged into one Visa save test. |
| PCPM022, 023 | PCPM022, 023 | Now self-cleaning, with a unique account number. |
| — | PCPM002–005, 008–011, 013 | New: list, default rules, Set Default, add view, fees, empty state, All Accounts mode, hosted form. |

---

## Feature Overview

**Payment Methods** (`/accounts/payments`) lists the payment methods saved for the **account selected in the header**. Each account has its own list.

- **Access:** the sidebar link appears only once a specific account is selected. In All Accounts mode, opening the URL shows the "My Payment Methods" heading and nothing else.
- **List:** h2 "My Payment Methods", "Payment methods saved for your account.", **Add New Payment Method**. The table has the columns Payment Type (brand icon + brand, e.g. "ACH checking", "Mastercard", "Visa"), Number ("•••• 1234"), Expiry ("12/30", or "N/A" for bank accounts) and Actions. An account with no methods shows "No saved payment methods yet."
- **Default:** exactly one method has the "Default" badge. It has no Set Default button, and its Remove is disabled with the tooltip "Set another payment method as default before removing this one."
- **Set Default:** applies at once (`PATCH …/payment-methods/{id}/default`). There is no confirmation and no toast; the badge moves to the chosen row.
- **Remove:** opens a modal titled "Remove Payment Method" — "Are you sure you want to remove <brand> •••• <last4>?" — with Cancel, Remove and a close (×) button. Remove sends `DELETE …/payment-methods/{id}`.
- **Add view:** "← Back" plus two panels:
  - **Platform Fees** — "Per-transaction fee by payment method". One item per fee from `GET /tenants/me/partner-fees/resolved`: Fixed → "$10.00 per transaction", Percentage → "100% of total". Ends with the fee authorisation sentence.
  - **Deluxe hosted form** — an iframe (`#dppjssdk`) with Card / US Bank Account tabs. Next leads to a billing step (re-verified 2026-11-18): a card summary ("MasterCard •••• 6288"), "Enter your billing address to continue.", a "Set as default payment method" checkbox, First Name, Last Name, Address, Address 2, City, State (select), Postal Code, and **Cancel / Continue** (was "Save Payment Method"). Continue is disabled until the required fields are filled. Cancel goes back to the card step, not the list.

### Data safety
- PCPM005 really changes the default, then restores the original in a `finally` block.
- PCPM006/007 intercept the `DELETE`, so no saved method is removed. A removed method couldn't be added back while the hosted form is down.
- PCPM019–023 add a method with a unique expiry or account number, then remove that same method, also in a `finally` block.

### Test data (2026-10-28)
| Account | Data |
|---|---|
| **child residential · TestCustomer@yopmail.com** | ACH checking ••7890 (Default), Mastercard ••6288 12/30, Visa ••0004 01/30, Visa ••7777 02/30. Fees: ACH $10, Credit $100, Debit 100%, Digital Wallet $10. Used by PCPM001–009, 013–023. |
| **Smoke Testing** | No saved methods. Used by PCPM010. |

Tests read the expected values from the page's own API responses, so they survive data changes.

---

## Key Locators

| Element | Locator |
|---------|---------|
| Sidebar link | `getByRole('complementary').getByRole('link', { name: 'Payment Methods' })` |
| Panel | `app-payment-methods-panel` |
| Row | `tbody tr` with the cell `•••• <last4>` (exact) and the brand text; add an expiry cell to tell duplicates apart |
| Default badge | `.badge` "Default" in the Payment Type cell |
| Disabled Remove tooltip | hover `.mat-mdc-tooltip-trigger` → `.mat-mdc-tooltip` |
| Remove modal | `getByRole('dialog')`, buttons Cancel / Remove / Close |
| Back | `getByRole('button', { name: '← Back' })` |
| Fee items | `app-fee-disclosure .fee-item` → `.fee-item-label`, `.fee-item-amount` |
| Hosted form | `iframe#dppjssdk` → `#ccNum`, `#ccExpry`, `#ccCvv`, `#dpphpfsubmittere`; errors `#errCCNum`, `#errExpry`, `#errCVV`; ACH `#btnbank`, `#aba`, `#abaChk`, `#dda`, `#ddaChk`, `#chktype`, `#savetype` |

---

## Test Cases

**Common pre-condition:** open the dashboard, reset to All Accounts, select the account, click **Payment Methods** in the sidebar. Unless stated otherwise the account is **child residential**.

### TC PCPM001 — Payment Methods page should load from the sidebar after selecting an account
**Priority:** P0 · **Type:** Smoke / Navigation
**Expected:** URL contains `/accounts/payments`; h2 "My Payment Methods", the subtitle and the Add New Payment Method button are visible.

### TC PCPM002 — Table should list every saved method with its type, masked number and expiry
**Priority:** P1 · **Type:** Functional
**Expected:** Columns Payment Type, Number, Expiry, Actions. One row per method in the `GET …/payment-methods` response, in the same order: brand, "•••• <last4>", expiry or "N/A".

### TC PCPM003 — Default method should show the Default badge and its Remove should be disabled with a tooltip
**Priority:** P1 · **Type:** Business rule
**Expected:** Exactly one row has the badge, and it is the API's `isDefault` method. It has no Set Default; Remove is disabled; hovering shows "Set another payment method as default before removing this one."

### TC PCPM004 — Every non-default method should offer Set Default and an enabled Remove
**Priority:** P2 · **Type:** UI
**Expected:** Each non-default row has Set Default and Remove enabled, and no Default badge.

### TC PCPM005 — Set Default should move the Default badge to the chosen method
**Priority:** P0 · **Type:** Functional (real change, restored)
**Steps:** Click Set Default on a non-default method; reload; then set the original method back as default.
**Expected:**
- The badge moves to the chosen row, and its Remove becomes disabled.
- The old default's Remove becomes enabled.
- After a reload the API reports the chosen method as default.
- The original default is restored at the end.

### TC PCPM006 — Cancelling or closing the Remove confirmation should keep the method
**Priority:** P1 · **Type:** Functional
**Expected:** The modal shows "Remove Payment Method" and "Are you sure you want to remove <brand> •••• <last4>?". Cancel and × each close it; the list is unchanged and no delete request is sent.

### TC PCPM007 — Confirming Remove should send the delete for that method
**Priority:** P1 · **Type:** Functional (DELETE mocked)
**Expected:** Exactly one `DELETE …/payment-methods/<that method's id>?accountId=…`; the modal closes.

### TC PCPM008 — Add New Payment Method should open the add view and Back should return to the list
**Priority:** P1 · **Type:** Navigation
**Expected:** The Add button is gone; the "Platform Fees" panel and the hosted-form iframe (`src` = `https://hostedform2.deluxe.com/v3/PaymentForm.html` since 2026-11-18) are shown. "← Back" returns to the same list.

### TC PCPM009 — Platform Fees panel should show the fees configured for the account
**Priority:** P2 · **Type:** Data consistency
**Expected:** For each fee in the fees API response, the panel shows its label with "$X.XX per transaction" (Fixed) or "X% of total" (Percentage). The subtitle and the authorisation sentence are shown.

### TC PCPM010 — Account with no saved methods should show the empty message and no table
**Priority:** P2 · **Type:** Empty state
**Pre-condition:** **Smoke Testing** selected.
**Expected:** "No saved payment methods yet."; no table; the Add button is visible.

### TC PCPM011 — In All Accounts mode the sidebar link should be hidden and the URL should show no list
**Priority:** P2 · **Type:** Access
**Expected:** No sidebar link. Opening the URL keeps `/accounts/payments` but renders no panel and no Add button *(see Observation 2)*.

### TC PCPM012 — Unauthenticated user should be redirected away from Payment Methods
**Priority:** P1 · **Type:** Security
**Expected:** In a fresh browser the URL no longer contains `/accounts/payments`.

### TC PCPM013 — Deluxe hosted card form should load in the add view
**Priority:** P0 · **Type:** Integration — **known environment bug, `test.fail()`**
**Expected:** The card number field is visible inside the iframe within 30 s.
**History:** On 2026-10-28 the iframe showed "q-hostedform.deluxe.com's server IP address could not be found." On 2026-11-18 the form loads from `hostedform2.deluxe.com`; `test.fail()` removed.

### TC PCPM014–017 — Hosted form validation
**Priority:** P1 · **Type:** Negative
| ID | Input | Expected |
|---|---|---|
| PCPM014 | All empty, Next | `#errCCNum`, `#errExpry` and `#errCVV` all shown |
| PCPM015 | Card `1234567890123456` | Card number error |
| PCPM016 | Expiry `01/19` | Expiry error |
| PCPM017 | CVV `12` | CVV error |

### TC PCPM018 — Billing form should require First Name and enable Continue once all fields are filled
**Priority:** P1 · **Type:** Validation
**Steps:** Enter a valid card, click Next; on the billing step click First Name, then Last Name; fill all required fields.
**Expected:** **Continue** (renamed from "Save Payment Method" on 2026-11-18) is disabled on the empty form; leaving First Name empty shows "First name is required."; once all required fields are filled, Continue is enabled. Nothing is saved.

### TC PCPM019 — Cancel on the billing form should return to the card step and Back to the list without saving
**Priority:** P2 · **Type:** Navigation
**Steps:** Enter a valid card, Next, then Cancel on the billing step; then "← Back".
**Expected:** Cancel shows the card step again (hosted-form iframe, no billing fields) — changed on 2026-11-18, it used to return to the list. Back returns to the list (Add button visible); the method count is unchanged.

### TC PCPM020 / PCPM021 — Card should be saved, listed and then removed
**Priority:** P0 / P1 · **Type:** End-to-end (self-cleaning)
**Data:** Mastercard `5218702135306288` / Visa `4012000077777777`, CVV `5555`, an expiry no saved card uses (07/31, 08/32, …), billing from `config.billing`.
**Expected:**
- The API list after Save contains the card with that last 4, expiry and brand.
- Its row is shown.
- Removing it through the modal takes the row away.

**Actual (2026-11-18) — known bug, `test.fail()` on PCPM020–023:** Continue sends `POST /api/v1/payments/me/payment-methods?accountId=…` with the Deluxe token and billing data, and the API answers **501** `No payment gateway adapter is registered for provider code 'Deluxe QA'.`. The page shows that error in a toast and stays on the billing step; nothing is saved. The page object now fails straight away on a rejected save instead of waiting for the list to reload.

### TC PCPM022 / PCPM023 — US bank account should be saved, listed and then removed
**Priority:** P0 / P1 · **Type:** End-to-end (self-cleaning)
**Data:** Routing `021000021`, account number `123456` + 4 digits no saved method ends with, Checking / Savings.
**Expected:** A new ACH method with that last 4 and Expiry "N/A"; removing it takes the row away.

---

## Notes
- Card/Bank tabs and the account-type radios inside the hosted form only respond to `dispatchEvent('click')` + `dispatchEvent('change')`.
- "Set Default" contains the word "Default": check for the `.badge` element, not row text.
- Two saved cards can share a brand and last 4 (Visa 0004/7777 here, and the test cards are reused), so add tests pick a unique expiry.
- `invoice.spec.ts` PCINV020/021 (`test.fixme`) still call `addValidCard`, `setCardAsDefault`, etc.; those helpers are kept in the page object.

### Observations to raise with the team (found 2026-10-28)
| # | Observation | Why it matters |
|---|---|---|
| 1 | ~~The Deluxe hosted form URL `q-hostedform.deluxe.com` does not resolve.~~ Resolved 2026-11-18 (form loads from `hostedform2.deluxe.com`). | — |
| 6 | **Bug (PCPM020–023, 2026-11-18):** saving any card or bank account fails with 501 `No payment gateway adapter is registered for provider code 'Deluxe QA'.` | Nobody can add a payment method on dev. |
| 2 | In All Accounts mode `/accounts/payments` shows just the heading with an empty body, instead of redirecting (Account Info redirects to My Account). | Blank page; inconsistent with other account pages. |
| 3 | Set Default and Remove give no success toast. | Users get no confirmation that it worked. |
| 4 | The Debit fee shows "100% of total" for child residential's organisation (Smoke Testing's shows 50%). | A 100% fee doubles the payment; probably wrong configuration. |
| 5 | Two saved Visa cards and duplicate test cards are hard to tell apart (only the expiry differs). | Confusing list; worth confirming whether duplicate cards should be blocked. |
