# Customer Information Test Cases

> **Changes 2026-12-01 (dev):**
> - **2026-12-01:** PCCI021: in All Accounts mode the URL now redirects to Home (it used to open the page).

## Test Suite Information
- **Module:** Customer Information (Customer Portal) — sidebar link "Customer Information"
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/client/customer-information/customerinfo.spec.ts`
- **Page Object:** `Pages/client/customer-information/CustomerInfoPage.ts`
- **Locators:** `locators/client/customer-information/CustomerInfoLocators.ts`
- **Total Test Cases:** 29
- **Environment:** Dev (Customer Portal) — test user `TestCustomer@yopmail.com`
- **Page URL:** `https://customerportal.dev.paycile.com/accounts/customer-information`
- **Save API:** `PUT https://portal-api.dev.paycile.com/api/v1/customers/customer-information`
- **Last verified live:** 2026-10-28

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCCI001 | Customer Information page should load from the sidebar after selecting an account | P0 | ✅ Automated |
| PCCI002 | Page should show the four sections in order and a Save Changes button | P2 | ✅ Automated |
| PCCI003 | Form should be pre-filled with the saved customer information | P1 | ✅ Automated |
| PCCI004 | Required fields should be marked as required and Address 2 as optional | P2 | ✅ Automated |
| PCCI005 | Saving with an empty required field should show an error and not send the save | P1 | ✅ Automated |
| PCCI006 | Saving with an invalid email should show an error and not send the save | P1 | ✅ Automated |
| PCCI007 | Vehicle Year should allow at most 4 characters and save only 4 digits | P2 | ✅ Automated |
| PCCI008 | Phone number should drop letters and format a US number | P2 | ✅ Automated |
| PCCI009 | Phone country selector should search countries and update the dial code | P2 | ✅ Automated |
| PCCI010 | Country and Relationship dropdowns should list the expected options | P3 | ✅ Automated |
| PCCI011 | Add Contact should add empty contacts up to 5 and then be disabled | P2 | ✅ Automated |
| PCCI012 | Add Vehicle should add empty vehicles up to 5 and then be disabled | P2 | ✅ Automated |
| PCCI013 | Saving with an empty new contact should require its Full Name and Relationship | P2 | ✅ Automated |
| PCCI014 | Removing a vehicle should take effect immediately and renumber the rest | P2 | ✅ Automated |
| PCCI015 | Unsaved changes should be discarded on reload | P2 | ✅ Automated |
| PCCI016 | A valid save should send the form values and show a success toast | P0 | ✅ Automated (save mocked) |
| PCCI017 | A failed save should show the server error in an error toast | P1 | ✅ Automated (save mocked) |
| PCCI018 | Save button should show "Saving..." while the save is in progress | P3 | ✅ Automated (save mocked) |
| PCCI019 | Saving with an incomplete phone number should be rejected | P1 | ✅ Automated (bug fixed by 2026-11-18) |
| PCCI020 | Page should show the same customer information for every account | P1 | ✅ Automated |
| PCCI021 | In All Accounts mode the sidebar link should be hidden but the URL should still open the page | P2 | ✅ Automated |
| PCCI022 | Unauthenticated user should be redirected away from Customer Information | P1 | ✅ Automated |
| PCCI023 | A valid US Zip Code should be saved exactly as entered | P1 | ✅ Automated (save mocked) |
| PCCI024 | Spaces around a Zip Code should be trimmed before saving | P3 | ✅ Automated (save mocked) |
| PCCI025 | A Zip Code of only spaces should show the required error | P2 | ✅ Automated (bug fixed by 2026-11-18) |
| PCCI026 | A Zip Code with letters or symbols should be rejected | P1 | ✅ Automated (bug fixed by 2026-11-18) |
| PCCI027 | A Zip Code with the wrong number of digits should be rejected | P1 | ✅ Automated (bug fixed by 2026-11-18) |
| PCCI028 | A malformed ZIP+4 should be rejected | P2 | ✅ Automated (bug fixed by 2026-11-18) |
| PCCI029 | The Zip Code should not accept more than 10 characters | P2 | ✅ Automated (bug fixed by 2026-11-18) |

