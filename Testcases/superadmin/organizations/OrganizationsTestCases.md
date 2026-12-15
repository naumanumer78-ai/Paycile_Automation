# Super Admin — Organizations Test Cases

<!-- run-status:start -->
> **Run status (2026-12-01, dev):** ✅ 34 passed · 🐞 1 known bug (PSOR004)
> - **2026-12-15:** ✅ PSOR034 bug fixed in the app: a hard load of /tenants shows the heading and breadcrumb (3 of 3). `test.fail()` removed; it's a normal test now. The same fix covers Account Setup PSAC011 and Contract Templates PSCT010.
> - **Redesign 2026-12-01:** status badge "Enabled" → "Active"; "Disable" → "Deactivate" with a confirm dialog and a required reason; 15 industry types (labels ≠ posted values); new required Organization Type (Merchant / ISO — ISO hides Industry Type and posts "Other"); Primary Email now required; Active checkbox removed. PSOR001, 004, 006, 007, 018, 023, 024, 025, 028, 033 updated; PSOR035 added.
> - **PSOR004 🐞 (2026-12-01):** deactivated organizations are counted in Total / Disabled but are not listed, so they can't be reached to reactivate (dev: "smoke ISO Testing 1", ID 45).
> - PSOR024: fixed 2026-11-18 — Industry Type now offers Propane / Property / Other
> - PSOR031: bug fixed — `test.fail()` removed 2026-11-18
> - PSOR034: ⚠️ Bug not reproduced — Marked test.fail but passed in both runs — bug looks fixed
<!-- run-status:end -->

## Test Suite Information
- **Module:** Organizations (Super Admin portal, platform-level, not org-scoped)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/organizations/organizations.spec.ts`
- **Page Object:** `Pages/superadmin/organizations/OrganizationsPage.ts`
- **Locators:** `locators/superadmin/organizations/OrganizationsLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl` = `https://kind-sea-082dc180f.7.azurestaticapps.net`)
- **Page URLs:** `/tenants` (list), `/tenants/add` (create), `/tenants/{id}` (detail), `/tenants/{id}?edit=true` (edit)
- **Total Test Cases:** 35
- **Rewritten:** 2026-10-28, after the super admin redesign (old suite targeted `/organizations` and a modal form that no longer exist)

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 34 | PSOR001–PSOR003, PSOR005–PSOR035 |
| 🐞 Automated as known bug (`test.fail`) | 1 | PSOR004 (since 2026-12-01) |

Last run 2026-10-28: 34/34 as expected (32 passed, 2 known bugs failed as expected).

## Test Data and Write Policy
- **Automation org:** `config.superadminOrgs.writableOrg` = **"Automation QA Org"** (ID 26).
- **PSOR001 is the only real write in this file, and it is idempotent.** It searches the list first. If the org already exists, nothing is submitted. If it is missing, PSOR001 creates it through the "Add Organization" form. Organizations must not be created on every run: Delete is irreversible, and the shared dev data gets polluted.
- Every other Save, Create, Disable and Delete either:
  - is cancelled, or
  - is answered by a mocked API via `interceptOrganizationWrites()`. The mock answers non-GET calls to `/tenants/organizations**` and `/tenants/brandings` with a fake success.

## What happened to the old cases

| Old | Now | Reason |
|-----|-----|--------|
| PSOR001 (heading "System Organizations", breadcrumb Home > System) | PSOR002 | Heading is now "Organizations", breadcrumb Home > Organizations |
| PSOR002 stat counts | PSOR004 | Kept |
| PSOR003 columns | PSOR005 | Now 3 columns (Actions added) |
| PSOR004 avatar/name/ID | PSOR006 | Kept, targets the automation org |
| PSOR005 Enabled badge | PSOR006 | Merged |
| PSOR006–009 search | PSOR008–011 | Kept; searched "Vandelay", which no longer exists |
| PSOR010–015 Add modal | PSOR024–028, PSOR032 | Modal replaced by full `/tenants/add` page with 7 fields |
| PSOR016 create (not automated) | PSOR001 (real, idempotent), PSOR033 (mocked) | Automated |
| PSOR017 cursor:pointer | PSOR014 | Replaced by the actual row-click behaviour |
| PSOR018 row click (not automated) | PSOR014 | Destination now known: read-only detail page |
| PSOR019 Export stub | PSOR012 | Kept |
| PSOR020 "/organizations only via sidebar" | PSOR013 | `/organizations` now just redirects to `/dashboard` |
| PSOR021 sidebar under "System Administration" | PSOR003 | Link moved to ORG MANAGEMENT |

