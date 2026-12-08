# Super Admin — Account Setup › Account Information Test Cases

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 13 · 🐞 Bug: 1
> - PSAC039: fixed 2026-11-18 — the Chicago offset follows daylight saving (UTC-06:00 in winter); the test now accepts UTC-05:00 or UTC-06:00
> - PSAC042: bug fixed — `test.fail()` removed 2026-11-18
<!-- run-status:end -->

## Test Suite Information
- **Module:** Account Information (card on the [Account Setup hub](AccountSetupTestCases.md))
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/account-setup/accountinformation.spec.ts`
- **Page Object:** `Pages/superadmin/account-setup/AccountInformationPage.ts` (extends `AccountSetupPage`)
- **Locators:** `locators/superadmin/account-setup/AccountInformationLocators.ts` (account dropdown selectors are in `AccountSetupLocators.ts`)
- **Page URL:** `/account-setup/account-information`
- **Total Test Cases:** 14 (PSAC013, PSAC030–PSAC042)
- **Created:** 2026-10-29

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 13 | PSAC013, PSAC030–PSAC040, PSAC042 |
| 🐞 Automated as known bug (`test.fail`) | 1 | PSAC041 |

## Test Data and Write Policy
- Org and data rules: see the [hub file](AccountSetupTestCases.md#test-data-and-write-policy-applies-to-all-account-setup-files).
- Expected values come from `/accounts/tree`, `/accounts/information/account-ids` and `/accounts/{id}/information`. Test accounts: "withInfo" = a non-root container with saved information; "withoutInfo" = one with none.
- All saves are mocked with `interceptInfoWrites()`.

## Feature Overview
- **Dropdowns:**
  - Select Account is a custom dropdown of container accounts.
  - "Copy information from" is disabled until an account is chosen. It then lists the accounts with saved information, except the selected one.
- **Form sections:**
  - **Contact:** name (200), email (320), phone with a +1 picker, shown as (xxx) xxx-xxxx and saved as +1xxxxxxxxxx, and website (500).
  - **Address:** address 1 and 2 (250 each), city (100), a US State select, zip (20) and country (default United States).
  - **Identifiers & timezone:** Tax id (50, masked, with Show/Hide) and a searchable Time zone picker.
  - **Notes** (1000).
- **Save:**
  - Sends PUT `/accounts/{id}/information` as JSON and shows "Account information saved."
  - An invalid email or URL disables Save.
- **Copy** fills the form without saving.
- **Switching accounts** discards unsaved edits with no prompt.

## Test Cases

| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAC013 | Opening state | "-- Choose an account --" enabled, "Copy information from" disabled, empty-state text |
| ✅ Automated | PSAC030 | Account dropdown | Placeholder + every container |
| ✅ Automated | PSAC031 | Saved account | Sections Contact / Address / Identifiers & timezone / Notes; fields equal API values (phone shown as (xxx) xxx-xxxx); Save enabled |
| ✅ Automated | PSAC032 | Account without info | Text fields empty, State "-- Select --", Country "United States" |
| ✅ Automated | PSAC033 | Copy-from options | Accounts with saved info, minus the selected one |
| ✅ Automated | PSAC034 | Max lengths | contactName 200, email 320, website 500, address 250/250, city 100, zip 20, taxId 50, notes 1000 |
| ✅ Automated | PSAC035 | Email / URL validation | "Enter a valid email address (max 320 characters).", "Enter a valid URL starting with http:// or https://."; Save disabled; nothing sent |
| ✅ Automated | PSAC036 | Save (mocked) | One PUT `/accounts/{id}/information` with edits + unchanged fields (phone as +1…); toast "Account information saved." |
| ✅ Automated | PSAC037 | Copy then Save (mocked) | Copy fills form, selected account unchanged, nothing sent; Save → PUT to the **selected** account with the source's values |
| ✅ Automated | PSAC038 | Tax id mask | `type=password` by default; "Show tax id" → `type=text`, button becomes "Hide tax id" |
| ✅ Automated | PSAC039 | Time zone search | "Chicago" → "(UTC-06:00) Central Time (Chicago)" in winter / "(UTC-05:00) …" in summer (offset follows daylight saving); "(UTC-11:00) Niue Time" not listed |
| ✅ Automated | PSAC040 | Unsaved edits | Switch account and back → saved City shown, no prompt |
| 🐞 Bug | PSAC041 🐞 | Zip format | **Expected:** "abc" rejected. **Actual:** no error, Save enabled (13-digit zip `1542333333333` already saved on one account) |
| ✅ Automated (bug fixed) | PSAC042 | Phone length | "123" is rejected: Save disabled. Was a bug on 2026-10-29 (no error, Save enabled); passes since 2026-11-12, `test.fail()` removed 2026-11-18 |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSAC041 | Zip code accepts letters and any length, with no error; a 13-digit zip is already saved | 2026-10-29 |
| ~~PSAC042~~ | ~~Primary phone accepts "123", with no error~~ — fixed (passes since 2026-11-12) | 2026-10-29 |

## Observations (not filed as bugs)
- **Unsaved edits are dropped silently** when you switch accounts, with no prompt.

## Not Automated
- Real writes of any kind.
