# Account Information Test Cases

## Test Suite Information
- **Module:** Account Information (Customer Portal) — sidebar link "Account Info"
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/client/account-info/accountinfo.spec.ts`
- **Page Object:** `Pages/client/account-info/AccountInfoPage.ts`
- **Locators:** `locators/client/account-info/AccountInfoLocators.ts`
- **Total Test Cases:** 15
- **Environment:** Dev (Customer Portal) — test user `TestCustomer@yopmail.com`
- **Page URL:** `https://customerportal.dev.paycile.com/accounts/account-information`
- **Last verified live:** 2026-10-27

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCAI001 | Account Information page should load from the sidebar after selecting an account | P0 | ✅ Automated |
| PCAI002 | Page should show the selected account name and its status | P1 | ✅ Automated |
| PCAI003 | Account Info panel should list the contact and location fields in order | P2 | ✅ Automated |
| PCAI004 | Primary Email and Primary Phone should be mailto and tel links | P2 | ✅ Automated |
| PCAI005 | Website URL should open the site in a new tab | P3 | ✅ Automated |
| PCAI006 | Address should open a Google Maps search for that address in a new tab | P3 | ✅ Automated |
| PCAI007 | Address should contain every part of the address shown in the header | P2 | ✅ Automated |
| PCAI008 | A linked account should show the Managing panel with the owner matching the header | P1 | ✅ Automated |
| PCAI009 | The page should be read-only | P3 | ✅ Automated |
| PCAI010 | Switching the account in the header should update the details without leaving the page | P1 | ✅ Automated |
| PCAI011 | Reloading the page should keep the selected account | P3 | ✅ Automated |
| PCAI012 | An account with no contact details should show dashes and the empty Managed By panel | P2 | ✅ Automated |
| PCAI013 | Managing owner should match the Owner listed on My Account for each linked account | P2 | ✅ Automated |
| PCAI014 | Opening Account Information in All Accounts mode should redirect to My Account | P1 | ✅ Automated |
| PCAI015 | Unauthenticated user should be redirected away from Account Information | P1 | ✅ Automated |

---

## Feature Overview

**Account Information** (`/accounts/account-information`) is a **read-only** summary of the account selected in the header switcher.

- **Access:** the sidebar link "Account Info" appears only once a specific account is selected. Unlike My Contracts and Account Ledger, opening the URL in **All Accounts** mode **redirects to My Account** (`/accounts/my-account`).
- **Heading:** "Account Information" — subtitle "Contact and location details for the currently selected account."
- **Hero:** eyebrow "Account", the account name (h2) and a status pill ("Active").
- **Account Info panel** (h3), in this order: Primary Contact, Primary Email (`mailto:` link), Primary Phone (`tel:` link), Website URL (opens in a new tab), Time Zone, Address (Google Maps search, new tab), Notes. Missing values show "—" as plain text. Labels are upper-cased with CSS.
- **Right-hand panel:**
  - **Managing** — for an account linked from another customer: "You linked this location from another customer's account." and "You are managing the account of **<owner name>**" + owner email.
  - **Managed By** — for the customer's own account: "Users who linked this account to their portal." and, when empty, "No one has linked this account yet."
- **Account switch:** changing the header account while on the page reloads the details in place. Reload keeps the selected account.

### Test data (2026-10-27)
| Account (switcher title) | Data |
|---|---|
| **Smoke Testing** | Linked from Smoke testing / `smokeproperty@yopmail.com`. Contact nauman umer, `customer323@yopmail.com`, `+14587455784`, `https://abc.com`, address in New York City. Used by PCAI001–011, 013. |
| **Sub Residential · newcustomer1@yopmail.com** | Linked from New customer1 / `newcustomer1@yopmail.com`. Used by PCAI013. |
| **child residential · TestCustomer@yopmail.com** | Customer's own account; only Address ("United States") is filled; nobody manages it. Used by PCAI010, 012. |

---

## Key Locators

| Element | Locator |
|---------|---------|
| Sidebar link | `getByRole('complementary').getByRole('link', { name: 'Account Info' })` |
| Page root | `app-account-information` |
| Account name / status | `root.getByRole('heading', { level: 2 })`, `.status-pill` |
| Field | `.info-item` that has `.info-label` with the label text; value is `.info-value` (`<a>` for links, `<span>` otherwise) |
| Managing panel | `aside.managing-panel` → `.managing-name`, `.managed-by-email` |
| Header owner / address | `.org-info-pill .pill-subtitle`; `.org-info-pill a.pill-link[title]` (full address in `title`) |
| My Account owners | "Added Accounts" table, Owner = 3rd cell ("<name>\n<email>") |

---

## Test Cases

**Common pre-condition (PCAI001–011):** open the dashboard, reset to All Accounts, select **Smoke Testing**, click **Account Info** in the sidebar.

### TC PCAI001 — Account Information page should load from the sidebar after selecting an account
**Priority:** P0 · **Type:** Smoke / Navigation
**Expected:** URL contains `/accounts/account-information`; "Account Information" h1 and the subtitle are visible.

