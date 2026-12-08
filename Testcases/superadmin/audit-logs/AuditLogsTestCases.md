# Super Admin — Audit Logs Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 32 · 🐞 Bug: 4
<!-- run-status:end -->

## Test Suite Information
- **Module:** System › Audit Logs (`/audit-logs`)
- **Test File:** `tests/superadmin/audit-logs/auditlogs.spec.ts`
- **Page Object:** `Pages/superadmin/audit-logs/AuditLogsPage.ts`
- **Locators:** `locators/superadmin/audit-logs/AuditLogsLocators.ts`
- **Total Test Cases:** 36 (PSAUL001–PSAUL036): 32 passing and 4 known bugs (`test.fail`: PSAUL021, PSAUL033, PSAUL034, PSAUL035)
- **Written:** 2026-11-12
- **ID prefix:** `PSAUL`, because `PSAL` is already used by the superadmin login tests.

## Test Data and Write Policy
- **The page is read-only.** It has no writes, so nothing needs intercepting.
- **Org:** Nauman Umer Property. On dev it has about 1,262 logs in the default month (~6,100 with no date bounds). Automation QA Org has ~500. PSAUL031 switches to it and back.
- **Live tests** read real data and skip when the data they need is missing.
- **Mocked tests** cover the edge cases: formatting, empty state, load error, the Update diff and a failed detail load (PSAUL025–030).
- **Privacy:** logs contain real e-mails, IP addresses and user agents. Tests assert on them but never print them.

## API
- **List:** `GET /api/v1/audit-logs`, scoped by the `x-organization-id` header. Parameters:
  - `StartDateUtc` / `EndDateUtc`: local midnight → UTC, and the end of the local end day.
  - `IncludeRequestLogs`
  - `Page` / `PageSize`
  - Optional: `UserId`, `EntityType`, `EntityId`, `Action`, `Module`, `IsSuccess`, `Search` (trimmed).
  - **Severity is never sent** (see PSAUL033).
- **Detail:** `GET /api/v1/audit-logs/{id}` returns the full entry (`oldValues`, `newValues`, `changedProperties`, `valueDiff`).
- **Default request:** the same day last month through today, `IncludeRequestLogs=true`, `Page=1`, `PageSize=20`.

## Feature Overview
- **Header:**
  - Breadcrumb title "Audit Logs", breadcrumb Home › Audit Logs, and the card title "Audit History".
  - "Filters" button with an "On" badge. The badge is shown whenever a filter is active; the default date range counts as one.
  - "Per page" select: 10 / 20 / 50 / 100, default 20.
- **Pagers:** a summary "Showing x to y of N results" and two ngb-pagination pagers (top and bottom, kept in sync, max 5 page numbers).
- **Columns:** Action, Module, Entity Type, Entity ID, User, Summary, Status, HTTP Method, Request Path, Severity, IP Address, User Agent, Created At, Details. Display rules:
  - Blank values show "-".
  - User:
    - "name (email)" when both are present.
    - The e-mail alone when the name equals the e-mail.
    - "User #id" when there is neither.
    - "-" when there is no user at all.
  - Status: green "Success" / red "Failed".
  - Severity: Information → "Info", Warning, Critical.
  - Created At: local `MM/DD/YYYY hh:mm:ss AM`. Rows are newest first.
- **Rows:** each row is clickable and also has a "View" button (title "View details"). Both open the details modal.
- **Filters modal** ("Audit Log Filters"):
  - Start / End Date: Start max = End, End min = Start, no max on End.
  - Organization User: org users, sent as `UserId`.
  - Entity Type: built from the rows loaded so far (see PSAUL034).
  - Entity ID: maxlength 100.
  - Action: 15 options.
  - Module: 8 options.
  - Success / Failure → `IsSuccess`.
  - Severity: Info / Warning / Critical.
  - Search Text: hint "Search across summary, entity type, and request path.".
  - Include Request Logs: on by default.
  - Buttons:
    - **Clear All:** resets to the defaults, reloads at once and closes the modal.
    - **Cancel / X:** close the modal without reloading.
    - **Apply Filters:** reloads and goes back to page 1.
- **Empty state:** "No audit logs found for this period." with no summary and no pager.
- **Load error:** toast "An error occurred while fetching audit logs.".
- **Details modal:**
  - Title "{Action} - {Entity Type}" and "Summary: …".
  - Create / Update entries: a Property / Old Value / New Value table. Property names are split ("TermsVersionId" → "Terms Version Id"); null shows "-"; booleans show Yes / No; dates show in local time. Rows whose old and new values differ are highlighted (`row-changed`).
  - Request entries: "Response Message: …" with no table.
  - If the detail call fails, the modal falls back to the list entry.

