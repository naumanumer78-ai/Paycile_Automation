# Super Admin — Hangfire Dashboard Test Cases

<!-- run-status:start -->
> **Run status (2026-11-13, dev):** ✅ Automated: 8
<!-- run-status:end -->

## Test Suite Information
- **Module:** System › Hangfire Dashboard (`/hangfire-dashboard`)
- **Test File:** `tests/superadmin/hangfire-dashboard/hangfiredashboard.spec.ts`
- **Page Object:** `Pages/superadmin/hangfire-dashboard/HangfireDashboardPage.ts`
- **Locators:** `locators/superadmin/hangfire-dashboard/HangfireDashboardLocators.ts`
- **Total Test Cases:** 8 (PSHD001–PSHD008), all passing
- **Written:** 2026-11-13

## Test Data and Write Policy
- **Read-only.** The embedded Hangfire UI controls the platform's real recurring jobs: its Recurring Jobs page has "Trigger now" and "Delete". Tests only navigate between Hangfire pages and never click those buttons. The page object has no helper for them.
- **Only the access grant is mocked**, for the loading and error tests (PSHD003, PSHD007, PSHD008).
- **Don't route `/api/**` broadly on this page.** Hangfire polls its stats with a POST (`/hangfire/stats`), and a catch-all route left the iframe stuck on "Loading Hangfire dashboard..." during exploration.
- PSHD005 compares Hangfire with the Scheduled Jobs API. It gets the job list by opening Scheduled Jobs first and reading that page's own GET.

## Feature Overview
- **Header:** page title "Hangfire Dashboard", breadcrumb Home > Hangfire Dashboard.
- **Loading:** the page first POSTs `/api/v1/hangfire-access`.
  - While that runs it shows "Loading Hangfire dashboard..." and no iframe.
  - On success it shows `<iframe title="Hangfire Dashboard" class="hangfire-frame" src="<api host>/hangfire">`.
- **Error:** if the grant fails, a red box says "Could not load the Hangfire dashboard. You may not have access, or it is unavailable for this environment." with a Retry button. Retry requests access again.
- **Inside the iframe:** Hangfire 1.8 UI.
  - Navigation: Jobs, Retries, Recurring Jobs (9 on dev), Servers. Opens on the Overview.
  - Recurring Jobs lists Id / Cron / Time zone (UTC) / Job / Next execution / Last execution / Created, with "Trigger now" and "Delete" buttons.
  - Navigating inside Hangfire doesn't change the portal URL.
- The Hangfire footer shows the SQL Server host and database name (`dev-paycile-app.database.windows.net … dev-paycile-portal`). This is standard Hangfire output, visible to System Admins.

## Test Cases
| Status (2026-11-13) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSHD001 | Layout | Title, breadcrumb Home > Hangfire Dashboard; iframe titled "Hangfire Dashboard" pointing at `/hangfire` on the API host (not the portal) |
| ✅ Automated | PSHD002 | Access first | POST `/hangfire-access` (200) is sent before the iframe's GET `/hangfire` |
| ✅ Automated | PSHD003 | Loading (held grant) | "Loading Hangfire dashboard..." and no iframe until access is granted; then the iframe shows and the message goes |
| ✅ Automated | PSHD004 | Hangfire UI | Iframe shows Jobs / Retries / Recurring Jobs / Servers and the Overview heading |
| ✅ Automated | PSHD005 | Matches Scheduled Jobs | Recurring Jobs headers as expected; the same job IDs as `/api/v1/system/jobs`, each with the API's cron and time zone UTC |
| ✅ Automated | PSHD006 | Iframe navigation | Opening Servers inside Hangfire leaves the portal on `/hangfire-dashboard` |
| ✅ Automated | PSHD007 | Access denied (mocked 403) | Red box with the "Could not load…" text and an enabled Retry; no iframe |
| ✅ Automated | PSHD008 | Retry (mocked 500, then real) | Retry sends a new POST (200), the dashboard loads and the error goes |