### TC PCAI002 — Page should show the selected account name and its status
**Priority:** P1 · **Type:** Functional
**Expected:** "Account" eyebrow; h2 is "Smoke Testing" (the selected account); status pill "Active".

### TC PCAI003 — Account Info panel should list the contact and location fields in order
**Priority:** P2 · **Type:** UI
**Expected:** "Account Info" panel heading; labels Primary Contact, Primary Email, Primary Phone, Website URL, Time Zone, Address, Notes in that order.

### TC PCAI004 — Primary Email and Primary Phone should be mailto and tel links
**Priority:** P2 · **Type:** Functional
**Expected:** Email is a valid address linked as `mailto:<email>`; phone is a valid number linked as `tel:<phone>`.

### TC PCAI005 — Website URL should open the site in a new tab
**Priority:** P3 · **Type:** Functional
**Expected:** `href` equals the shown URL and `target="_blank"`.

### TC PCAI006 — Address should open a Google Maps search for that address in a new tab
**Priority:** P3 · **Type:** Functional
**Expected:** `href` = `https://www.google.com/maps/search/?api=1&query=<encoded address>`; `target="_blank"`.

### TC PCAI007 — Address should contain every part of the address shown in the header
**Priority:** P2 · **Type:** Cross-component consistency
**Expected:** Each comma-separated part of the header address pill's full address (its `title`) appears in the Account Info Address *(see Observation 1)*.

### TC PCAI008 — A linked account should show the Managing panel with the owner matching the header
**Priority:** P1 · **Type:** Functional
**Expected:** "Managing" panel with "You linked this location from another customer's account."; the owner email equals the header pill's subtitle email (`smokeproperty@yopmail.com`).

### TC PCAI009 — The page should be read-only
**Priority:** P3 · **Type:** UI
**Expected:** No inputs, text areas, selects, editable elements or buttons inside the page.

### TC PCAI010 — Switching the account in the header should update the details without leaving the page
**Priority:** P1 · **Type:** Functional
**Steps:** While on the page, switch to **child residential · TestCustomer@yopmail.com**.
**Expected:** URL stays on Account Information; h2 becomes "child residential"; the Managing panel disappears.

### TC PCAI011 — Reloading the page should keep the selected account
**Priority:** P3 · **Type:** State
**Expected:** After reload the URL, h2 ("Smoke Testing") and the header switcher label are unchanged.

### TC PCAI012 — An account with no contact details should show dashes and the empty Managed By panel
**Priority:** P2 · **Type:** Empty state
**Pre-condition:** **child residential · TestCustomer@yopmail.com** is selected.
**Expected:** Primary Contact, Primary Email, Primary Phone, Website URL and Notes show "—" as plain text (not links); "Managed By" panel with its subtitle and "No one has linked this account yet."

### TC PCAI013 — Managing owner should match the Owner listed on My Account for each linked account
**Priority:** P2 · **Type:** Cross-page consistency
**Steps:** Read the Managing owner for Smoke Testing and Sub Residential, then open My Account (All Accounts) → Added Accounts.
**Expected:** Each account's Owner name and email match the Managing panel (Smoke testing / `smokeproperty@yopmail.com`; New customer1 / `newcustomer1@yopmail.com`).

### TC PCAI014 — Opening Account Information in All Accounts mode should redirect to My Account
**Priority:** P1 · **Type:** Access control
**Expected:** No "Account Info" link in the sidebar; opening `/accounts/account-information` lands on `/accounts/my-account` and the Account Information component isn't rendered.

### TC PCAI015 — Unauthenticated user should be redirected away from Account Information
**Priority:** P1 · **Type:** Security
**Steps:** In a fresh browser with no cookies, open `/accounts/account-information`.
**Expected:** The URL no longer contains `/accounts/account-information`.

---

## Notes
- Each test costs about 30 s of setup (dashboard → All Accounts → select account → Account Info).
- Read labels with `textContent`: `innerText` returns the CSS upper-cased form ("PRIMARY CONTACT").
- When looking up a row on My Account, match the Account cell exactly — `hasText` is case-insensitive, so "Smoke Testing" also matches the owner "smoke testing" on Nauman Umer Property.

### Observations to raise with the team (found 2026-10-27)
| # | Observation | Why it matters |
|---|---|---|
| 1 | Smoke Testing's Address repeats its first line: "New York Main Resedentials, New York Main Resedentials, New York City, 45121, United States". The header shows "New York Main Resedentials, New York City, United States". ("Resedentials" is also misspelt in the data.) | Address line 1 and 2 may both be filled with the same text, or the page joins them wrongly. |
| 2 | The header switcher lists "Commercial · TestCustomer@yopmail.com" twice. | Duplicate entry; unclear which one is which. |
| 3 | Owner names differ only by case ("Smoke testing" vs "smoke testing") across different accounts. | Easy to confuse; same as the Paid By duplicate on Account Ledger. |
| 4 | Account Info redirects to My Account in All Accounts mode, while My Contracts and Account Ledger open and list every account. | Inconsistent access rules between account-scoped pages. |
| 5 | Time Zone is "—" on every account checked. | Confirm whether it's ever populated. |
