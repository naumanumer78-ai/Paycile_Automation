import { test, expect } from '../../../fixtures/superadmin/auth';
import { ScheduledJobsPage, ScheduledJob } from '../../../Pages/superadmin/scheduled-jobs/ScheduledJobsPage';
import { ScheduledJobsLocators as L } from '../../../locators/superadmin/scheduled-jobs/ScheduledJobsLocators';

// Scheduled Jobs (/job-schedule). Written 2026-11-13.
// These are the platform's real recurring jobs (Autopay charges customers, invoice generation,
// settlement…). Run Now fires with NO confirmation and Save Changes reschedules for everyone, so
// every test that can reach them calls interceptWrites() first (the page object enforces it).
//
// Times: the API cron is UTC. The page shows the cron and Next Execution in the browser's local
// time, so expectations are computed from the API response with the runner's timezone.

const OFFSET_MIN = -new Date().getTimezoneOffset(); // e.g. +300 for UTC+5
const isNum = (f: string) => /^\d+$/.test(f);
const fields = (cron: string) => cron.trim().split(/\s+/);

const localDate = (utc: string) => new Date(utc).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
const localTime = (utc: string) => new Date(utc).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
// "06:50:00 PM" -> { h: 18, m: 50 }
const parseTime = (t: string) => {
  const [, hh, mm, ap] = t.match(/(\d{1,2}):(\d{2}):\d{2}\s*(AM|PM)/)!;
  return { h: (Number(hh) % 12) + (ap === 'PM' ? 12 : 0), m: Number(mm) };
};

// A job at a fixed minute and hour (e.g. "30 3 * * *"); the reschedule tests use the first one.
const fixedTimeJob = (jobs: ScheduledJob[]) => {
  const job = jobs.find(j => isNum(fields(j.cron)[0]) && isNum(fields(j.cron)[1]));
  if (!job) throw new Error('No job with a fixed minute and hour in /system/jobs');
  return job;
};

test.afterEach(async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  await page.closeModal();
  await page.removeMocks();
});

// ── Layout & list ───────────────────────────────────────────────────────────

test('PSSJ001 - Verify that the page shows its title, breadcrumb, card heading, description and table headers', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
  await expect(sharedPage.locator(L.cardTitle)).toHaveText(L.cardHeading);
  await expect(sharedPage.locator(L.root).getByText(L.intro)).toBeVisible();
  expect(await page.getHeaders()).toEqual(L.headers);
});

test('PSSJ002 - Verify that the table lists every job from the API, in order, with its name and description', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const jobs = await page.open();
  expect(jobs.length).toBeGreaterThan(0);
  const rows = await page.getRows();
  expect(rows.map(r => r.name)).toEqual(jobs.map(j => j.name));
  expect(rows.map(r => r.description)).toEqual(jobs.map(j => j.description.trim()));
});

test('PSSJ003 - Verify that each row has Reschedule and Run Now buttons, all enabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const jobs = await page.open();
  await expect(page.rows()).toHaveCount(jobs.length);
  await expect(sharedPage.locator(`${L.table} ${L.rescheduleButton}`)).toHaveCount(jobs.length);
  await expect(sharedPage.locator(`${L.table} ${L.runButton}`)).toHaveCount(jobs.length);
  for (const b of await sharedPage.locator(`${L.table} button`).all()) await expect(b).toBeEnabled();
  expect(await sharedPage.locator(`${L.table} ${L.rescheduleButton}`).first().innerText()).toBe('Reschedule');
  expect((await sharedPage.locator(`${L.table} ${L.runButton}`).first().innerText()).trim()).toBe('Run Now');
});

test('PSSJ004 - Verify that Next Execution shows the API time in local time (MM/DD/YYYY and hh:mm:ss AM/PM)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const jobs = await page.open();
  const rows = await page.getRows();
  for (const [i, job] of jobs.entries()) {
    expect(rows[i].nextDate, job.name).toBe(localDate(job.nextExecutionUtc));
    expect(rows[i].nextTime, job.name).toBe(localTime(job.nextExecutionUtc));
  }
});

test('PSSJ005 - Verify that a job at a fixed time shows its cron in local time, matching its Next Execution', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const jobs = await page.open();
  const rows = await page.getRows();
  const fixed = jobs.map((j, i) => ({ j, r: rows[i] })).filter(({ j }) => isNum(fields(j.cron)[0]) && isNum(fields(j.cron)[1]));
  expect(fixed.length).toBeGreaterThan(0);
  for (const { j, r } of fixed) {
    const [min, hour, ...rest] = fields(r.schedule);
    const next = parseTime(r.nextTime);
    expect({ min: Number(min), hour: Number(hour) }, j.name).toEqual({ min: next.m, hour: next.h });
    expect(rest, `${j.name}: day/month/weekday fields`).toEqual(fields(j.cron).slice(2));
  }
});

