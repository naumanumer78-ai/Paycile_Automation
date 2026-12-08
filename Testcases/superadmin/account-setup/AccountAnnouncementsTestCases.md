# Super Admin — Account Setup › Announcements Test Cases

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 13 · 🐞 Bug: 1
> - PSAC052: fixed 2026-11-18 — Save Changes silently does nothing while the End Date is in the past, so the test now moves the dates to today … today + 30 days before saving
<!-- run-status:end -->

## Test Suite Information
- **Module:** Announcements (card on the [Account Setup hub](AccountSetupTestCases.md); page title "Account Announcements"). Not the same page as the older standalone `tests/superadmin/announcements.spec.ts`.
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/account-setup/accountannouncements.spec.ts`
- **Page Object:** `Pages/superadmin/account-setup/AccountAnnouncementsPage.ts` (extends `AccountSetupPage`)
- **Locators:** `locators/superadmin/account-setup/AccountAnnouncementsLocators.ts` (account dropdown selectors are in `AccountSetupLocators.ts`)
- **Page URL:** `/account-setup/announcements`
- **Total Test Cases:** 14 (PSAC014, PSAC043–PSAC055)
- **Created:** 2026-10-29

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 13 | PSAC014, PSAC043–PSAC054 |
| 🐞 Automated as known bug (`test.fail`) | 1 | PSAC055 |

## Test Data and Write Policy
- Org and data rules: see the [hub file](AccountSetupTestCases.md#test-data-and-write-policy-applies-to-all-account-setup-files).
- Expected values come from `/accounts/tree` and `/system/announcements/{id}`. Tests use the root account, which owns the org-wide announcement that child accounts inherit.
- Create / Save Changes / Delete are mocked with `interceptAnnouncementWrites()`.

## Feature Overview
- **Account and table:**
  - Choosing an account enables **Add Announcement** and shows a table with Message, Type, Active, Start Date, End Date, Created and Actions columns. Edit and Delete are icon buttons.
  - Child accounts list the root's org-wide announcement too, with Edit and Delete and no inherited marker.
- **Add modal:**
  - Message\* (max 1000).
  - Type\* (Informational / Important / Critical, sent as info / warning / danger).
  - Active (on by default).
  - Optional Start and End dates. End can't be earlier than today.
- **Create:**
  - With no message: toast "Please fill in all required fields."
  - With End before Start: toast "End date cannot be before the start date."
  - Valid: POST `/system/announcements` and toast "Announcement created."
- **Edit:** opens "Edit Announcement", prefilled. **Save Changes** sends PUT `/system/announcements/{id}` and shows "Announcement updated."
- **Delete:** a confirm modal with Cancel / Delete. Delete sends DELETE `/system/announcements/{id}` and shows "Announcement deleted."

## Test Cases

| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAC014 | Opening state | "Add Announcement" disabled, account dropdown enabled, empty-state text |
| ✅ Automated | PSAC043 | Choose account | Dropdown = placeholder + containers; Add Announcement enabled; helper text; 7 columns |
| ✅ Automated | PSAC044 | Rows match API | Message, type label, Active/Inactive, start/end (MM/DD/YYYY or "-"), created; Edit + Delete per row |
| ✅ Automated | PSAC045 | Inherited announcement | A child account lists the root's announcements (same ids, root's accountId) |
| ✅ Automated | PSAC046 | Add modal | Empty message (max 1000), Type options with Informational default, Active on, dates empty, End `min` = today, Cancel + Create |
| ✅ Automated | PSAC047 | Missing message | Toast "Please fill in all required fields.", modal stays, nothing sent |
| ✅ Automated | PSAC048 | End before start (both dates in the future; a past end date gets "End date cannot be in the past." instead) | Toast "End date cannot be before the start date.", modal stays, nothing sent |
| ✅ Automated | PSAC049 | Create (mocked) | One POST `/system/announcements` = `{accountId, message, type: "danger", isActive: true, startDate, endDate}`; toast "Announcement created."; modal closes |
| ✅ Automated | PSAC050 | Cancel / X | Both close the modal, nothing sent |
| ✅ Automated | PSAC051 | Edit prefilled | "Edit Announcement" with the API's message, type, active, dates; Save Changes |
| ✅ Automated | PSAC052 | Save Changes (mocked) | Edit the root's first announcement: message, type Important, Active off, Start Date today, End Date today + 30 days → one PUT `/system/announcements/{id}` with message, type "warning", isActive false; toast "Announcement updated."; modal closes. *(Observation 2026-11-18: with a past End Date, Save Changes does nothing — no request, no message.)* |
| ✅ Automated | PSAC053 | Delete + Cancel | Confirm text "Are you sure you want to delete this announcement? This action cannot be undone."; Cancel keeps row; nothing sent |
| ✅ Automated | PSAC054 | Delete (mocked) | One DELETE `/system/announcements/{id}`; toast "Announcement deleted." |
| 🐞 Bug | PSAC055 🐞 | Whitespace message | **Expected:** rejected. **Actual:** POST sent with `"message":"    "` |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSAC055 | Accepts a whitespace-only message and POSTs it | 2026-10-29 |

## Observations (not filed as bugs)
- **Inherited announcements are editable from child accounts.** A child account shows the root's announcement with Edit and Delete, and nothing marks it as inherited. Editing it from a child changes the org-wide announcement.
- **Title mismatch:** the page title reads "Account Announcements", but its card reads "Announcements".

## Not Automated
- Real writes of any kind.