---

## Feature Overview

**Customer Information** (`/accounts/customer-information`) is an **editable form** for the **logged-in customer**, not for the account selected in the header. Every account, and All Accounts mode, shows the same data.

- **Access:** the sidebar link appears only once a specific account is selected, but opening the URL in All Accounts mode still shows the page (no redirect, unlike Account Info).
- **Heading:** "Customer Information" — subtitle "Update your contact details, address, emergency contacts, and vehicle information." and a context note "<first name>'s information is being shown." (first name as in the sidebar greeting).
- **Contact Information:** Email Address* (validated by pattern), Phone Number (custom input with a searchable country selector; US numbers format as `(222) 222-2333`).
- **Address:** Address 1* and Address 2 (max 100 chars each), City*, State / Province*, Zip Code*, Country* (only "United States").
- **Emergency Contact:** "You can add up to 5 emergency contacts." Each card: Full Name*, Phone Number, Relationship* (Spouse, Partner, Parent, Child, Sibling, Relative, Friend, Neighbor, Coworker, Other). **Add Contact** is disabled at 5.
- **Vehicle Information:** "You can add up to 5 vehicles linked to this customer." Each card: Make*, Model*, Color*, License Number*, Year* (max 4 characters, must be 4 digits). **Add Vehicle** is disabled at 5.
- **Remove** (bin icon) deletes a card from the form immediately — no confirmation; nothing is saved until Save Changes.
- **Save Changes:** always enabled. Errors (`mat-error`, "<Label> is required", "Enter a valid email address", "Year must be 4 digits") appear on blur or on Save, and an invalid form sends no request. While saving the button reads "Saving..." and is disabled. Result is an `ngb-toast`: "Success / Customer information saved successfully" or "Error / <server message>".
- **No unsaved-changes guard:** leaving or reloading the page silently discards edits.

### Why saves are mocked
The form edits the real profile of the shared test customer. PCCI016–019 intercept the `PUT` with `page.route` and answer with the API's own envelope (`{ success, statusCode, data, error }`), so nothing is written to the server. Every test in the `Customer Information` group also starts with the interceptor on, so an accidental save is caught as well. A real save → reload round-trip is **not automated**. Run it manually, or automate it against a dedicated test customer.

### Test data (2026-10-28)
| Item | Data |
|---|---|
| Customer | Nauman — `TestCustomer@yopmail.com`; 1 emergency contact (nauman umer1, Friend); 4 vehicles |
| Account used to reach the page | **Smoke Testing** (PCCI020 also uses **child residential · TestCustomer@yopmail.com**) |

Tests read the expected values from the page's `GET` response, so they survive data changes. PCCI007/010 skip without a vehicle/contact, PCCI013 skips at 5 contacts, PCCI014 needs 2+ vehicles.

---

## Key Locators

| Element | Locator |
|---------|---------|
| Sidebar link | `getByRole('complementary').getByRole('link', { name: 'Customer Information' })` |
| Page root | `app-customer-information` |
| Context note | `.page-context` |
| Sections | `getByRole('region', { name: '<section title>' })` |
| Text fields | `root.getByRole('textbox', { name: '<label>', exact: true })` |
| Customer phone | `#customerPhone` (emergency phones: `#emergencyPhone<n>`) |
| Phone country selector | `app-phone-input .country-selector`; search `getByPlaceholder('Search country or code')`; options `.country-option` |
| Country / Relationship | `getByRole('combobox', { name: 'Country' \| 'Relationship' })` → `mat-option` |
| Contact / vehicle cards | `.repeat-card` within the section; label `.repeat-label`; remove buttons "Remove emergency contact N" / "Remove vehicle N" |
| Errors | `mat-error` |
| Toast | `app-toasts ngb-toast` |