test('PSSJ006 - Verify that a job with no fixed hour shows the API cron unchanged', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const jobs = await page.open();
  const rows = await page.getRows();
  const hourly = jobs.map((j, i) => ({ j, r: rows[i] })).filter(({ j }) => !isNum(fields(j.cron)[1]));
  expect(hourly.length).toBeGreaterThan(0);
  for (const { j, r } of hourly) expect(r.schedule, j.name).toBe(j.cron);
});

test('PSSJ007 - Verify that a job at a fixed hour but repeating minutes shows that hour in local time', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known bug: Autopay's "*/1 10 * * *" (UTC) is shown unconverted as "*/1 10 * * *" while its
  // Next Execution is shown in local time (03:00:00 PM at UTC+5), so the two disagree.
  test.skip(OFFSET_MIN === 0, 'Runner is on UTC, so local and UTC hours are the same');
  test.fail(true, 'Known bug: a cron with a repeating minute field is not converted to local time');
  const page = new ScheduledJobsPage(sharedPage);
  const jobs = await page.open();
  const rows = await page.getRows();
  const stepped = jobs.map((j, i) => ({ j, r: rows[i] })).filter(({ j }) => !isNum(fields(j.cron)[0]) && isNum(fields(j.cron)[1]));
  test.skip(stepped.length === 0, 'No job with a repeating minute and fixed hour');
  for (const { j, r } of stepped) {
    expect(Number(fields(r.schedule)[1]), `${j.name}: shown "${r.schedule}", next ${r.nextTime}`).toBe(parseTime(r.nextTime).h);
  }
});

// ── Reschedule ──────────────────────────────────────────────────────────────

test('PSSJ008 - Verify that Reschedule opens "Manage Job Schedule for <job>" with Minutes/Hours/Day/Month tabs, Cancel and Save Changes', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const job = fixedTimeJob(await page.open());
  await page.openReschedule(job.name);
  const modal = page.modal();
  await expect(modal.locator('.modal-title')).toHaveText(L.modalTitle(job.name));
  expect((await modal.getByRole('tab').allInnerTexts()).map(t => t.trim())).toEqual(L.tabs);
  expect(await page.activeTab()).toBe('Minutes');
  await expect(modal.getByRole('button', { name: L.cancelButton, exact: true })).toBeEnabled();
  await expect(modal.getByRole('button', { name: L.saveButton, exact: true })).toBeEnabled();
  await expect(modal.getByRole('button', { name: 'Close' })).toBeVisible();
});

test('PSSJ009 - Verify that the editor opens on the job\'s current schedule (its shown minute and hour, every day and month)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const jobs = await page.open();
  const job = fixedTimeJob(jobs);
  const [min, hour] = fields((await page.getRows())[jobs.indexOf(job)].schedule);
  await page.openReschedule(job.name);

  expect(await page.checkedRadio()).toBe(L.radio.specific);
  expect(await page.checkedValues()).toEqual([min]);
  await page.selectTab('Hours');
  expect(await page.checkedRadio()).toBe(L.radio.specific);
  expect(await page.checkedValues()).toEqual([hour]);
  await page.selectTab('Day');
  expect(await page.checkedRadio()).toBe(L.radio.every);
  await page.selectTab('Month');
  expect(await page.checkedRadio()).toBe(L.radio.every);
});

test('PSSJ010 - Verify that Save Changes with no edits sends the job\'s UTC cron and closes the modal (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const writes = await page.interceptWrites();
  const job = fixedTimeJob(await page.open());
  await page.openReschedule(job.name);
  await page.saveSchedule();
  await expect(page.modal()).toHaveCount(0, { timeout: 15000 });
  expect(writes).toEqual([{ method: 'PUT', path: L.api.cron(job.jobId), body: { cron: job.cron } }]);
});

