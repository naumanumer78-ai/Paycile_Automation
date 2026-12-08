# Super Admin — Gateways Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 10 · 🐞 Bug: 1
<!-- run-status:end -->

## Test Suite Information
- **Module:** Gateway › Gateways (`/gateway/gateways`)
- **Test File:** `tests/superadmin/gateway/gateways.spec.ts`
- **Page Object:** `Pages/superadmin/gateway/GatewaysPage.ts` (extends `GatewayPage`)
- **Locators:** `locators/superadmin/gateway/GatewaysLocators.ts`
- **Total Test Cases:** 11 (PSGG001–PSGG011): 10 passing and 1 known bug (`test.fail`, PSGG011)
- **Written:** 2026-11-06

## Test Data and Write Policy
- **Gateways are system-wide and route real payments.** On dev there are 7: one under provider "Nauman" (Deluxe QA), the rest under Deluxe.
- **PSGG001 checks the live list.** The other tests mock gateways and providers.
- **Writes are always mocked:** create = POST `/api/v1/gateways`; update = PUT `/api/v1/gateways/{id}`.

## Feature Overview
- **Data:** the page loads GET `/api/v1/gateways` and GET `/api/v1/gateways/providers` together. The provider's name, or its code when it has no name, labels the Provider column.
- **Table:** ID, Identifier, Name, Env, Base URL (truncated; full value in `title`), Provider, Default (green "Yes" / grey "No"), Actions (Edit).
  - Env, Provider and Default are badges displayed in upper case.
  - "—" stands in for blanks.
- **Empty:** 'No gateways found. Click "Add Gateway" to create one.'
- **Add / Edit modal** ("Add Gateway" / "Edit Gateway"):
  - Fields: Gateway Provider\* (select; locked when editing), Gateway Identifier\* (max 50), Gateway Name\* (max 100), Environment (max 50), Base URL (max 300, must be http(s)), Default Gateway (off by default).
  - Messages: "Gateway provider is required.", "Gateway identifier is required.", "Gateway name is required.", "Enter a valid URL starting with http:// or https://.".
  - If the providers fail to load, the form shows "Failed to load providers. Retry".
- **Save:**
  - Create sends `gatewayProviderId` as a number, trimmed identifier and name, and `null` for a blank environment or base URL.
  - Update sends everything except the provider.
  - Toasts: "Gateway created successfully." (then the list reloads) and "Gateway updated successfully." (the returned row replaces the old one). Errors show the API's message and keep the form open.

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSGG001 | Live list | Headers; every API gateway with its provider name, upper-case Env / Provider / Yes-No and "—" for blanks |
| ✅ Automated | PSGG002 | Display rules (mocked) | A provider without a name shows its code; Default badge classes; Base URL `title` |
| ✅ Automated | PSGG003 | Empty (mocked) | Empty-state text |
| ✅ Automated | PSGG004 | Add form | Provider options = placeholder + providers; maxlengths 50 / 100 / 50 / 300; Default unchecked; "Create" disabled |
| ✅ Automated | PSGG005 | Required | The three required messages on touch; Create enables once they are filled |
| ✅ Automated | PSGG006 | Base URL | "not a url" and "ftp://…" show the URL message and block Create; an https URL clears it |
| ✅ Automated | PSGG007 | Create (mocked) | One POST with `gatewayProviderId: 2` (number), trimmed values, `gatewayEnv: null`, `baseUrl: null`, `isDefault: true`; toast; reload; modal closes |
| ✅ Automated | PSGG008 | Edit (mocked) | Pre-filled; provider select disabled; "Update"; one PUT without `gatewayProviderId`; toast; the row shows the update |
| ✅ Automated | PSGG009 | Provider load error | Toast with the API's error; "Failed to load providers." in the form; Retry reloads the options |
| ✅ Automated | PSGG010 | Save rejected (mocked 400) | Toast with the API's error; form stays open; Cancel closes it |
| 🐞 Bug | PSGG011 🐞 | Error without message | **Expected:** "Failed to load gateway providers.". **Actual:** "Http failure response for https://portal-api…/gateways/providers: 500 Internal Server Error" |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSGG011 | Errors without an API message show Angular's technical "Http failure response for …" text (with the API URL) instead of the page's fallback. Every Gateway page shares this `extractApiError` | 2026-11-06 |

## Observations
- **Whitespace-only identifier / name pass `required`.** The page trims them after validation, as on Gateway Providers (PSGP006). Not tested separately here.
- **Three Deluxe gateways are marked Default on dev** (DELUXE_SAND_1, DELUXE-PROD, Deluxe_testing). Nothing stops more than one default per provider.
- **Two gateways share the name "Deluxe Sandbox 1",** so tests find rows by ID.