## Known Bugs
| ID | Bug |
|----|-----|
| PSAUL021 | Cancel keeps the unapplied edits. After reopening, Filters shows them although the list isn't filtered by them. (The X is not checked for this.) |
| PSAUL033 | Severity is filtered only on the client, over the rows already loaded. "Showing 1 to 6 of 6" was shown while the first 100 logs held 28 warnings. |
| PSAUL034 | Entity Type options come from the rows loaded so far (7 on a fresh load). Types such as TermsVersion or ApiRequest can't be picked until a page containing them has been viewed. |
| PSAUL035 | API: request logs for `/api/v1/hangfire-access` get the Entity Type "Hangfire-acce" ("ss" dropped). |

Not asserted, because it's intermittent: after a URL hard load the breadcrumb title can stay "" (PSAUL032 checks only the list). This is the same family as PSAC011 and PSSR008.

## Test Cases

| Status (2026-11-12) | ID | Title | Data |
| --- | --- | --- | --- |
| ✅ Automated | PSAUL001 | Title, breadcrumb, "Audit History", Filters (On), Per page options / default, 14 columns | Live |
| ✅ Automated | PSAUL002 | Default request: last month's local-midnight bounds, IncludeRequestLogs=true, Page 1 / 20, org header | Live |
| ✅ Automated | PSAUL003 | Rows match the API with the display rules above, newest first | Live |
| ✅ Automated | PSAUL004 | "Showing 1 to n of N results"; top and bottom pagers match; Previous disabled | Live |
| ✅ Automated | PSAUL005 | Per page 10 / 50 / 100 / 20 → PageSize, Page=1, row count, summary | Live |
| ✅ Automated | PSAUL006 | Page 2, Next (bottom), Last, First → Page param, summary, pager sync, Next disabled on the last page | Live |
| ✅ Automated | PSAUL007 | Filters modal: labels, defaults, date bounds, option lists, Entity ID maxlength, search hint, buttons | Live |
| ✅ Automated | PSAUL008 | Start max follows End; End min follows Start | Live |
| ✅ Automated | PSAUL009 | Include Request Logs off → IncludeRequestLogs=false, no Request rows | Live |
| ✅ Automated | PSAUL010 | Action=Update → only Update rows | Live |
| ✅ Automated | PSAUL011 | Module=Users → only the Users module | Live |
| ✅ Automated | PSAUL012 | Entity Type → EntityType param, only that type | Live |
| ✅ Automated | PSAUL013 | Entity ID → EntityId param, only that ID | Live |
| ✅ Automated | PSAUL014 | Failure / Success → IsSuccess=false / true, only Failed / Success | Live |
| ✅ Automated | PSAUL015 | Organization User → UserId, only that user's entries | Live |
| ✅ Automated | PSAUL016 | Search "   terms   " → Search=terms; each result mentions it | Live |
| ✅ Automated | PSAUL017 | No-match search → empty text, no rows, no pager | Live |
| ✅ Automated | PSAUL018 | Custom range → local-midnight UTC bounds; rows inside the range | Live |
| ✅ Automated | PSAUL019 | Both dates cleared → no date params, a total at least as large, badge loses "On" | Live |
| ✅ Automated | PSAUL020 | Clear All → default request again, modal closes, defaults on reopen | Live |
| 🐞 Bug | PSAUL021 | **Bug:** Cancel → no reload, but the edits are kept | Live |
| ✅ Automated | PSAUL022 | Apply from page 2 → back to Page=1 | Live |
| ✅ Automated | PSAUL023 | Create details: title, summary, columns, one row per new value, old "-", changed properties highlighted, Close | Live |
| ✅ Automated | PSAUL024 | Request details via row click: title, summary, response message, no table, X | Live |
| ✅ Automated | PSAUL025 | Update diff: old/new values, "-" for null, Yes/No, local date, highlight only for differing values | Mocked |
| ✅ Automated | PSAUL026 | Detail call 404 → modal shows the list entry | Mocked |
| ✅ Automated | PSAUL027 | Formatting edge cases (blanks, user variants, Critical / Warning, badge colours) | Mocked |
| ✅ Automated | PSAUL028 | Empty list → empty text, no summary or pager | Mocked |
| ✅ Automated | PSAUL029 | 500 → error toast, no rows | Mocked |
| ✅ Automated | PSAUL030 | 23 entries → 20 + 3 rows, pager 1–2, summaries | Mocked |
| ✅ Automated | PSAUL031 | Org switch changes x-organization-id; entries belong to that org | Live (switches back) |
| ✅ Automated | PSAUL032 | URL hard load → default list (title not asserted) | Live |
| 🐞 Bug | PSAUL033 | **Bug:** Severity total covers every matching log | Live |
| 🐞 Bug | PSAUL034 | **Bug:** Entity Type offers every type in the period | Live (hard load) |
| 🐞 Bug | PSAUL035 | **Bug:** hangfire-access entity type | Live (no date bounds) |
| ✅ Automated | PSAUL036 | X closes Filters without reloading | Live |
