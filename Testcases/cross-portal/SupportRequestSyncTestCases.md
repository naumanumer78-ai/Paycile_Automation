# Cross-Portal Support Request Sync Test Cases

## Test Suite Information
- **Module:** Cross-portal — Customer portal Support Request → Admin portal Account Setup › Support Requests → System Admin Support Requests (sidebar)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/cross-portal/support-request-sync.spec.ts`
- **Fixture:** `fixtures/cross-portal/auth.ts` (`adminPage` + `clientPage`)
- **Page Objects:**
  - Customer: `Pages/client/dashboard/DashboardPage.ts`, used for navigation and `supportRequestButton`. `Pages/client/dashboard/SupportRequestPage.ts` is new (create dialog and "My Support Requests").
  - Org admin: `Pages/superadmin/account-setup/SupportRequestsPage.ts`. Existing: openHub, openSupportRequests, filterSupportStatus, getSupportRows, supportRowFor, openSupportRowMenu, clickSupportAction. Added: changeStatus, assignToSystemAdmin.
  - System Admin: `Pages/superadmin/support-requests/SystemSupportRequestsPage.ts`. Existing: open, filterStatus, pageTitle. Added: returnToOrganizationAdmin.
- **Locators:** `locators/client/dashboard/SupportRequestLocators.ts` (new), `locators/superadmin/account-setup/SupportRequestsLocators.ts`, `locators/superadmin/support-requests/SystemSupportRequestsLocators.ts`
- **Project:** `cross-portal` (1 worker) — `npx playwright test --project=cross-portal`
- **Total Test Cases:** 7 (serial)
- **Environment:** Dev — admin `nauman@paycile.com`, customer `config.credentials` (TestCustomer@yopmail.com, account "Commercial", org Nauman Umer Property)
- **Last verified live:** 2026-11-23 (7/7 passed)

> **REAL WRITES.** Each run creates one support request with the description
> `Cross-portal support request <timestamp>`. Requests can't be deleted, so the flow ends with it
> **Closed**. `afterAll` also closes any request with that prefix that is still not Closed, in both
> admin queues, which covers runs that stopped early.

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| XPSR001 | Customer cannot create a support request while no account is selected (All Accounts) | P0 | ✅ Automated |
| XPSR002 | After selecting an account the customer can create a support request and sees it as Open | P0 | ✅ Automated |
| XPSR003 | Request reaches the org admin in Account Setup › Support Requests as Open | P0 | ✅ Automated |
| XPSR004 | Org admin changes the status to In Progress; customer sees it | P0 | ✅ Automated |
| XPSR005 | "Assign to System Admin" moves the request to the System Admin Support Requests page | P0 | ✅ Automated |
| XPSR006 | System Admin changes the status to Resolved; customer sees it | P1 | ✅ Automated |
| XPSR007 | "Return to Organization Admin" sends it back to Account Setup; closing it shows Closed to the customer | P1 | ✅ Automated |

---

## Test Cases

### XPSR001 — No account selected: cannot create
**Steps:**
1. Customer portal: open the Dashboard with All Accounts selected.
2. Try to click Support Request.

**Expected:** The Support Request card is shown, but its Support Request button is disabled. No dialog opens.

### XPSR002 — Account selected: create a request
**Steps:**
1. Select the account. Support Request becomes enabled.
2. Open the dialog.
3. Enter the unique description and click Submit Request.
4. Click View.

**Expected:**
- Step 2: the Description has the placeholder "Describe your issue or request...", a max length of 300, and is required. Submit Request stays disabled while it is empty.
- Step 3: POST `/support/support-requests` with the description, and the dialog closes.
- Step 4: "My Support Requests" lists the request with Status **Open** and Account = the selected account.

### XPSR003 — Org admin receives it
**Steps:** Admin portal: open Account Setup › Support Requests and set Status to All.

**Expected:**
- The row shows the customer (name and email), the account, the description and **Open**.
- The actions button has the "New ticket" dot (not yet viewed).
- The menu is Manage (with a "New" badge), Chat, History and Assign to System Admin.

### XPSR004 — Status change by the org admin
**Steps:**
1. Manage › Status **In Progress** › Save.
2. Customer portal: open My Support Requests.

**Expected:**
- Step 1: the PUT succeeds, the toast says "Support request updated." and the API status is `InProgress`.
- Step 2: the customer sees **In Progress**.

### XPSR005 — Move to System Admin
**Steps:**
1. Row menu › Assign to System Admin (no confirm).
2. Open the sidebar › Support Requests page.

**Expected:**
- Step 1: the toast says "Support request assigned to System Administration." and the request leaves the Account Setup queue.
- Step 2 (`/system-support-requests`, title "Support Requests"): the request is listed as In Progress with `isAssignedToSystemAdmin: true`. It has the new-ticket dot, and the menu is Manage, Chat, History, Return to Organization Admin.
- The customer still sees In Progress.

### XPSR006 — Status change by the System Admin
**Steps:**
1. System queue: Manage › **Resolved** › Save.
2. Customer portal: open My Support Requests.

**Expected:**
- Step 1: the API status is `Resolved`.
- Step 2: the customer sees **Resolved**.

### XPSR007 — Return to the org admin and close
**Steps:**
1. System queue: row menu › Return to Organization Admin (no confirm).
2. Account Setup › Support Requests: Manage › **Closed** › Save.
3. Customer portal: open My Support Requests.

**Expected:**
- Step 1: the toast says "Support request returned to Organization Admin." The request leaves the System queue and is back in Account Setup, still Resolved.
- Step 3: the customer sees **Closed**.

---

## Findings / gotchas (2026-11-23)
- On a **new (unviewed) ticket** the row's actions button contains a dot labelled "New ticket", so its accessible name is no longer "More actions". `openSupportRowMenu` now clicks `button.actions-menu-btn`. The single-portal suites only used viewed tickets, so they never hit this.
- The menu's first item on a new ticket reads "Manage New" (a badge).
- After any save, the admin queue reloads with the Status filter following the newest activity. Reopen it with Status "All" before looking for other rows.
- The customer's "My Support Requests" dialog has two buttons named "Close" (the X icon's aria-label and a text button).
