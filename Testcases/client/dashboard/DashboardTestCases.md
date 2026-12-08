# Dashboard Test Cases

> **Changes 2026-12-01 (dev):**
> - **2026-12-01:** 🐞 PCD015: "Expand sidebar" does nothing after collapsing — the sidebar stays 65 px wide; only a reload restores it. Automated as `test.fail()`; the test reloads afterwards.

## Test Suite Information
- **Module:** Dashboard (Customer Portal)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/client/dashboard/dashboard.spec.ts`
- **Page Object:** `Pages/client/dashboard/DashboardPage.ts`
- **Locators:** `locators/client/dashboard/DashboardLocators.ts`
- **Total Test Cases:** 24
- **Environment:** Dev (Customer Portal) — test user `TestCustomer@yopmail.com`
- **Page URL:** `https://customerportal.dev.paycile.com/dashboard`
- **Last verified live:** 2026-10-26

---

## Automation Status

| Test ID | Test Name | Mode | Priority | Status |
|---------|-----------|------|----------|--------|
| PCD001 | Dashboard should load successfully after a valid login | All Accounts | P0 | ✅ Automated |
| PCD002 | Sidebar should greet the logged-in user with their email address | All Accounts | P2 | ✅ Automated |
| PCD003 | Account switcher should default to All Accounts with only Dashboard and My Account in the sidebar | All Accounts | P1 | ✅ Automated |
| PCD004 | Dashboard should display today's date | All Accounts | P3 | ✅ Automated |
| PCD005 | Each announcement should be displayed with a Close button | All Accounts | P2 | ✅ Automated (skips if no announcements) |
| PCD006 | Closing an announcement should hide it until the page is reloaded | All Accounts | P2 | ✅ Automated (skips if no announcements) |
| PCD007 | Make a Payment section should display its table columns | All Accounts | P1 | ✅ Automated |
| PCD008 | Clicking Pay Now should open the Pay Invoice page for that invoice | All Accounts | P0 | ✅ Automated (skips if no invoices) |
| PCD009 | Automatic Payments should ask the user to select a specific account | All Accounts | P1 | ✅ Automated |
| PCD010 | Active Contracts section should display its table columns | All Accounts | P2 | ✅ Automated |
| PCD011 | Purchase Insurance button should be disabled | All Accounts | P3 | ✅ Automated |
| PCD012 | Learn More should open the What Is Insurance dialog and Got It should close it | All Accounts | P2 | ✅ Automated |
| PCD013 | Support Request button should be disabled in All Accounts mode | All Accounts | P2 | ✅ Automated |
| PCD014 | My Account sidebar link should navigate to the My Account page | All Accounts | P1 | ✅ Automated |
| PCD015 | Sidebar should collapse and expand | All Accounts | P3 | ✅ Automated |
| PCD016 | Searching the account switcher should filter the account list | All Accounts | P2 | ✅ Automated |
| PCD017 | Searching the account switcher with no match should show a no-results message | All Accounts | P3 | ✅ Automated |
| PCD018 | Selecting an account should show its name in the switcher and its address in the header | Specific account | P0 | ✅ Automated |
| PCD019 | Selecting an account should show the account-specific sidebar links | Specific account | P1 | ✅ Automated |
| PCD020 | Make a Payment should only list invoices for the selected account | Specific account | P1 | ✅ Automated |
| PCD021 | Automatic Payments should show the Set Up Autopay button for a selected account | Specific account | P1 | ✅ Automated |
| PCD022 | Support Request button should be enabled for a selected account | Specific account | P2 | ✅ Automated |
| PCD023 | Switching back to All Accounts should restore the All Accounts dashboard | Specific account | P1 | ✅ Automated |
| PCD024 | Unauthenticated user should be redirected away from the dashboard | — | P1 | ✅ Automated |

---

## Feature Overview

The Customer Portal dashboard is the landing page after login (`/dashboard`, page heading **"Home"**). It has **two modes**, controlled by the account switcher in the top-right header:

### 1. All Accounts dashboard (default)
- **Header:** account switcher labelled **"All Accounts"**, user avatar.
- **Sidebar:** "Hello <first name> <email>" greeting, Collapse sidebar toggle, **Dashboard**, **My Account** — nothing else.
- **Date:** today's date, e.g. "Monday, October 26, 2026".
- **Announcements:** one dismissible alert per active announcement (prefixed with the account name, e.g. "Smoke Testing:"), each with a **Close** button.
- **Make a Payment:** table of outstanding invoices across **all** linked accounts — columns Account, Invoice #, Due Date, Amount Due, Action (**Pay Now**).
- **Automatic Payments:** info message only — *"Please select a specific account from the dropdown above to manage automatic payments."*
- **Active Contracts:** table — Contract, Account, Code, Effective From, Effective To, Actions.
- **Insurance:** "Insurance will soon be available…", **Purchase Insurance** (disabled), **Learn More** (opens the "What Is Insurance?" dialog, closed with **Got It**).
- **Support Request:** **Support Request** button (disabled) and **View**.

### 2. Account-specific dashboard (after picking an account in the switcher)
- **Header:** switcher label becomes the account name; header also shows the account name + owner email and the property address as a Google Maps link.
- **Sidebar:** adds **My Invoices, My Contracts, Account Ledger, Account Info, Customer Information, Payment Methods, Auto Payment**.
- **Announcements:** only the selected account's announcements (some accounts have none).
- **Make a Payment:** only that account's invoices; empty state *"No outstanding payments."*
- **Automatic Payments:** **Set Up Autopay** button replaces the info message.
- **Support Request:** button becomes **enabled**.

### Account switcher
- Custom Angular dropdown (`.property-dropdown-toggle`), not a native `<select>`.
- Menu: **All Accounts** option, a **Search accounts...** box, and one item per linked account. Items owned by another customer show a handshake icon ("Added from another account").
- Searching filters the list; no match shows `No accounts match "<text>"`.

---

## Key Locators

| Element | Locator |
|---------|---------|
| Page heading | `getByRole('heading', { name: 'Home', level: 1 })` |
| Account switcher toggle | `.property-dropdown-toggle` |
| Selected account label | `.property-dropdown-toggle .property-label` |
| Account menu item (by full name) | `.property-item-name[title="<account title>"]` |
| Account search | `getByRole('searchbox', { name: 'Search accounts' })` |
| Sidebar links | `getByRole('complementary').getByRole('link')` |
| Announcements | `getByRole('alert')` → `getByRole('button', { name: 'Close' })` |
| Dashboard card | `//h3[normalize-space()="<heading>"]/ancestor::div[.//table or .//button][1]` |
| Header address link | `getByRole('banner').locator('a[href*="google.com/maps"]')` |
| Insurance dialog | `getByRole('dialog', { name: 'What Is Insurance?' })` |

---

## Test Cases

### TC PCD001 — Dashboard should load successfully after a valid login
| Field | Detail |
|-------|--------|
| **Priority** | P0 |
| **Type** | Functional / Smoke |

**Steps:** 1. Open `/dashboard` (via `beforeEach`).
**Expected:** URL contains `/dashboard`; level-1 heading "Home" is visible.

---

### TC PCD002 — Sidebar should greet the logged-in user with their email address
| **Priority** | P2 | **Type** | UI |
|---|---|---|---|

**Steps:** 1. Open the dashboard.
**Expected:** The sidebar shows "Hello" and the logged-in email (`config.credentials.validEmail`).

---

### TC PCD003 — Account switcher should default to All Accounts with only Dashboard and My Account in the sidebar
| **Priority** | P1 | **Type** | Functional |
|---|---|---|---|

**Steps:** 1. Open the dashboard in All Accounts mode.
**Expected:** Switcher label is "All Accounts"; sidebar contains Dashboard and My Account; none of the 7 account-scoped links are present.

---

### TC PCD004 — Dashboard should display today's date
| **Priority** | P3 | **Type** | UI |
|---|---|---|---|

