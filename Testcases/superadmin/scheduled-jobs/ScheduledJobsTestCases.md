# Super Admin — Scheduled Jobs Test Cases

<!-- run-status:start -->
> **Run status (2026-11-13, dev):** ✅ Automated: 14 · 🐞 Bug: 3
<!-- run-status:end -->

## Test Suite Information
- **Module:** System › Scheduled Jobs (`/job-schedule`)
- **Test File:** `tests/superadmin/scheduled-jobs/scheduledjobs.spec.ts`
- **Page Object:** `Pages/superadmin/scheduled-jobs/ScheduledJobsPage.ts`
- **Locators:** `locators/superadmin/scheduled-jobs/ScheduledJobsLocators.ts`
- **Total Test Cases:** 17 (PSSJ001–PSSJ017): 14 passing and 3 known bugs (`test.fail`: PSSJ007, PSSJ011, PSSJ015)
- **Written:** 2026-11-13

## Test Data and Write Policy
- **What the page holds:** the platform's 9 real recurring Hangfire jobs. Examples: Autopay (charges customers), Recurring Invoice Generation, Settlement Reconciliation, Inactive User Deactivation.
- **All writes are always mocked** (`interceptWrites` / `holdRunNow`). The page object refuses to click Run Now or Save Changes without the mock.
  - Run Now = POST `/api/v1/system/jobs/{jobId}/execute`. **No confirmation**: one click starts the real job.
  - Save Changes = PUT `/api/v1/system/jobs/{jobId}/cron` `{cron}`. This reschedules the job for every organization.
- **Expected values come from the page's own GET** `/api/v1/system/jobs` (jobId, name, description, cron in UTC, nextExecutionUtc). Nothing is hard-coded.
- **Timezone:** the API cron is UTC. The page shows the cron and Next Execution in the browser's local time, so expectations use the runner's timezone. PSSJ007 and PSSJ011 skip on a UTC runner, because the bug can't show there.
- **Reschedule tests** use the first job with a fixed minute and hour (on dev: Contract Accrual Generation, `0 1 * * *` UTC).

## Feature Overview
- **Header:**
  - Page title "Scheduled Jobs", breadcrumb Home > Scheduled Jobs.
  - Card "Job Schedule", described as "Job schedule is a list of jobs that are scheduled to run at a specific time."
- **Table:** Job (name and description), Schedule (cron), Next Execution (MM/DD/YYYY over hh:mm:ss AM/PM, local), Actions (Reschedule, Run Now).
  - The cron is shown converted to local time ("0 1 * * *" UTC is shown as "0 6 * * *" at UTC+5). A cron with no fixed hour ("*/10 * * * *", "0 * * * *") is shown as is.
- **Run Now:**
  - No confirmation. While the request runs, that button shows a spinner and is disabled; the other jobs' buttons stay enabled.
  - Success: toast "Job successfully executed" / "The <job> job has been successfully executed."
  - Error: "Job execution failed" / "The <job> job could not be executed."
- **Reschedule:** an ngb modal titled "Manage Job Schedule for <job>", with a cron editor in tabs Minutes / Hours / Day / Month.
  - Each tab has the options Every / Every n / Specific (checkboxes) / Between.
  - The editor opens on the job's schedule in local time.
  - Cancel and the X close it without saving.
  - Save Changes sends the PUT and closes the modal. **No success toast.**
  - Error: toast "Failed to update job schedule"; the modal stays open.
  - The checkboxes are component-controlled, so tests toggle them with `click()`; `check()` / `uncheck()` report "did not change its state".

## Test Cases
| Status (2026-11-13) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSSJ001 | Layout | Title, breadcrumb Home > Scheduled Jobs, card "Job Schedule", description, headers Job / Schedule / Next Execution / Actions |
| ✅ Automated | PSSJ002 | Live list | Rows equal the API jobs in order (name and description) |
| ✅ Automated | PSSJ003 | Row actions | Each row has enabled Reschedule and Run Now buttons |
| ✅ Automated | PSSJ004 | Next Execution | Each row shows the API's `nextExecutionUtc` in local time, as MM/DD/YYYY over hh:mm:ss AM/PM |
| ✅ Automated | PSSJ005 | Fixed-time cron | For jobs at a fixed minute and hour, the shown cron's minute:hour equals the Next Execution time; day/month fields unchanged |
| ✅ Automated | PSSJ006 | No-fixed-hour cron | "*/10 * * * *" and "0 * * * *" are shown exactly as the API returns them |
| 🐞 Bug | PSSJ007 🐞 | Repeating minute, fixed hour | **Expected:** Autopay's `*/1 10 * * *` (UTC) is shown with the local hour (15 at UTC+5), matching its Next Execution 03:00:00 PM. **Actual:** it is shown unconverted as `*/1 10 * * *`, so the cron and the time disagree |
| ✅ Automated | PSSJ008 | Reschedule modal | Title "Manage Job Schedule for <job>"; tabs Minutes / Hours / Day / Month with Minutes active; Cancel, Save Changes, X |
| ✅ Automated | PSSJ009 | Editor prefill | Minutes and Hours tabs have "Specific" with exactly the shown minute and hour checked; Day and Month tabs are "Every" |
| ✅ Automated | PSSJ010 | Save unchanged (mocked) | One PUT `/cron` with the job's UTC cron; modal closes |
| 🐞 Bug | PSSJ011 🐞 | Edit minutes only (mocked) | **Expected:** adding minute 15 to `0 1 * * *` sends `0,15 1 * * *`, keeping the UTC hour. **Actual:** the local hour is sent as if it were UTC (`0,15 6 * * *` at UTC+5), so the job moves by the UTC offset. An untouched save converts correctly (PSSJ010) |
| ✅ Automated | PSSJ012 | Cancel / X | Both close the editor and send nothing, even after an edit |
| ✅ Automated | PSSJ013 | Save error (mocked 400) | Toast "Failed to update job schedule"; editor stays open |
| ✅ Automated | PSSJ014 | Run Now (mocked) | One POST `/execute`; toasts "Job successfully executed" and "The <job> job has been successfully executed." |
| 🐞 Bug | PSSJ015 🐞 | Run Now confirmation | **Expected:** a confirmation before the job runs (Autopay charges customers). **Actual:** one click sends the POST immediately |
| ✅ Automated | PSSJ016 | Run Now pending (mocked) | Clicked button disabled with a spinner, only that one disabled; re-enabled with a success toast when the request finishes |
| ✅ Automated | PSSJ017 | Run Now error (mocked 500) | Toasts "Job execution failed" and "The <job> job could not be executed."; button enabled again |