## Feature Overview
- **List (`/tenants`):**
  - Heading "Organizations" and breadcrumb Home > Organizations.
  - Stat cards: Total Organizations and Active Organizations (15 / 15 on 2026-10-28).
  - Toolbar: search box ("Search organizations by name..."), Export, Add Organization.
  - Table rows (`tr.tenant-row`) show:
    - an initials avatar, the name, and "ID: n";
    - a Status badge;
    - three icon buttons, identified only by `title`: Edit Organization, Deactivate Organization, Delete Organization.
- **Row click:** opens `/tenants/{id}`, a read-only "Organization Detail" view.
  - It shows Organization ID, Status, Name, Legal Name, Industry Type, Website, Email and Phone.
  - Action buttons: Edit / Deactivate / Delete Organization, Organization Setup (goes to `/tenant-setup`), Back to Organizations.
- **Edit:** `/tenants/{id}?edit=true` has the same fields as Add, plus Save Changes and Cancel.
- **Add (`/tenants/add`) fields:**
  - Organization Name * (maxlength 200)
  - Legal Name (250)
  - Industry Type * (15 options since 2026-12-01, default Property Management; hidden when Organization Type is ISO)
  - Organization Type * (Merchant / ISO, default Merchant; added 2026-12-01)
  - Website URL (must start with http:// or https://)
  - Primary Email
  - Primary Phone (US mask, 10 digits)
  - Active checkbox (checked by default)
- **Create flow:**
  - `POST /portal/api/v1/tenants/organizations` with body `{organizationName, legalName, industryType, organizationType, websiteUrl, primaryEmail, primaryPhone}` (isActive dropped 2026-12-01).
  - Then `POST /api/v1/tenants/brandings` (multipart), which creates default Paycile branding for the new organizationId.
  - Shows the toast "Organization created successfully." and returns to `/tenants`.
- **Deactivate (since 2026-12-01):** opens a confirmation dialog with a required reason, then sends `PATCH /portal/api/v1/tenants/organizations/{id}/status` `{status: "Deactivated", reason}`. (Before: "Disable" sent `PATCH …/isActive?isActive=false` immediately, with no confirmation.)
- **Delete:** opens a "Confirm Delete" dialog ("Are you sure you want to delete "<name>"?") with Cancel / Delete.

## Key Locators
| Element | Locator |
|---------|---------|
| Rows | `table tbody tr.tenant-row` |
| Row by name | row filtered by exact `.fw-medium` text |
| Row actions | `getByTitle('Edit Organization' / 'Deactivate Organization' / 'Delete Organization')` |
| Form fields | `#organizationName`, `#legalName`, `#industryType`, `#websiteUrl`, `#primaryEmail`, `#primaryPhone`, `#organizationType` (`#isActive` removed 2026-12-01) |
| Field errors | `.invalid-feedback` |
| Delete dialog | `getByRole('dialog')` filtered by "Confirm Delete" |
| Toasts | `app-toasts ngb-toast` |

---

## Test Cases

### ✅ Automated [2026-11-12] PSOR001 — Automation organization is created only if it does not already exist
- **Priority:** P0 · **Type:** Setup / Functional (real write, idempotent)
- **Steps:**
  1. Open Organizations from the sidebar.
  2. Search "Automation QA Org".
  3. If no row is found, click Add Organization, fill Name = "Automation QA Org", Legal Name = "Automation QA Org (test automation - do not use)", Industry = Property Management, Primary Email = automation-qa-org@yopmail.com (required since 2026-12-01), then click Create Organization.
  4. Search again.
- **Expected:**
  - Exactly one "Automation QA Org" row with status Active.
  - On a second run, nothing is created: the test annotates "already existed - nothing created".

### ✅ Automated [2026-11-12] PSOR002 — List page layout
- **Priority:** P0 · **Steps:** Open Organizations from the sidebar.
- **Expected:** Heading "Organizations"; breadcrumb Home > Organizations; both stat cards; search box; Export and Add Organization buttons.

### ✅ Automated [2026-11-12] PSOR003 — Sidebar link opens /tenants
- **Priority:** P1 · **Steps:** From /dashboard, click the "Organizations" link (ORG MANAGEMENT).
- **Expected:** The URL path is `/tenants` and the table loads.

### 🐞 Known bug [2026-12-01] PSOR004 — Stat cards match the table
- **Priority:** P1 · **Steps:** Clear the search, then compare the stat cards with the rows.
- **Expected:** Total = row count; Active = rows with an Active badge.
- **Actual (2026-12-01):** Total = 30, Active = 29, Disabled = 1, but only 29 rows are listed. The deactivated organization ("smoke ISO Testing 1", ID 45) is not shown, and there is no filter or tab to reach it to reactivate it. Automated with `test.fail()` only while the Disabled card is above 0.

### ✅ Automated [2026-11-12] PSOR005 — Table columns
- **Priority:** P1 · **Expected:** Organization, Status and Actions column headers.

### ✅ Automated [2026-11-12] PSOR006 — Row content
- **Priority:** P2 · **Expected:** The automation org row shows avatar "AO", name "Automation QA Org", "ID: n" and an Active badge (was "Enabled" before 2026-12-01).

### ✅ Automated [2026-12-04] PSOR007 — Row action buttons
- **Priority:** P1 · **Expected:** Edit Organization, Suspend or Deactivate Organization and Delete Organization icon buttons are visible on the row ("Disable" became "Deactivate" 2026-12-01, then "Suspend or Deactivate" by 2026-12-04).

### ✅ Automated [2026-11-12] PSOR008 — Search: partial and case-insensitive
- **Priority:** P1 · **Steps:** Search "Automation", then "automation qa".
- **Expected:** "Automation QA Org" is listed, and every visible name contains the query (case-insensitive).

### ✅ Automated [2026-11-12] PSOR009 — Search does not change stat cards
- **Priority:** P2 · **Expected:** Total and Active stay the same while the table is filtered.

### ✅ Automated [2026-11-12] PSOR010 — No-match message
- **Priority:** P2 · **Steps:** Search "zzzznotfound".
- **Expected:** `No organizations found matching "zzzznotfound"` and 0 rows.

### ✅ Automated [2026-11-12] PSOR011 — Clearing the search restores the list
- **Priority:** P2 · **Expected:** The filtered count is lower than the full count; after clearing, the count equals the original.

### ✅ Automated [2026-11-12] PSOR012 — Export is a stub
- **Priority:** P3 · **Expected:** The toast "Export functionality not implemented yet" appears. No download.

### ✅ Automated [2026-11-12] PSOR013 — Old /organizations URL
- **Priority:** P3 · **Steps:** Hard-navigate to `/organizations`.
- **Expected:** Redirects to `/dashboard`.

### ✅ Automated [2026-11-12] PSOR014 — Row click opens the read-only detail page
- **Priority:** P1 · **Steps:** Click the automation org's name.
- **Expected:**
  - URL is `/tenants/{id}`.
  - Organization ID, Name and Industry Type match the row.
  - No editable inputs.
  - Edit / Suspend or Deactivate / Delete / Organization Setup / Back to Organizations buttons are visible.

### ✅ Automated [2026-11-12] PSOR015 — Back to Organizations
- **Priority:** P2 · **Expected:** Returns to `/tenants`.

### ✅ Automated [2026-11-12] PSOR016 — Non-existent ID
- **Priority:** P3 · **Steps:** Open `/tenants/999999`.
- **Expected:** Redirected to the `/tenants` list.

### ✅ Automated [2026-11-12] PSOR017 — Organization Setup button switches to that org
- **Priority:** P1 · **Steps:**
  1. Open the Nauman Umer Property detail page and click Organization Setup.
  2. Open the Automation QA Org detail page and click Organization Setup.
- **Expected:** `/tenant-setup` opens, and the header org switcher shows "Automation QA Org".
- **Note:** Confirmed passing 2026-10-28. An earlier probe that blocked all non-GET requests seemed to show no switch. That was likely an artefact of the blocking; with real requests the switch works.

### ✅ Automated [2026-11-12] PSOR018 — Edit opens a pre-filled form
- **Priority:** P1 · **Expected:** URL is `/tenants/{id}?edit=true`; Name = "Automation QA Org"; Industry = Property Management; Organization Type = Merchant.
- Primary Email is required since 2026-12-01 and the automation org has none, so Save Changes is disabled until an email is typed, then enabled (nothing is saved).

### ✅ Automated [2026-11-12] PSOR019 — Save Changes disabled with an empty name
- **Priority:** P1 · **Steps:** Clear Organization Name.
- **Expected:** Save Changes is disabled.

### ✅ Automated [2026-11-12] PSOR020 — Cancel edit discards changes
- **Priority:** P2 · **Steps:** Change the name, then click Cancel.
- **Expected:** No write request is sent; the original name is shown and the typed name is not.

### ✅ Automated [2026-11-12] PSOR021 — Save Changes sends edited values (mocked)
- **Priority:** P1 · **Steps:** Change Legal Name, Website and Email, then click Save Changes.
- **Expected:** The request body has organizationName = "Automation QA Org" and the edited legalName, websiteUrl and primaryEmail.

### ✅ Automated [2026-11-12] PSOR022 — Delete confirm dialog and Cancel
- **Priority:** P1 · **Expected:**
  - The dialog "Confirm Delete" shows `Are you sure you want to delete "Automation QA Org"?` with Cancel and Delete buttons.
  - Cancel closes it, no request is sent, and the row is still listed.

### ✅ Automated [2026-12-04] PSOR023 — Deactivate asks for a reason and confirmation (mocked)
- **Priority:** P1 · **Steps:** Click Suspend or Deactivate Organization on the automation org row; choose Deactivate; check the dialog; Cancel; open it again, choose Deactivate, enter a reason and confirm.
- **Expected:**
  - Dialog "Change status of Automation QA Org" with Suspend (selected first, with an optional "Suspended until" date) and Deactivate.
  - With Deactivate chosen the date field goes away and the text reads "Deactivating Automation QA Org signs out its users and customers and stops its autopay, recurring invoices and contract charges until it is reactivated."
  - Reason * textarea, max 500 characters. Deactivate is disabled while the reason is empty or only spaces.
  - Cancel closes the dialog and sends nothing.
  - Confirming sends `PATCH …/tenants/organizations/{id}/status` with `{"status":"Deactivated","reason":"…","suspendedUntilUtc":null}` (mocked, so the org stays active).
- **History:** Until 2026-11-18 Disable fired `PATCH …/isActive?isActive=false` immediately, with no confirmation (Observation 2). The 2026-12-01 redesign added the confirmation. By 2026-12-04 the dialog also offered Suspend.

### ✅ Automated [2026-11-18] PSOR024 — Add form layout and defaults
- **Priority:** P0 · **Expected:**
  - URL is `/tenants/add`; heading is "Add Organization".
  - Name, Legal Name, Industry Type, Organization Type, Website URL, Primary Email and Primary Phone are visible.
  - Industry Type lists 15 options (Automotive & Fleet … Other); Property Management is selected.
  - Organization Type lists Merchant / ISO (Independent Sales Organization); Merchant is selected.
  - The Active checkbox was removed 2026-12-01.
  - Cancel and Back to Organizations are visible.

### ✅ Automated [2026-12-01] PSOR025 — Create disabled until a name and Primary Email are entered
- **Priority:** P0 · **Expected:** Create is disabled on an empty form, still disabled with only a name, and enabled once a Primary Email is added (required since 2026-12-01).

### ✅ Automated [2026-11-12] PSOR026 — Whitespace-only name
- **Priority:** P2 · **Expected:** Create stays disabled.

### ✅ Automated [2026-11-12] PSOR027 — Name max length
- **Priority:** P2 · **Steps:** Type 250 characters.
- **Expected:** Only 200 characters are kept.

### ✅ Automated [2026-11-12] PSOR028 — Website URL validation
- **Priority:** P1 · **Steps:** Enter a name and Primary Email (both required), then try each URL.
- **Expected:**
  - "not a url" and "example.com" show "Enter a valid URL starting with http:// or https://." and disable Create.
  - "https://example.com" clears the error.

### ✅ Automated [2026-11-12] PSOR029 — Primary Email validation
- **Priority:** P1 · **Expected:**
  - "bad" and "a@b" show "Enter a valid primary email address." and disable Create.
  - "a@b.com" clears the error.

### ✅ Automated [2026-11-12] PSOR030 — Primary Phone mask
- **Priority:** P2 · **Expected:**
  - "2025550123" becomes "(202) 555-0123".
  - Extra digits are cut at 10.
  - Letters are ignored.

### ✅ Automated [2026-11-18] PSOR031 — Incomplete phone rejected
- **Priority:** P2 · **Steps:** Enter Name and Phone "12".
- **Expected:** Error shown and Create disabled.
- **History:** On 2026-10-28 no error was shown and Create stayed enabled (known bug). Passes since 2026-11-12; `test.fail()` removed 2026-11-18.

### ✅ Automated [2026-11-12] PSOR032 — Cancel on the Add form
- **Priority:** P2 · **Expected:** Returns to `/tenants`; no write request is sent.

### ✅ Automated [2026-12-01] PSOR033 — Create submits correct payload (mocked)
- **Priority:** P0 · **Steps:** Fill all fields (Industry = Energy & Fuel, Organization Type = Merchant) and click Create Organization.
- **Expected:**
  - POST `/tenants/organizations` carries every field: industryType "Propane" (the value behind "Energy & Fuel"), organizationType "Merchant", primaryPhone "+12025550123". isActive is no longer sent (2026-12-01).
  - POST `/tenants/brandings` follows for the returned organizationId.
  - The toast "Organization created successfully." appears and the page returns to `/tenants`.

### ✅ Automated (bug fixed) [2026-12-15] PSOR034 — Heading and breadcrumb on direct load
- **Priority:** P3 · **Steps:** Hard-load `/tenants` (refresh or pasted link).
- **Expected:** Heading "Organizations" and the breadcrumb render.
- **History:** Until 2026-12-01 the table loaded but the heading `<h4>` and breadcrumb stayed empty until in-app navigation (known bug, `test.fail()`). Fixed in the app by 2026-12-15 (3 of 3 hard loads); `test.fail()` removed.

### ✅ Automated [2026-12-01] PSOR035 — ISO organization type hides Industry Type (mocked)
- **Priority:** P1 · **Steps:** On the Add form, pick an industry, switch Organization Type to ISO, back to Merchant, then ISO again, and click Create Organization.
- **Expected:**
  - With ISO, the Industry Type field is removed; with Merchant it comes back.
  - The create request sends organizationType "Iso" and industryType "Other" (by design: ISOs have no industry).
  - The page returns to the Organizations list.

---

## Observations

| # | Observation | Severity | Covered by |
|---|-------------|----------|-----------|
| 1 | ~~Incomplete phone number accepted on create/edit~~ — fixed (passes since 2026-11-12) | Medium | PSOR031 |
| 2 | ~~Disable organization applies instantly with no confirmation~~ — fixed 2026-12-01: Deactivate now has a confirmation with a required reason | Medium (UX/risk) | PSOR023 |
| 7 | Deactivated organizations are counted in the stat cards but not listed; nothing on the page reaches them to reactivate (2026-12-01) | Medium | PSOR004 |
| 3 | ~~Heading and breadcrumb blank on direct load of `/tenants`~~ — fixed 2026-12-15 | Low | PSOR034 |
| 4 | Export is still an unimplemented stub | Low | PSOR012 |
| 5 | Hard `goto` never fires the `load` event within 30 s, so `domcontentloaded` is used | Test infra | Page object |
| 6 | Mocked create showed "Error loading organization details" after success, because the mocked ID doesn't exist (mock artefact, not a bug) | — | PSOR033 |
