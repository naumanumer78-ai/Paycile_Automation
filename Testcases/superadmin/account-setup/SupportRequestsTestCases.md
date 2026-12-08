# Super Admin — Account Setup › Support Requests Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 14
> - **2026-12-01:** Account and Status filters are now ngbDropdown buttons, not `<select>` (PSAC015, PSAC016, PSAC056, PSAC057 use `getFilterOptions` / `getFilterSelected` / `chooseFilter`).
> - **2026-12-01:** The customer cell can hold an unread-chat count badge ("Nauman 1 email"); rows are read without it (PSAC056). An unviewed ticket's menu says "Manage New" (PSAC060 accepts it).
<!-- run-status:end -->

## Test Suite Information
- **Module:** Support Requests (card on the [Account Setup hub](AccountSetupTestCases.md))
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/account-setup/supportrequests.spec.ts`
- **Page Object:** `Pages/superadmin/account-setup/SupportRequestsPage.ts` (extends `AccountSetupPage`)
- **Locators:** `locators/superadmin/account-setup/SupportRequestsLocators.ts`
- **Page URL:** `/account-setup/support-requests`
- **Total Test Cases:** 14 (PSAC015–PSAC016, PSAC056–PSAC067)
- **Created:** 2026-10-29

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 14 | PSAC015–PSAC016, PSAC056–PSAC067 |

## Test Data and Write Policy
- Org and data rules: see the [hub file](AccountSetupTestCases.md#test-data-and-write-policy-applies-to-all-account-setup-files).
- Expected values come from `/support/organization/support-requests`, plus customers, history and chats.
- Every test that opens a request mocks writes with `interceptSupportWrites()`.
- **Writes with no confirmation.** They must never run unmocked:
  - **Opening** a request's Manage or Chat POSTs `…/viewed` and `…/chats/read`.
  - **Assign to System Admin** posts at once.

## Feature Overview
- **Filters and search:**
  - The Account and Status filters, plus Refresh.
  - Status starts on the newest request's status. "All" sends no `status` parameter.
  - Customer search waits for 2 characters, then calls `/customers?displayName=` or `?email=` and shows "Name / email · CUS-code" suggestions with a Clear button.
- **Table:** Customer (name + email), Account, Description, Status, Created, Last Activity, and Actions (More actions).
- **Row menu:**
  - **Manage:** a "Support Request" modal with a read-only description, a Status select, and Chat / Cancel / Save. Save sends PUT `{status}` and shows "Support request updated."
  - **Chat:** a "Support Chat" thread. Send is disabled until text is typed. Resolved, closed and declined requests have no message box.
  - **History:** "Support Request History", with Event / By / When columns, paged 5 at a time.
  - **Assign to System Admin:** POSTs at once and shows "Support request assigned to System Administration."

## Test Cases

| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAC015 | Opening state | Helper text, Account (first "All accounts") and Status (All/Open/In Progress/Resolved/Closed/Declined) filters, Refresh, search, 7 table columns |
| ✅ Automated | PSAC016 | Default status | Status filter = status of the newest request (from the `pageSize=1` call) |
| ✅ Automated | PSAC056 | All + rows match API | "All" sends no `status`; each row's customer (name email), account, description, status label, created, last activity match the API |
| ✅ Automated | PSAC057 | Status filters | Each status sends `status=<Value>` and shows only that status, or "No support requests found." |
| ✅ Automated | PSAC058 | Refresh | Reloads the newest (`pageSize=1`) and the list (`pageSize=10`) |
| ✅ Automated | PSAC059 | Customer search | 1 char: no lookup; name → `displayName=` and suggestion "email · CUS-code"; email → `email=`; Clear shown |
| ✅ Automated | PSAC060 | Row menu | Manage, Chat, History, Assign to System Admin |
| ✅ Automated | PSAC061 | Manage modal | "Support Request": disabled description = row's, status options + current selected, Chat/Cancel/Save; POST `…/viewed` sent (mocked) |
| ✅ Automated | PSAC062 | Manage Save (mocked) | PUT `/support-requests/{id}` = `{status}`; toast "Support request updated." |
| ✅ Automated | PSAC063 | Manage Cancel | Modal closes, no PUT |
| ✅ Automated | PSAC064 | Chat send (mocked) | Active request (excluding the cross-portal XPSR ticket, which that suite closes mid-run): Send disabled → enabled after typing; POST `…/chats` with the message; `…/chats/read` sent |
| ✅ Automated | PSAC065 | Chat read-only | Resolved/closed/declined request: no message box |
| ✅ Automated | PSAC066 | History | "Support Request History", columns Event/By/When, "Showing 1–5 of N" with N from the API |
| ✅ Automated | PSAC067 | Assign (mocked) | Immediate POST `…/assign-to-system-admin`, no modal; toast "Support request assigned to System Administration." |

## Not Automated
- Real writes of any kind.
- History pagination beyond page 1.