**Expected:** Today's date in `Weekday, Month D, YYYY` format (en-US, browser time zone) is visible.

---

### TC PCD005 — Each announcement should be displayed with a Close button
| **Priority** | P2 | **Type** | UI |
|---|---|---|---|

**Pre-condition:** At least one active announcement targets one of the customer's accounts (otherwise the test is skipped).
**Expected:** "Announcements" label is visible; every alert has a Close button.

---

### TC PCD006 — Closing an announcement should hide it until the page is reloaded
| **Priority** | P2 | **Type** | Functional |
|---|---|---|---|

**Steps:** 1. Count alerts. 2. Click Close on the first alert. 3. Reload the dashboard.
**Expected:** Alert count drops by one after closing; after reloading, the original count is back (dismissal is client-side only and not persisted).

---

### TC PCD007 — Make a Payment section should display its table columns
| **Priority** | P1 | **Type** | UI |
|---|---|---|---|

**Expected:** Columns Account, Invoice #, Due Date, Amount Due, Action are visible in the Make a Payment card.

---

### TC PCD008 — Clicking Pay Now should open the Pay Invoice page for that invoice
| **Priority** | P0 | **Type** | Functional / Navigation |
|---|---|---|---|

**Steps:** 1. Note the Invoice # of the first Make a Payment row. 2. Click that row's Pay Now.
**Expected:** URL contains `/accounts/pay-rent`; "Pay Invoice" heading is visible; the page header shows `Invoice #<same number>`.
**Notes:** Does not pay anything. Side effect: Pay Now switches the global account context to the row's account. The next test's `beforeEach` resets it.

---

### TC PCD009 — Automatic Payments should ask the user to select a specific account
| **Priority** | P1 | **Type** | Functional |
|---|---|---|---|

**Expected:** "Please select a specific account from the dropdown above to manage automatic payments." is visible; no Set Up Autopay button.

---

### TC PCD010 — Active Contracts section should display its table columns
| **Priority** | P2 | **Type** | UI |
|---|---|---|---|

**Expected:** Columns Contract, Account, Code, Effective From, Effective To, Actions are visible in the Active Contracts card.

---

### TC PCD011 — Purchase Insurance button should be disabled
| **Priority** | P3 | **Type** | UI |
|---|---|---|---|

**Expected:** Purchase Insurance is visible and disabled ("Insurance will soon be available in your online portal."). Update this case when insurance purchasing goes live.

---

### TC PCD012 — Learn More should open the What Is Insurance dialog and Got It should close it
| **Priority** | P2 | **Type** | Functional |
|---|---|---|---|

**Steps:** 1. Click Learn More. 2. Click Got It.
**Expected:** The "What Is Insurance?" dialog opens, then closes.

---

### TC PCD013 — Support Request button should be disabled in All Accounts mode
| **Priority** | P2 | **Type** | Functional |
|---|---|---|---|

**Expected:** Support Request button is visible and disabled until a specific account is selected.

---

### TC PCD014 — My Account sidebar link should navigate to the My Account page
| **Priority** | P1 | **Type** | Navigation |
|---|---|---|---|

**Expected:** URL contains `/accounts/my-account`; "My Account" heading is visible.

---

### TC PCD015 — Sidebar should collapse and expand
| **Priority** | P3 | **Type** | UI |
|---|---|---|---|

**Steps:** 1. Click Collapse sidebar. 2. Click Expand sidebar.
**Expected:** The toggle changes to "Expand sidebar" and then back to "Collapse sidebar".

---

### TC PCD016 — Searching the account switcher should filter the account list
| **Priority** | P2 | **Type** | Functional |
|---|---|---|---|

**Steps:** 1. Open the switcher. 2. Type "child".
**Expected:** The test account "child residential · TestCustomer@yopmail.com" is listed, and every remaining account name contains "child" (case-insensitive).

---

### TC PCD017 — Searching the account switcher with no match should show a no-results message
| **Priority** | P3 | **Type** | Negative |
|---|---|---|---|

**Steps:** 1. Open the switcher. 2. Type "zzzzzz".
**Expected:** `No accounts match "zzzzzz"` is shown and the list is empty.