---

## Test Cases

**Common pre-condition (PCCI001–019):** open the dashboard, reset to All Accounts, select **Smoke Testing**, click **Customer Information** in the sidebar. Save requests are intercepted.

### TC PCCI001 — Customer Information page should load from the sidebar after selecting an account
**Priority:** P0 · **Type:** Smoke / Navigation
**Expected:** URL contains `/accounts/customer-information`; h1 "Customer Information" and the subtitle are visible; the context note reads "<sidebar first name>'s information is being shown."

### TC PCCI002 — Page should show the four sections in order and a Save Changes button
**Priority:** P2 · **Type:** UI
**Expected:** h2s Contact Information, Address, Emergency Contact, Vehicle Information in that order; the two "up to 5" hints; "Save Changes" button.

### TC PCCI003 — Form should be pre-filled with the saved customer information
**Priority:** P1 · **Type:** Functional
**Expected:** Email, address fields and Country match the `GET` response; one "Contact N" card per saved contact with its name and relationship; one "Vehicle N" card per saved vehicle with Make, Model, Color, License Number and Year.

### TC PCCI004 — Required fields should be marked as required and Address 2 as optional
**Priority:** P2 · **Type:** UI
**Expected:** Email Address, Address 1, City, State / Province, Zip Code and Country have `aria-required="true"`; Address 2 has `aria-required="false"`.

### TC PCCI005 — Saving with an empty required field should show an error and not send the save
**Priority:** P1 · **Type:** Validation
**Steps:** One at a time, clear Address 1, City, State / Province, Zip Code and click Save; restore the value.
**Expected:** Only "<Label> is required" is shown; it clears once the value is restored; no save request is sent.

### TC PCCI006 — Saving with an invalid email should show an error and not send the save
**Priority:** P1 · **Type:** Validation
**Expected:** "Enter a valid email address"; no save request.

### TC PCCI007 — Vehicle Year should allow at most 4 characters and save only 4 digits
**Priority:** P2 · **Type:** Validation
**Expected:** Typing "20259" leaves "2025"; saving with "202" or "20ab" shows "Year must be 4 digits"; no save request *(see Observation 3)*.

### TC PCCI008 — Phone number should drop letters and format a US number
**Priority:** P2 · **Type:** Functional
**Expected:** Typing "abc2222222333" gives "(222) 222-2333".

### TC PCCI009 — Phone country selector should search countries and update the dial code
**Priority:** P2 · **Type:** Functional
**Steps:** Open the selector, search "pak", pick Pakistan.
**Expected:** Default dial code is +1; one result (Pakistan); the dropdown closes; dial code +92 and the Pakistan flag.

### TC PCCI010 — Country and Relationship dropdowns should list the expected options
**Priority:** P3 · **Type:** UI
**Expected:** Country: only "United States". Relationship: Spouse, Partner, Parent, Child, Sibling, Relative, Friend, Neighbor, Coworker, Other.

### TC PCCI011 — Add Contact should add empty contacts up to 5 and then be disabled
**Priority:** P2 · **Type:** Boundary
**Expected:** Each click adds a card; at 5 cards (Contact 1–5) the button is disabled; the new card's Full Name is empty and required.

### TC PCCI012 — Add Vehicle should add empty vehicles up to 5 and then be disabled
**Priority:** P2 · **Type:** Boundary
**Expected:** At 5 cards the button is disabled; the new card's five fields are empty.

### TC PCCI013 — Saving with an empty new contact should require its Full Name and Relationship
**Priority:** P2 · **Type:** Validation
**Expected:** "Full Name is required" and "Relationship is required"; no save request.

### TC PCCI014 — Removing a vehicle should take effect immediately and renumber the rest
**Priority:** P2 · **Type:** Functional
**Expected:** No confirmation dialog; one fewer vehicle; the former Vehicle 2 is now Vehicle 1; labels renumber from 1.

