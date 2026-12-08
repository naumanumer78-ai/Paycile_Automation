# Super Admin — Support Requests (System Admin Queue) Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 32
> - **2026-12-01:** API moved to /portal/api/v1 — the list waits matched the old path and timed out (most PSSR failures). Account/Status filters are ngbDropdown buttons now (shared helpers with Account Setup).
> - **2026-12-01:** PSSR008: the hard-load URL had a double slash (`superadminPortalUrl` ended with "/"); config.ts now strips trailing slashes.
> - PSSR028: ✅ Automated (flaky) — flaky: failed in the full run (Error: expect(locator).toBeVisible() failed), passed on re-run
<!-- run-status:end -->

## Test Suite Information
- **Module:** Sys Administration › Support Requests (`/system-support-requests`)
- **Test File:** `tests/superadmin/support-requests/systemsupportrequests.spec.ts`
- **Page Object:** `Pages/superadmin/support-requests/SystemSupportRequestsPage.ts`. It extends the Account Setup `SupportRequestsPage` and reuses its row, menu and modal helpers.
- **Locators:** `locators/superadmin/support-requests/SystemSupportRequestsLocators.ts`, plus the shared `account-setup/SupportRequestsLocators.ts`
- **Total Test Cases:** 32 (PSSR001–PSSR032), all passing
- **Written:** 2026-11-12
- **Related:** the organization-level queue is Account Setup › Support Requests (PSAC015–016 and PSAC056–067). Its "Assign to System Admin" action moves a ticket into this queue.

## Test Data and Write Policy
- **Org:** Nauman Umer Property. On dev it has 6 escalated requests: Declined, Closed and In Progress. Automation QA Org has 1 In Progress request. PSSR007 uses that org only to compare the org header, then switches back.
- **Scope:** every call is sent to `/api/v1/support/organization/support-requests` with `?assignedToSystemAdmin=true`. The org is chosen by the `x-organization-id` header (the org picked in the top bar).
- **Every write is mocked** (`interceptQueueWrites`, which covers every non-GET request under `/support-requests/**`). Some of these writes happen just by opening a modal:
  - Opening Manage POSTs `/{id}/viewed?assignedToSystemAdmin=true`.
  - Opening Chat POSTs `/{id}/viewed` and `/{id}/chats/read`.
  - Save sends PUT `/{id}?assignedToSystemAdmin=true` with `{status}`.
  - Send POSTs `/{id}/chats?assignedToSystemAdmin=true` with `{message}` (the message is trimmed).
  - Return to Organization Admin POSTs `/{id}/return-to-account-setup`. It has **no confirmation**.
- **Live tests (read-only):** PSSR001–008, 016–021 and 030. The others use mocked queue items (IDs 9001+) via `mockQueue`, mocked chats and a mocked notification summary.

## Feature Overview
- **Header:** title "Support Requests" and the breadcrumb Home › Support Requests. The card has its own h4.page-title, so the breadcrumb title is scoped to `app-breadcrumb`. The helper text is "Review and reply to support requests assigned to System Administration.".
- **Filters:**
  - **Account:** "All accounts" plus the accounts present in the queue. It filters on the client and sends no request.
  - **Status:** All / Open / In Progress / Resolved / Closed / Declined. It filters on the server (`status=InProgress` etc.) and goes back to page 1.
  - **Refresh:** an icon button titled "Refresh". Scope it to the card, because another element on the page has the same title.
- **On load:** the page fetches the newest request (`pageSize=1`), sets Status to that request's status, then loads the table (`pageSize=10`).
- **Customer search:**
  - Customer lookups start at 2 characters.
  - Suggestions show the name and "email · code". Picking one adds `customerId` to every list call.
  - A "Clear" button (title) removes the customer filter.
  - A search with no match shows no panel and no message.
- **Table:**
  - Columns: Customer (name and email), Account (chip), Description, Status (badge), Created, Last Activity, Actions.
  - Rows are sorted by Last Activity, newest first, on the client.
  - A row with unread chat shows a red dot (title "N new message(s)") and a count badge.
- **Paging:** 10 rows per page, using a server-side ngb-pagination pager.
- **Empty state:** "No support requests found.".
- **Load error:** toast "Failed to load support requests. {API error}". The empty-state text also shows.
- **Sidebar dot:** `.menu-notify-dot` appears on the Support Requests link when notification-summary has `hasNewTickets` or `hasUnreadChat`.
- **Row menu:** Manage / Chat / History / Return to Organization Admin.
- **Manage:** read-only description, Status\*, then Chat / Cancel / Save.
  - Save → toast "Support request updated.", the modal closes and the list reloads on the new status.
  - On error: "Failed to update support request. {error}" and the modal stays open.
  - Chat opens on top of Manage.
