# Super Admin — System Catalog Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 17 · 🐞 Bug: 3
> - PSSC001: ✅ Automated (flaky) — flaky: failed in the full run (Error: locator.click: Target page, context or browser has been closed), passed on re-run
<!-- run-status:end -->

## Test Suite Information
- **Module:** Sys Administration › System Catalog (`/system-catalog`)
- **Test File:** `tests/superadmin/system-catalog/systemcatalog.spec.ts`
- **Page Object:** `Pages/superadmin/system-catalog/SystemCatalogPage.ts`
- **Locators:** `locators/superadmin/system-catalog/SystemCatalogLocators.ts`
- **Total Test Cases:** 20 (PSSC001–PSSC020): 17 passing and 3 known bugs (`test.fail`, PSSC011–PSSC013)
- **Written:** 2026-11-06

## Test Data and Write Policy
- **What the page holds:** the platform's system-defined services (Monthly Rent, Parking, Late Fee, etc.). Every organization copies from this catalog.
- **What dev returns:** GET `/api/v1/service-definitions` returns 23 entries: 10 system-defined ones and 13 organization copies, which the page hides.
- **All writes are always mocked** (`interceptWrites`):
  - create = POST `/api/v1/service-definitions/system`
  - edit and activate / deactivate = PUT `…/system/{id}`
  - delete = DELETE `…/system/{id}`
- **Live tests:** PSSC001, PSSC002 and PSSC015 read the live list and open / cancel the edit form. The rest use five mocked services (one per billing type, one unknown type, one inactive) plus one organization copy.

## Feature Overview
- **Header:** title "System Catalog", a description, "Search by code or name..." and "Add System Service".
- **Search:** filters on the client by code or name; trimmed, case-insensitive, partial.
- **Table:** Code (badge), Name, Billing Type, Unit of Measure ("-" when blank), Status (green Active / grey Inactive), Actions ("More actions" menu).
  - Billing labels: Recurring, One-Time, Recurring or One-Time, Usage-Based. An unknown value shows "-".
  - Empty list, or a search with no match: "No system-defined services yet.".
  - Load error: toast "Failed to load the system catalog.".
- **Row menu:** Edit details; Deactivate or Activate (depending on state); Delete.
- **Add System Service modal** (static backdrop):
  - Code\* (e.g. PARKING), Name\* (e.g. Parking), Description, Default Billing Type\* (default Recurring), Default Unit of Measure (max 50).
  - Create with missing fields shows "Code is required." / "Name is required." and sends nothing.
  - Create trims the values and sends `null` for blanks → "Service added to the platform catalog.", the modal closes and the list reloads.
  - Error: the API's message, else "Failed to save the service."; the modal stays open.
- **Edit Service:**
  - Same form, with the Code read-only and an "Active" checkbox. Save Changes sends `{name, description, defaultBillingType, defaultUnitOfMeasure, isActive}` (no code) → "Service updated.".
- **Activate / Deactivate:**
  - No confirmation. Re-sends the service with `isActive` flipped → "Service activated." / "Service deactivated.".
  - Error: the API's message, else "Failed to update status.".
- **Delete:**
  - Confirmation `Delete "<name>"?`: "This will soft-delete the platform catalog entry. It's blocked if it's still copied into an organization's catalog — deactivate it instead." (Cancel / Delete) → "Service deleted.".
  - Error: shown in a red box inside the dialog (the API's message, else the "still copied … deactivate it instead" fallback); the dialog stays open.

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated (flaky) | PSSC001 | Layout | Title, breadcrumb Home > System Catalog, description, empty search, Add enabled, headers |
| ✅ Automated | PSSC002 | Live list | Rows equal the API's system-defined services in order (labels, "-", status); organization copies hidden |
| ✅ Automated | PSSC003 | Labels and badges (mocked) | Four billing labels; unknown type and blank unit "-"; Active `bg-success`, Inactive `bg-secondary`; code badge |
| ✅ Automated | PSSC004 | Search (mocked) | "mock_us" → MOCK_USAGE; "  either WAY " → MOCK_EITHER; "time" → MOCK_ONCE; the hidden org copy can't be found; clearing restores 5 |
| ✅ Automated | PSSC005 | Empty (mocked) | Only an org copy: "No system-defined services yet.", no table |
| ✅ Automated | PSSC006 | Load error (mocked 500) | Toast "Failed to load the system catalog." |
| ✅ Automated | PSSC007 | Row menu (mocked) | Active: Edit details / Deactivate / Delete; inactive: Edit details / Activate / Delete |
| ✅ Automated | PSSC008 | Add form | Title, labels, placeholders, empty values, billing options, Recurring default, unit maxlength 50, no Active box, "Create Service"; X closes and sends nothing |
| ✅ Automated | PSSC009 | Required | Empty Create shows both messages, sends nothing and keeps the modal open; filling clears them |
| ✅ Automated | PSSC010 | Create (mocked) | One POST `{code "QA_HOURLY", name "QA Hourly Service", description null, "UsageBased", "Hour"}`; toast; closes; reload |
| 🐞 Bug | PSSC011 🐞 | Code > 50 | **Expected:** a length message. **Actual:** "Code is required." |
| 🐞 Bug | PSSC012 🐞 | Description > 1000 | **Expected:** a message explaining why. **Actual:** Create silently does nothing |
| 🐞 Bug | PSSC013 🐞 | Spaces-only name | **Expected:** "Name is required." and nothing sent. **Actual:** POST with `name: ""` |
| ✅ Automated | PSSC014 | Create error (mocked) | The API's message, then "Failed to save the service."; modal and values kept |
| ✅ Automated | PSSC015 | Edit (live) | "Edit Service" pre-filled from the API; code read-only; Active matches; "Save Changes"; Cancel sends nothing |
| ✅ Automated | PSSC016 | Save (mocked) | One PUT `/system/901` `{name trimmed, description null, "RecurringOrOneTime", unit null, isActive false}`; toast; reload |
| ✅ Automated | PSSC017 | Toggle (mocked) | Deactivate 901 and Activate 903: PUTs with only `isActive` flipped; both toasts; no confirmation; reloads |
| ✅ Automated | PSSC018 | Toggle error (mocked) | The API's message, then "Failed to update status."; status unchanged |
| ✅ Automated | PSSC019 | Delete (mocked) | Confirmation title and text; Cancel sends nothing; Delete sends one DELETE `/system/904`; toast; reload |
| ✅ Automated | PSSC020 | Delete error (mocked) | The red box shows the API's message, then the fallback; dialog stays open; reopening starts clean |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSSC011 | Code is limited to 50 characters, but the field has no `maxlength` and only one message: a 60-character code shows "Code is required." | 2026-11-06 |
| PSSC012 | Description is limited to 1000 characters, with no `maxlength` and no message: Create silently does nothing | 2026-11-06 |
| PSSC013 | A Name of only spaces passes validation; the request is sent with `name: ""` | 2026-11-06 |

## Observations (not bugs)
- A search with no match shows "No system-defined services yet.", the same text as an empty catalog.
- Deactivate and Activate act immediately, with no confirmation, on a catalog shared by every organization.
- The Name has a 200-character limit in the source; it would show the same wrong "required" message as PSSC011. Not tested separately.

## Not Automated
- Real create / edit / activate / deactivate / delete: they change what every organization can copy.