### TC PCCI015 — Unsaved changes should be discarded on reload
**Priority:** P2 · **Type:** State
**Steps:** Change Address 2, remove a vehicle, reload.
**Expected:** Original Address 2 and vehicle count are back; no save request.

### TC PCCI016 — A valid save should send the form values and show a success toast
**Priority:** P0 · **Type:** Functional (mocked API)
**Steps:** Set Address 2 to "Suite 42" and click Save.
**Expected:** Exactly one `PUT`; the body has the edited Address 2 and the unchanged email, phone, address, contacts and vehicles; toast "Success / Customer information saved successfully"; button back to "Save Changes".

### TC PCCI017 — A failed save should show the server error in an error toast
**Priority:** P1 · **Type:** Negative (mocked API)
**Expected:** On a 400 `{ success: false, error: "Mocked server error" }` the toast reads "Error / Mocked server error"; the button returns to "Save Changes" and is enabled.

### TC PCCI018 — Save button should show "Saving..." while the save is in progress
**Priority:** P3 · **Type:** UI (mocked API, 4 s delay)
**Expected:** Button reads "Saving..." and is disabled until the response, then "Save Changes" again.

### TC PCCI019 — Saving with an incomplete phone number should be rejected
**Priority:** P1 · **Type:** Validation
**Steps:** Enter "123" as the phone number and click Save.
**Expected:** A validation error and no save request.
**History:** Failed on 2026-10-28 (sent as `+1123`); passes on 2026-11-18, so `test.fail()` was removed.

### TC PCCI020 — Page should show the same customer information for every account
**Priority:** P1 · **Type:** Cross-account consistency
**Expected:** The `GET` data and the Email field are identical for Smoke Testing and child residential.

### TC PCCI021 — In All Accounts mode the sidebar link should be hidden but the URL should still open the page
**Priority:** P2 · **Type:** Access
**Expected:** No "Customer Information" sidebar link; opening the URL stays on the page and shows the h1 *(see Observation 5)*.

### TC PCCI022 — Unauthenticated user should be redirected away from Customer Information
**Priority:** P1 · **Type:** Security
**Expected:** In a fresh browser the URL no longer contains `/accounts/customer-information`.

### Zip Code (PCCI023–029)
**Assumed rule:** Country only offers United States, so a valid Zip Code is a US ZIP: 5 digits (`10001`, `01234`) or ZIP+4 (`10001-1234`). Confirm with the team. Today the only check is "required".

**Field (2026-10-28):** `<input name="zipCode" type="text" required autocomplete="postal-code">`. No `maxlength`, no `pattern`, no `inputmode="numeric"`.

**Results of every input tried on 2026-10-28** (saves mocked; "sent" = the save request went out). *Re-run 2026-11-18: the 🐞 rows below are now rejected (PCCI025–029 pass).*

| Input | Field error | Sent as | Verdict |
|---|---|---|---|
| *(empty)* | "Zip Code is required" (on blur and on Save) | — not sent | ✅ Correct (PCCI005) |
| `   ` (spaces only) | **none** | — **not sent, no message** | 🐞 Save silently does nothing (PCCI025) |
| `10001`, `01234`, `10001-1234` | none | unchanged, leading zero kept | ✅ Correct (PCCI023) |
| `  10001  ` | none | `10001` | ✅ Trimmed (PCCI024) |
| `ABCDE`, `12A45`, `K1A 0B1`, `SW1A 1AA` | none | unchanged | 🐞 Accepted (PCCI026) |
| `!@#$%`, `-----`, `100.01`, `1000😀` | none | unchanged | 🐞 Accepted (PCCI026) |
| `<b>10001</b>`, `' OR 1=1 --` | none | unchanged, as plain text | 🐞 Accepted (PCCI026); the server's handling wasn't checked |
| `1`, `1234`, `123456`, `1542333333333` | none | unchanged | 🐞 Accepted (PCCI027) |
| 100 / 500 digits | none | unchanged | 🐞 Accepted, no length limit (PCCI027, PCCI029) |
| `100011234`, `10001-12`, `100 01`, `-1000` | none | unchanged | 🐞 Accepted (PCCI028) |
| `00000` | none | unchanged | ⚠️ Format-valid but not a real ZIP; not tested |