- **Chat:**
  - Shows the request summary (description, account, status badge) and the thread: customer bubbles on the left, staff bubbles on the right, and system notices.
  - The input has maxlength 300. Send is disabled when the box is empty or only spaces. Enter also sends.
  - On error: "Failed to send message. {error}" and the text is kept.
  - Resolved, Closed or Declined requests: the notice "Chat is only available when the request is Open or In Progress.", with only a Close button.
- **History:** request summary, then Event / By / When. Shows 5 per page on the client, with "Showing x–y of N".
- **Return to Organization Admin:** toast "Support request returned to Organization Admin." and the queue reloads. On error: "Failed to return support request. {error}".

## Known Issues (not asserted)
- **Intermittent blank title on a URL hard load:** the breadcrumb h4 sometimes stays "" when the page is opened by URL. It happened in 4 of 7 tries on 2026-11-12, while a browser reload never showed it. The queue itself loads, which is what PSSR008 checks. This is the same family as PSAC011.

## Test Cases

| Status (2026-11-12) | ID | Title | Data |
| --- | --- | --- | --- |
| ✅ Automated | PSSR001 | Title, breadcrumb, description, Account / Status filters, Refresh, search placeholder + hint, table headers | Live |
| ✅ Automated | PSSR002 | Every queue call sends assignedToSystemAdmin=true with one org header; every item is escalated and belongs to that org | Live |
| ✅ Automated | PSSR003 | Status starts on the newest request's status and the table holds only that status | Live |
| ✅ Automated | PSSR004 | Status "All" sends no status param; rows match the API (customer, account, description, status, dates), newest activity first | Live |
| ✅ Automated | PSSR005 | Each status option sends status=X&page=1 and shows only that status (or the empty text) | Live |
| ✅ Automated | PSSR006 | Refresh re-requests the newest request and the list | Live |
| ✅ Automated | PSSR007 | Switching the header org changes the x-organization-id the queue is loaded for | Live (switches back) |
| ✅ Automated | PSSR008 | A URL hard load requests the System Admin queue and shows it | Live |
| ✅ Automated | PSSR009 | Rows are sorted by Last Activity, not API order or Created | Mocked |
| ✅ Automated | PSSR010 | Unread-chat dot (title "2 new message(s)") and count badge; none on a read row | Mocked |
| ✅ Automated | PSSR011 | Account options come from the queue; filtering is client-side with no new request | Mocked |
| ✅ Automated | PSSR012 | 23 items → 10 / 10 / 3 rows, pager 1–3, page param sent; a status change goes back to page 1 | Mocked |
| ✅ Automated | PSSR013 | Empty queue → "No support requests found.", no rows, no pager | Mocked |
| ✅ Automated | PSSR014 | 500 → toast "Failed to load support requests." + API error, no rows | Mocked |
| ✅ Automated | PSSR015 | Sidebar dot for hasNewTickets, for hasUnreadChat, and none when both are false | Mocked summary |
| ✅ Automated | PSSR016 | Search: 1 char → no lookup; full name → suggestion with name, email · code; Clear visible | Live |
| ✅ Automated | PSSR017 | Picking a suggestion → customerId on list calls, only that customer's rows, panel closes | Live |
| ✅ Automated | PSSR018 | Clear empties the box and reloads without customerId | Live |
| ✅ Automated | PSSR019 | No-match search → no suggestions | Live |
| ✅ Automated | PSSR020 | Row menu = Manage, Chat, History, Return to Organization Admin | Live |
| ✅ Automated | PSSR021 | Manage: disabled description, status options, current status, buttons; POST viewed?assignedToSystemAdmin=true | Live + mocked write |
| ✅ Automated | PSSR022 | Save → PUT /{id}?assignedToSystemAdmin=true {status}, toast, closes, reloads on the new status | Mocked |
| ✅ Automated | PSSR023 | Cancel → closes, no PUT | Mocked |
| ✅ Automated | PSSR024 | Save error → "Failed to update support request." + API error, modal kept with the chosen status | Mocked |
| ✅ Automated | PSSR025 | Manage › Chat stacks Support Chat; closing it returns to Manage | Mocked |
| ✅ Automated | PSSR026 | Chat summary, customer bubble, system notice, maxlength 300, Send disabled when empty or only spaces, chats/read posted | Mocked |
| ✅ Automated | PSSR027 | Enter and Send each post the trimmed message with assignedToSystemAdmin=true and clear the box | Mocked |
| ✅ Automated (flaky) | PSSR028 | Send error → "Failed to send message." + API error, text kept | Mocked |
| ✅ Automated | PSSR029 | Resolved / Closed / Declined → read-only notice, no input, only Close | Mocked |
| ✅ Automated | PSSR030 | History: summary, columns, first 5 events match the API, "Showing 1–5 of N", page 2 shows events 6–10 | Live |
| ✅ Automated | PSSR031 | Return to Org Admin → one POST, no modal, toast, queue reloads without the row | Mocked |
| ✅ Automated | PSSR032 | Return error → "Failed to return support request." + API error, row kept | Mocked |
