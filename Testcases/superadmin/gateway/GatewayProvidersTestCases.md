# Super Admin — Gateway Providers Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 9 · 🐞 Bug: 1
<!-- run-status:end -->

## Test Suite Information
- **Module:** Gateway › Gateway Providers (`/gateway/providers`)
- **Test File:** `tests/superadmin/gateway/gatewayproviders.spec.ts`
- **Page Object:** `Pages/superadmin/gateway/GatewayProvidersPage.ts` (extends `GatewayPage`)
- **Locators:** `locators/superadmin/gateway/GatewayProvidersLocators.ts`
- **Total Test Cases:** 10 (PSGP001–PSGP010): 9 passing and 1 known bug (`test.fail`, PSGP006)
- **Written:** 2026-11-06

## Test Data and Write Policy
- **Providers are system-wide.** On dev there are two: DELUXE "Deluxe" and "Deluxe QA" "Nauman".
- **PSGP001 checks the live list.** The other tests mock it with two providers.
- **Writes are always mocked:** create = POST `/api/v1/gateways/providers`; update = PUT `/api/v1/gateways/providers/{id}`.

## Feature Overview
- **Table:** ID, Provider Code, Provider Name, Description ("—" when empty), Status (green "Active" / grey "Inactive" badge), Actions (Edit).
- **Empty:** 'No gateway providers found. Click "Add Gateway Provider" to create one.'
- **Load error:** a toast with the API's error.
- **Add / Edit modal** ("Add Gateway Provider" / "Edit Gateway Provider"):
  - Provider Code\* (max 100) with the hint 'Must match the adapter's registered code (case-insensitive), e.g. "Deluxe".'
  - Provider Name\* (max 100), Description (max 500), Active (on by default).
  - Touched empty fields show "Provider code is required." / "Provider name is required.".
  - Create / Update stays disabled while the form is invalid.
- **Save** trims code and name, sends a blank description as `null`, and sends `isActive`.
  - Create: toast "Gateway provider created successfully.", closes the form and reloads the list.
  - Update: toast "Gateway provider updated successfully." and the returned provider replaces its row.
  - Errors: a toast with the API's error; the form stays open.
- **The code can be edited on an existing provider.**

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSGP001 | Live list | Headers; one row per API provider, with "—" for blanks; badge class by status |
| ✅ Automated | PSGP002 | Missing values (mocked) | "—" for a null description; grey "Inactive" badge |
| ✅ Automated | PSGP003 | Empty and error (mocked) | Empty-state text; a 500 with an error shows it as a toast |
| ✅ Automated | PSGP004 | Add form | Empty fields with maxlengths 100 / 100 / 500; Active checked; code hint; button "Create" disabled |
| ✅ Automated | PSGP005 | Required | Touching code and name shows both messages and `is-invalid`; Create enables only when both are filled |
| 🐞 Bug | PSGP006 🐞 | Spaces only | **Expected:** "   " is rejected. **Actual:** Create enables and code / name are sent as "" |
| ✅ Automated | PSGP007 | Create (mocked) | One POST `{providerCode, providerName}` trimmed, `description: null`, `isActive: false`; toast; modal closes; list reloads |
| ✅ Automated | PSGP008 | Create rejected (mocked 400) | Toast with the API's error; the form stays open |
| ✅ Automated | PSGP009 | Edit (mocked) | Pre-filled form, button "Update"; one PUT to `/providers/{id}` with trimmed values; toast; the row shows the update |
| ✅ Automated | PSGP010 | Cancel / X | Both close the form; nothing is sent |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSGP006 | Whitespace-only Provider Code / Name pass `required` and are trimmed to "" after validation, so an empty provider can be saved | 2026-11-06 |

## Observations
- An HTTP error without an API message shows Angular's raw "Http failure response for …" text instead of "Failed to load gateway providers." (same `extractApiError` as Gateways PSGG011 and High Yield Savings PSHY006).