test('PSSJ011 - Verify that changing only the minutes keeps the job\'s UTC hour in the saved cron (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known bug: the editor shows the local hour; an untouched save converts it back to UTC, but
  // after any edit the LOCAL hour is sent as if it were UTC, so the job moves by the UTC offset
  // ("30 3 * * *" + minute 15 is sent as "15,30 8 * * *" at UTC+5).
  test.skip(OFFSET_MIN === 0, 'Runner is on UTC, so local and UTC hours are the same');
  test.fail(true, 'Known bug: an edited schedule is saved with the local hour instead of UTC');
  const page = new ScheduledJobsPage(sharedPage);
  const writes = await page.interceptWrites();
  const job = fixedTimeJob(await page.open());
  const [apiMin, apiHour, ...rest] = fields(job.cron);
  const extra = apiMin === '15' ? '45' : '15';
  await page.openReschedule(job.name);
  await page.toggleValue(extra);
  expect((await page.checkedValues()).sort()).toEqual([apiMin, extra].sort());
  await page.saveSchedule();
  await expect.poll(() => writes.length).toBe(1);
  const [min, hour, ...sentRest] = fields(writes[0].body.cron);
  expect(min.split(',').sort()).toEqual([apiMin, extra].sort());
  expect(sentRest).toEqual(rest);
  expect(hour, `sent "${writes[0].body.cron}" for UTC cron "${job.cron}"`).toBe(apiHour);
});

test('PSSJ012 - Verify that Cancel and the X close the editor without saving', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const writes = await page.interceptWrites();
  const job = fixedTimeJob(await page.open());

  await page.openReschedule(job.name);
  await page.toggleValue('15');
  await page.modal().getByRole('button', { name: L.cancelButton, exact: true }).click();
  await expect(page.modal()).toHaveCount(0);

  await page.openReschedule(job.name);
  await page.modal().getByRole('button', { name: 'Close' }).click();
  await expect(page.modal()).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('PSSJ013 - Verify that a failed save shows "Failed to update job schedule" and keeps the editor open (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const writes = await page.interceptWrites(() => ({ status: 400, error: 'Invalid cron expression' }));
  const job = fixedTimeJob(await page.open());
  await page.openReschedule(job.name);
  await page.saveSchedule();
  await expect.poll(() => writes.length).toBe(1);
  await page.verifyToast(L.msg.saveFailed);
  await expect(page.modal()).toHaveCount(1);
});

// ── Run Now ─────────────────────────────────────────────────────────────────

test('PSSJ014 - Verify that Run Now posts to the job\'s execute endpoint and shows "Job successfully executed" (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const writes = await page.interceptWrites();
  const job = fixedTimeJob(await page.open());
  await page.runNow(job.name);
  await page.verifyToast(L.msg.runOk);
  await page.verifyToast(L.msg.runOkBody(job.name));
  expect(writes.map(w => `${w.method} ${w.path}`)).toEqual([`POST ${L.api.execute(job.jobId)}`]);
});

test('PSSJ015 - Verify that Run Now asks for confirmation before running the job', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known bug: one click starts the job (e.g. Autopay charges customers) with no confirmation.
  test.fail(true, 'Known bug: Run Now runs immediately with no confirmation');
  const page = new ScheduledJobsPage(sharedPage);
  const writes = await page.interceptWrites();
  const job = fixedTimeJob(await page.open());
  let dialog = false;
  sharedPage.once('dialog', d => { dialog = true; d.dismiss(); });
  await page.runNow(job.name);
  await sharedPage.waitForTimeout(2000);
  expect(dialog || await sharedPage.locator('.modal.show, ngb-modal-window').count() > 0, 'a confirmation was shown').toBe(true);
  expect(writes).toEqual([]);
});

test('PSSJ016 - Verify that the clicked Run Now shows a spinner and is disabled until the request finishes, other jobs stay enabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  const release = await page.holdRunNow();
  const jobs = await page.open();
  const job = fixedTimeJob(jobs);
  const button = page.row(job.name).locator(L.runButton);
  await page.runNow(job.name);
  await expect(button).toBeDisabled();
  await expect(button.locator(L.buttonSpinner)).toBeVisible();
  await expect(sharedPage.locator(`${L.table} ${L.runButton}:disabled`)).toHaveCount(1);
  release();
  await expect(button).toBeEnabled({ timeout: 15000 });
  await expect(button.locator(L.buttonSpinner)).toHaveCount(0);
  await page.verifyToast(L.msg.runOkBody(job.name));
});

test('PSSJ017 - Verify that a failed Run Now shows "Job execution failed" naming the job (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new ScheduledJobsPage(sharedPage);
  await page.interceptWrites(() => ({ status: 500, error: 'Boom' }));
  const job = fixedTimeJob(await page.open());
  await page.runNow(job.name);
  await page.verifyToast(L.msg.runFailed);
  await page.verifyToast(L.msg.runFailedBody(job.name));
  await expect(page.row(job.name).locator(L.runButton)).toBeEnabled();
});
