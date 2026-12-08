# Cross-Portal Announcement Sync Test Cases

## Test Suite Information
- **Module:** Cross-portal — Admin portal Account Setup › Announcements → Customer portal Dashboard banners
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/cross-portal/announcement-sync.spec.ts`
- **Fixture:** `fixtures/cross-portal/auth.ts` (`adminPage` + `clientPage`)
- **Page Objects (reused from the single-portal suites):**
  - `Pages/superadmin/account-setup/AccountAnnouncementsPage.ts`. Existing: openHub, openAnnouncements, selectAnnouncementAccount, openAddAnnouncement, fillAnnouncement, clickModalButton, verifyToastContains, verifyModalClosed, getAnnouncementRows. Added: rowWithMessage, editAnnouncement, deleteAnnouncement.
  - `Pages/client/dashboard/DashboardPage.ts`: openDashboard, selectAllAccounts, selectAccount, announcementAlerts, isAnnouncementBannerVisible.
  - `Pages/cross-portal/CrossPortalTarget.ts`
- **Project:** `cross-portal` (1 worker) — `npx playwright test --project=cross-portal`
- **Total Test Cases:** 5 (serial)
- **Environment:** Dev — admin `nauman@paycile.com`, customer `config.credentials` (TestCustomer@yopmail.com)
- **Last verified live:** 2026-11-23 (headless + headed)

> **REAL WRITES.** One announcement with a unique message is created on the customer's account
> (TestCustomer: Nauman Umer Property › Commercial, account 36). XPANN005 deletes it. If a failure
> leaves it behind, `afterAll` deletes it.

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| XPANN001 | Admin can create an active announcement for the customer's account | P0 | ✅ Automated |
| XPANN002 | Announcement created in the admin portal is shown on the customer portal dashboard | P0 | ✅ Automated |
| XPANN003 | Editing the announcement's message in the admin portal updates it on the customer portal | P1 | ✅ Automated |
| XPANN004 | Deactivating the announcement in the admin portal hides it on the customer portal | P1 | ✅ Automated |
| XPANN005 | Deleting the announcement removes it from the admin portal and the customer portal | P1 | ✅ Automated |

---

## Test Cases

### XPANN001 — Admin creates an announcement
**Steps:**
1. Admin portal: switch to the org, then open Account Setup › Announcements and select the customer's account.
2. Click Add Announcement. Enter the message `Cross-portal announcement <timestamp>`, Type Critical, Start today, End today + 7.
3. Click Create.

**Expected:**
- The POST body is `{accountId, message, type: "danger", isActive: true, startDate, endDate}`.
- The toast says "Announcement created." and the modal closes.
- The table lists the message with Type "Critical".

### XPANN002 — Customer sees the announcement
**Steps:**
1. Customer portal: open the Dashboard, select All Accounts, then the account.

**Expected:**
- `GET /system/announcements/by-customer?accountId=<id>` returns the message.
- Exactly one alert banner shows it, with a Close button, above "Make a Payment".

### XPANN003 — Edit reaches the customer
**Steps:**
1. Admin portal: Edit the announcement. Change the message to `… (edited)` and Type to Informational.
2. Click Save Changes.
3. Customer portal: reload the dashboard.

**Expected:**
- Step 2: the PUT succeeds and the toast says "Announcement updated."
- Step 3: the API and banner show the edited message, and the old message is gone.

### XPANN004 — Deactivate hides it from the customer
**Steps:**
1. Admin portal: Edit the announcement and turn Active off.
2. Click Save Changes.
3. Customer portal: reload the dashboard.

**Expected:**
- Step 2: the list shows `isActive: false`.
- Step 3: the customer API doesn't return it, and no banner shows it.

### XPANN005 — Delete removes it everywhere
**Steps:**
1. Admin portal: Delete the announcement and confirm.
2. Customer portal: reload the dashboard.

**Expected:**
- Step 1: the toast says "Announcement deleted." and the row is gone.
- Step 2: the customer API and banners no longer have it.