---

### TC PCD018 — Selecting an account should show its name in the switcher and its address in the header
| **Priority** | P0 | **Type** | Functional |
|---|---|---|---|

**Steps:** 1. Select "child residential · TestCustomer@yopmail.com" in the switcher.
**Expected:** The switcher label is that account (its `title` holds the full name; the visible text is truncated with "..."); the header shows a Google Maps address link.

---

### TC PCD019 — Selecting an account should show the account-specific sidebar links
| **Priority** | P1 | **Type** | Functional |
|---|---|---|---|

**Expected:** The sidebar contains My Invoices, My Contracts, Account Ledger, Account Info, Customer Information, Payment Methods, Auto Payment.

---

### TC PCD020 — Make a Payment should only list invoices for the selected account
| **Priority** | P1 | **Type** | Functional / Data scoping |
|---|---|---|---|

**Expected:** Every row's Account cell equals "child residential", or the empty state "No outstanding payments." is shown.

---

### TC PCD021 — Automatic Payments should show the Set Up Autopay button for a selected account
| **Priority** | P1 | **Type** | Functional |
|---|---|---|---|

**Expected:** Set Up Autopay is visible; the "select a specific account" message is gone.

---

### TC PCD022 — Support Request button should be enabled for a selected account
| **Priority** | P2 | **Type** | Functional |
|---|---|---|---|

**Expected:** Support Request button is enabled.

---

### TC PCD023 — Switching back to All Accounts should restore the All Accounts dashboard
| **Priority** | P1 | **Type** | Functional |
|---|---|---|---|

**Steps:** 1. Select "child residential · TestCustomer@yopmail.com". 2. Select "All Accounts".
**Expected:** Account-scoped sidebar links disappear; the Automatic Payments "select a specific account" message is back.

---

### TC PCD024 — Unauthenticated user should be redirected away from the dashboard
| **Priority** | P1 | **Type** | Security |
|---|---|---|---|

**Steps:** 1. In a fresh browser with no cookies, open `/dashboard` directly.
**Expected:** The URL no longer contains `/dashboard`.

---

## Notes

- **Account context is sticky.** The selected account survives `page.goto()` for the rest of the session, and clicking **Pay Now** on an All Accounts row silently switches into that row's account. Every test therefore runs `openDashboard()` + `selectAllAccounts()` in `beforeEach`.
- **Test account:** "child residential · TestCustomer@yopmail.com" is the customer's own account and has no invoices, so the account-specific tests can never reach a payable row. It replaced "Oak Hill", which was removed from this customer on dev on 2026-10-26.
- **Truncated labels:** long account names are cut off with "..." in the switcher. Always read or compare the `title` attribute (`getSelectedAccountLabel()` does this).
- **Duplicate names in the switcher:** "Commercial · TestCustomer@yopmail.com" appears twice, and "Nauman Umer Property" appears for two different owners. Select accounts by the item's full `title`, not the visible (truncated) text.
- **Data-dependent tests** (PCD005, PCD006, PCD008) skip instead of failing when the customer has no announcements or no outstanding invoices.

### Not yet covered / open questions
- **Support Request → View** and the **Active Contracts** "View" button: confirmed 2026-10-27 that Active Contracts → View opens `/accounts/contracts` with that contract expanded and **switches the header account** to the contract's account. Automated as PCCON027 in `ContractsTestCases.md`. Support Request → View is still unconfirmed.
- **Avatar** (top-right): clicking it showed no menu.
- **Pay Now on zero or negative balances:** All Accounts lists rows with `$0.00` and `-$100.00` that still offer Pay Now. Confirm with the product team whether that is intended.
- **Set Up Autopay** and **Support Request** flows themselves (beyond the button state) belong in their own suites.
- The account-scoped sidebar links (My Invoices, Payment Methods, …) moved; the other client specs (`invoice.spec.ts`, `paymentmethods.spec.ts`, `paymentdeduction.spec.ts`) still navigate the old way and need updating.