**Not covered (needs a real save):** whether the API itself rejects bad zip codes. All results above are client-side only. The saved `1542333333333` suggests the server accepts them too.

### TC PCCI023 — A valid US Zip Code should be saved exactly as entered
**Priority:** P1 · **Type:** Functional (mocked API)
**Expected:** For `10001`, `01234` and `10001-1234`: no field error; one save; `zipCode` is exactly the value entered, with the leading zero kept.

### TC PCCI024 — Spaces around a Zip Code should be trimmed before saving
**Priority:** P3 · **Type:** Functional (mocked API)
**Expected:** `  10001  ` is sent as `10001`.

### TC PCCI025 — A Zip Code of only spaces should show the required error
**Priority:** P2 · **Type:** Validation
**Expected:** "Zip Code is required"; no save.
**History:** On 2026-10-28 Save silently did nothing (no error); passes on 2026-11-18, so `test.fail()` was removed.

### TC PCCI026–028 — Invalid Zip Codes should be rejected
**Priority:** P1 / P1 / P2 · **Type:** Validation
**Steps:** For each value in the table above, enter it and click Save.
**Expected:** A validation error and no save for every value.
**History:** On 2026-10-28 every value was sent unchanged; all rejected on 2026-11-18, so `test.fail()` was removed.

### TC PCCI029 — The Zip Code should not accept more than 10 characters
**Priority:** P2 · **Type:** Boundary
**Expected:** Typing 14 digits leaves at most 10 characters (the length of ZIP+4).
**History:** No limit on 2026-10-28; capped on 2026-11-18, so `test.fail()` was removed.

---

## Notes
- Escape does **not** close the phone country dropdown; pick a country (or click the selector again). An open dropdown covers the Country field and blocks clicks until timeout.
- Phone country options are `<button class="country-option">` inside `role="listbox"`, not `role="option"`.
- Each test costs about 30 s of setup; the full suite takes about 8 minutes.

### Observations to raise with the team (found 2026-10-28)
| # | Observation | Why it matters |
|---|---|---|
| 1 | *(Fixed by 2026-11-18 — PCCI019 passes.)* The phone number had no length check: "123" is sent as `+1123` (PCCI019). Saved data already has `+11222222333` (shown as "1 (222) 222-333") and an emergency phone `+11333333333`. | Invalid phone numbers are being stored. |
| 2 | Vehicle Year has no range check: saved years include 5154, 1455 and 1200; 1800 is accepted. | Unrealistic years are being stored. |
| 3 | Year letters: `fill('abc')` is cleared, but letters typed one key at a time stay ("20ab"). Save still rejects them. | Inconsistent input filtering (`inputmode="numeric"`). |
| 4 | *(Fixed by 2026-11-18 — PCCI025–029 pass.)* Zip Code had no format or length check: letters, symbols, 1 to 500 characters and foreign postcodes are all sent (PCCI026–029; saved data: "1542333333333"). Spaces only blocks Save without any message (PCCI025). | Invalid addresses are stored, and users get no feedback in the spaces case. |
| 5 | The sidebar hides the link in All Accounts mode, but the URL still opens the page. Account Info redirects to My Account instead. | Inconsistent access rules between account pages. |
| 6 | No warning when leaving the page with unsaved changes; Remove has no confirmation. | Users can lose edits without noticing. |
| 7 | Country offers only "United States", while the phone selector lists many countries. | Confirm this is intended. |
