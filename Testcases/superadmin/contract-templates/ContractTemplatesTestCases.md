# Super Admin — Contract Templates Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 46 · 🐞 Bug: 1
> - **2026-12-15:** PSCT010 bug fixed in the app — a hard load now shows the page title (3/3); `test.fail` removed, now a normal ✅ test. (The same fix makes PSOR034 / PSAC011 pass unexpectedly.) PSCT029 updated — Unit Price now blocks the minus sign itself (typing "-5" leaves "5", ArrowDown stops at 0), so "Unit price cannot be negative." can no longer appear; the test checks the block instead. Quantity still accepts -1 and shows its error.
> - **2026-12-01:** Add/Edit form: the Account field is now an ngbDropdown (button#accountId + dropdown items), not a `<select>` (PSCT021, PSCT022, PSCT024). The list page Account filter is still a `<select>`.
> - **2026-12-01:** PSCT012: the lines table header is polled (it renders after the detail loads).
> - PSCT001: ✅ Automated (flaky) — flaky: failed in the full run (TimeoutError: locator.waitFor: Timeout 75000ms exceeded.), passed on re-run
> - PSCT012: ✅ Automated (flaky) — flaky: failed in the full run (Error: expect(received).toEqual(expected) // deep equality), passed on re-run
> - PSCT039: ✅ Automated (flaky) — flaky: failed in the full run (Error: expect(locator).toBeVisible() failed), passed on re-run
<!-- run-status:end -->

## Test Suite Information
- **Module:** Contract Templates (Super Admin portal, org-scoped; sidebar ACCT MANAGEMENT › Contract Templates)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/contract-templates/contracttemplates.spec.ts`
- **Page Object:** `Pages/superadmin/contract-templates/ContractTemplatesPage.ts`
- **Locators:** `locators/superadmin/contract-templates/ContractTemplatesLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl` = `https://kind-sea-082dc180f.7.azurestaticapps.net`)
- **Page URLs:**
  - `/contract-templates` (list)
  - `/contract-templates/add`
  - `/contract-templates/{id}` (read-only detail)
  - `/contract-templates/{id}?edit=true`
- **Total Test Cases:** 47
- **Created:** 2026-10-29
- **Updated:** 2026-11-02 (PSCT028–047: lines, detail actions, documents)

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 46 | PSCT001–PSCT025, PSCT027–PSCT047 |
| 🐞 Automated as known bug (`test.fail`) | 1 | PSCT026 |

Last run 2026-11-02: 47/47 as expected (45 passed, 2 known bugs failed as expected).

## Test Data and Write Policy
- **Org:** `config.superadminOrgs.readOnlyOrg` = **"Nauman Umer Property"**. It has 10 templates, some with codes, lines and documents.
- **Templates are picked from the live list response.**
  - `withDocs` is the first template that has documents.
  - `plain` is any other template.
- **Expected values come from the API, not hard-coded lists.** They're captured from the page's own calls:
  - `GET /contracts?page=1&pageSize=10&isPagination=true&includeLines=false`
  - `GET /contracts/{id}?includeLines=true`
  - `/accounts/tree`
- **Nothing in this file writes.** Every non-GET on `/contracts**` (templates, lines, documents) is answered by `interceptContractWrites()`, which records each call and returns a fake success. Document upload needs the uploaded documents back as `data` (with `data: null` the app shows "Failed to upload documents.").
- **Add Line services are mocked** (`mockAccountServices()` on `GET /accounts/{id}/services`) so the offered list and min/max limits are known. The mock includes the first existing line's real service to check it isn't offered again.
- **Line and document tests use `withDocs`** ("bahria contract 1": 2 lines, 2 documents). Preview and Download are real reads.

## Feature Overview
- **List:**
  - Page title and card title "Contract Templates", breadcrumb Home > Contract Templates.
  - **Toolbar:**
    - Search (`&search=`, server-side, by name or code).
    - Account filter (`&accountId=`). Options are "All accounts" plus every container that has a direct income account, shown as its full path.
    - Clear (disabled until a filter is set).
    - Add Template.
  - **Table:**
    - "Showing 1 to N of T contract templates".
    - Columns: Name, Code (`-` when empty), Account, Billing (Monthly / Quarterly / Semi-Annual / Annual = API 0–3), Actions.
    - No match shows "No Matching Contract Templates".
- **Row menu:**
  - **Update Template** → `?edit=true`.
  - **View Document** → a Documents modal.
  - **Delete** → a "Confirm Delete" modal ("Are you sure you want to delete "<name>"?", Cancel / Delete). Delete sends `DELETE /contracts/{id}` and shows "Contract template deleted successfully."
- **Row click → read-only detail:**
  - Fields: Name, Code (`—`), Account (full path), Billing Frequency.
  - Actions: Update Contract Template, Delete Contract Template, Back to Contract Templates.
  - **Contract Template Lines:** Service (+ "Bill once" tag), Description, Qty, Unit Price, Total, UOM, Status, and Actions (Edit / Delete).
  - **Documents:** "PDF, DOCX, XLSX, JPG, or PNG — max 25 MB each". Upload is disabled until files are chosen. Each file has Preview / Download / Delete.
- **Edit (`?edit=true`):**
  - Same form as Add, with Account locked. Update Template / Cancel.
  - Lines and documents are disabled here.
  - Name is required.
  - Update sends a multipart PUT `/contracts/{id}` whose `request` field holds the JSON, then shows "Contract template updated successfully."
- **Add (`/contract-templates/add`):**
  - Fields:
    - Account\* ("Select account" + the containers; hint "Same accounts as Customers — containers that have income accounts.");
    - Name\* (max 200);
    - Code (max 50);
    - Billing Frequency\* (default Monthly).
  - **Add Template** is disabled until Account and Name are filled.
  - Submit sends a multipart POST `/contracts` with `request` = `{accountId, name, code, status: 5, billingFrequency, isOrgDefined: true}`.
  - Cancel and Back to Contract Templates both return to the list.
- **Lines (detail page, JSON writes):**
  - **Add Line** modal "Add Contract Template Line": Account Service\* (options `CODE — displayName ?? name`; One-Time services and services already on a line are left out), Billing Type (read-only), Description (max 1000, placeholder "Fall back to use service description"), Unit of Measure (max 50), Unit Price\*, Quantity\*. No Bill once / Active checkboxes. Add Line button disabled until a service and price are set. When no service is eligible, the page's Add Line button is disabled.
  - A service with min/max quantity shows "Minimum quantity: X. Maximum quantity: Y." and blocks quantities outside it.
  - Add sends `POST /contracts/{id}/lines` `{accountServiceId, description, quantity, unitPrice, unitOfMeasure, isBillOnce}` → "Contract template line added successfully."
  - **Edit** modal "Edit Contract Template Line": same fields prefilled, service locked, plus Bill once and Active checkboxes; Save Line sends `PUT /contracts/{id}/lines/{lineId}` `{description, quantity, unitPrice, unitOfMeasure, isActive, isBillOnce}` → "Contract template line updated successfully."
  - Errors: "Unit price is required", "Unit price cannot be negative.", "Quantity is required", "Quantity cannot be less than 0."
  - **Delete** → "Confirm Delete" / "Are you sure you want to delete this contract template line?" → `DELETE /contracts/{id}/lines/{lineId}` → "Contract template line deleted successfully."
- **Detail-page actions:** "Update Contract Template" switches the same page to edit mode (Delete Contract Template, Add Line, line menus and Upload disabled); Cancel goes back to view mode. "Delete Contract Template" confirms like the list Delete, then returns to the list.
- **Documents:**
  - File input accepts `.pdf,.jpg,.jpeg,.png,.docx,.xlsx` (+ MIME types). Chosen files are listed under "Ready to upload" with a "New" badge, size, Preview and Remove; the button becomes "Upload (N)".
  - Upload sends multipart `POST /contracts/{id}/documents` with one `Files` part per file.
  - Blocked type → toast `"x.exe" is a blocked type (EXE, DLL, ZIP/RAR, scripts are not allowed).`; over 25 MB → `"x.pdf" must be 25 MB or smaller.`; neither is queued.
  - Preview opens a `blob:` URL in a new tab; Download saves under the file name.
  - Delete → "Delete Document" / `Delete "<file>" from this template?` → `DELETE /contracts/{id}/documents/{docId}` → "Document deleted successfully."
  - Empty state: "No documents on this template yet."

## Test Cases

### List
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated (flaky) | PSCT001 | Layout | Title + breadcrumb "Contract Templates"; search; filter on "All accounts"; Clear disabled; Add Template enabled; "Showing 1 to N of T contract templates"; columns Name, Code, Account, Billing, Actions |
| ✅ Automated | PSCT002 | Sidebar route | URL path `/contract-templates` |
| ✅ Automated | PSCT003 | Rows match API | Each row = name, code or "-", accountName, billing label |
| ✅ Automated | PSCT004 | Account filter options | "All accounts" + every container with a direct income account, as its path |
| ✅ Automated | PSCT005 | Search | Name prefix and code prefix each send `search=` and show exactly the returned templates; Clear enabled |
| ✅ Automated | PSCT006 | No match | "No Matching Contract Templates" |
| ✅ Automated | PSCT007 | Account filter | Sends `accountId=`, shows exactly that account's templates; Clear enabled |
| ✅ Automated | PSCT008 | Clear | Next request has no `search` / `accountId`; search empty; filter back to All accounts; full summary |
| ✅ Automated | PSCT009 | Row menu | Update Template, View Document, Delete |
| ✅ Automated | PSCT010 | Hard load | Page title "Contract Templates" after a hard load *(was a known bug — title empty — fixed by 2026-12-15)* |

### Detail
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCT011 | Row click | `/contract-templates/{id}` "Contract Template Details": Name, Code (or "—"), Account path, Billing Frequency; Update / Delete / Back buttons |
| ✅ Automated (flaky) | PSCT012 | Lines | Columns Service…Actions; each row = service (+ "Bill once"), description, qty, $unit, $total, UOM or "—", Active/Inactive from the API |
| ✅ Automated | PSCT013 | Line menu | Edit, Delete |
| ✅ Automated | PSCT014 | Documents | Hint text; Upload disabled; each file name + size in KB; Preview + Download per file |
| ✅ Automated | PSCT015 | Back | "Back to Contract Templates" returns to the list |

### Update
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCT016 | Edit form | `?edit=true`; Name, Code, Billing from the template; Account disabled; Update Template + Cancel |
| ✅ Automated | PSCT017 | Name required | Empty Name → "Name is required", Update Template disabled, nothing sent |
| ✅ Automated | PSCT018 | Update (mocked) | One multipart PUT `/contracts/{id}`, `request` has the new name and `billingFrequency: 3`; toast "Contract template updated successfully." |

### Delete
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCT019 | Confirm + Cancel | Modal "Confirm Delete" / "Are you sure you want to delete "<name>"?"; Cancel closes, rows unchanged, nothing sent |
| ✅ Automated | PSCT020 | Delete (mocked) | One DELETE `/contracts/{id}`; toast "Contract template deleted successfully." |

### Add
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCT021 | Add page | Title "Add Contract Template"; Account options = placeholder + containers; hint; billing options with Monthly default; Add Template disabled; Cancel + Back |
| ✅ Automated | PSCT022 | Required fields | Account only → disabled; + Name → enabled |
| ✅ Automated | PSCT023 | Max lengths | Name 200, Code 50 |
| ✅ Automated | PSCT024 | Add (mocked) | One multipart POST `/contracts`, `request` = accountId, name, code "AUTO-1", `billingFrequency: 1`, `isOrgDefined: true` |
| ✅ Automated | PSCT025 | Cancel / Back | Both return to the list; nothing sent |
| 🐞 Bug | PSCT026 🐞 | Whitespace name | **Expected:** Add Template stays disabled. **Actual:** enabled for a Name of only spaces |

### View Document
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCT027 | Documents modal | Title "Documents", template name, each file listed, Upload disabled, Close closes it |

### Lines
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCT028 | Edit line modal | "Edit Contract Template Line"; service shows the line's service and is disabled; Billing Type read-only and filled; description, UOM, price, qty, Bill once, Active from the API; max lengths 1000 / 50; Save Line enabled |
| ✅ Automated | PSCT029 | Line validation | Empty price → "Unit price is required"; empty qty → "Quantity is required"; -1 qty → "Quantity cannot be less than 0."; Save Line disabled for each, enabled again when restored. Unit Price blocks negatives: typing "-5" leaves "5", ArrowDown from 0 stays 0, no "cannot be negative" error *(changed 2026-12-15; before, -5 was accepted and showed "Unit price cannot be negative.")*; nothing sent |
| ✅ Automated | PSCT030 | Save Line (mocked) | One PUT `/contracts/{id}/lines/{lineId}` with exactly the edited values + the line's isActive / isBillOnce; toast; modal closes |
| ✅ Automated | PSCT031 | Edit Cancel | Modal closes; nothing sent |
| ✅ Automated | PSCT032 | Line Delete + Cancel | "Confirm Delete" / "Are you sure you want to delete this contract template line?"; Cancel keeps all lines; nothing sent |
| ✅ Automated | PSCT033 | Line Delete (mocked) | One DELETE `/contracts/{id}/lines/{lineId}`; toast "Contract template line deleted successfully." |
| ✅ Automated | PSCT034 | Add Line modal (services mocked) | Options = placeholder + the 2 eligible services (One-Time and already-used excluded); description placeholder; no Bill once / Active; Add Line disabled → service picked (Billing Type "Recurring") still disabled → price set → enabled |
| ✅ Automated | PSCT035 | Min/max quantity | "Minimum quantity: 1. Maximum quantity: 5."; qty 6 and 0 disabled, 5 and 1 enabled |
| ✅ Automated | PSCT036 | Add Line (mocked) | One POST `/contracts/{id}/lines` = `{accountServiceId, description, quantity: 3, unitPrice: 10.25, unitOfMeasure: "Space", isBillOnce: false}`; toast "Contract template line added successfully." |
| ✅ Automated | PSCT037 | No eligible service | Services are only One-Time + already used → Add Line disabled |

### Detail-page actions
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCT038 | Update Contract Template button | Edit mode in place: Name prefilled, Account disabled, Update Template enabled; Delete Contract Template, Add Line, Upload and line menus disabled; Cancel → view mode |
| ✅ Automated (flaky) | PSCT039 | Delete Contract Template (mocked) | Confirm modal names the template; one DELETE `/contracts/{id}`; toast; back on the list |

### Documents
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSCT040 | Document Delete + Cancel | "Delete Document" / `Delete "<file>" from this template?`; Cancel keeps it; nothing sent |
| ✅ Automated | PSCT041 | Document Delete (mocked) | One DELETE `/contracts/{id}/documents/{docId}`; toast "Document deleted successfully." |
| ✅ Automated | PSCT042 | Preview | Opens a new tab on a `blob:` URL |
| ✅ Automated | PSCT043 | Download | Download named after the document |
| ✅ Automated | PSCT044 | Choose files | `accept` lists PDF/JPG/PNG/DOCX/XLSX; 2 files → "Ready to upload", "New" badges, "Upload (2)" enabled; Remove one → "Upload (1)" |
| ✅ Automated | PSCT045 | Upload (mocked) | One multipart POST `/contracts/{id}/documents` with a `Files` part for the file; queue clears; no "Failed to upload" toast |
| ✅ Automated | PSCT046 | Rejected files | .exe → blocked-type toast; 25 MB + 1 byte → "must be 25 MB or smaller." toast; nothing queued; Upload disabled |
| ✅ Automated | PSCT047 | No documents | "No documents on this template yet."; Upload disabled |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| ~~PSCT010~~ | ~~Hard load of `/contract-templates` leaves the page title empty (same as PSOR034 / PSAC011)~~ — **fixed 2026-12-15** | 2026-10-29 |
| PSCT026 | Add Contract Template accepts a whitespace-only Name (Add Template enabled) | 2026-10-29 |

## Observations (not filed as bugs)
- **Status overwritten on save.** Update sends `"status": 5`, even for a template the API lists with status 0. Saving may silently change the status.
- **Delete offered where it's blocked elsewhere.** List-row Delete is offered for a template (status 5, with lines) whose detail-page "Delete Contract Template" is disabled in edit mode.
- **Income-account templates.** Templates can belong to income accounts ("Income", "Direct Org Income Account"), but Add and the Account filter only offer containers.
- **Duplicate names.** "Nauman sharing project" appears twice, under Commercial and under Nauman Umer Property. The page object matches rows on name + account.

- **Quantity 0 is accepted.** A line can be saved with Quantity 0 (a $0 line) when the service has no minimum; only negatives are rejected.
- **Add Line disabled with no hint.** On "bahria contract 1" Add Line is disabled because its only unused service is One-Time. The button has no tooltip or message explaining why.
- **Detail "Update Contract Template" keeps the URL.** It switches to edit mode without adding `?edit=true`, unlike the list's Update Template.

## Not Automated
- **Real writes of any kind.**
- **Preview of a not-yet-uploaded file** (the pending row's Preview button).
- **Pagination.** The org has exactly 10 templates, which is one page.
