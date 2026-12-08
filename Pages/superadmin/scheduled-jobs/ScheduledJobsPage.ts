import { Page, Locator, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { ScheduledJobsLocators as L } from '../../../locators/superadmin/scheduled-jobs/ScheduledJobsLocators';

export type ScheduledJob = {
  jobId: string; name: string; description: string; cron: string; scheduleDescription: string;
  nextExecutionUtc: string; methodName: string; typeName: string;
};
export type RecordedWrite = { method: string; path: string; body: any };
export type MockReply = { data: unknown } | { status: number; error?: string };

// Scheduled Jobs: the platform's recurring Hangfire jobs (Autopay, invoice generation, settlement…).
// Run Now starts the real job with NO confirmation, and Save Changes reschedules it for every
// organization, so runNow() / saveSchedule() refuse to click unless interceptWrites() is active.
export class ScheduledJobsPage extends CommonSteps {
  private writesMocked = false;

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // Same-page sidebar clicks are a no-op, so leave via Dashboard first. Returns the jobs from
  // the list GET the page itself made. Set any mocks before calling this.

  async open(): Promise<ScheduledJob[]> {
    await this.closeModal();
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const response = this.page.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname === L.api.list, { timeout: this.timeout_large });
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    const jobs: ScheduledJob[] = (await (await response).json()).data;
    if (jobs.length) await this.rows().first().waitFor({ timeout: this.timeout_large });
    return jobs;
  }

  async closeModal() {
    const modal = this.page.locator(L.modal);
    if (await modal.count()) {
      await modal.getByRole('button', { name: L.cancelButton, exact: true }).click({ timeout: 5000 }).catch(() => {});
      await expect(modal).toHaveCount(0, { timeout: 5000 }).catch(() => {});
    }
  }

  async getBreadcrumbItems(): Promise<string[]> {
    return (await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts()).map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  // ── Mocks ────────────────────────────────────────────────────────────────

  // Records every non-GET under /api/v1/system/jobs and answers it with `reply` (default success).
  async interceptWrites(reply: (w: RecordedWrite) => MockReply = () => ({ data: null })): Promise<RecordedWrite[]> {
    const writes: RecordedWrite[] = [];
    await this.page.route(url => url.pathname.startsWith(`${L.api.list}/`), async route => {
      const req = route.request();
      if (req.method() === 'GET') return route.fallback();
      let body: any = null;
      try { body = req.postDataJSON(); } catch { body = req.postData(); }
      const w = { method: req.method(), path: new URL(req.url()).pathname, body };
      writes.push(w);
      await fulfill(route, reply(w));
    });
    this.writesMocked = true;
    return writes;
  }

  // Holds every Run Now request until the returned function is called, then answers success.
  async holdRunNow(): Promise<() => void> {
    let release: () => void = () => {};
    const gate = new Promise<void>(r => (release = r));
    await this.page.route(url => /\/api\/v1\/system\/jobs\/[^/]+\/execute$/.test(url.pathname), async route => {
      await gate;
      await fulfill(route, { data: null });
    });
    this.writesMocked = true;
    return release;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
    this.writesMocked = false;
  }

  private assertMocked(action: string) {
    if (!this.writesMocked) throw new Error(`${action} would change real jobs: call interceptWrites() first`);
  }

  // ── Table ────────────────────────────────────────────────────────────────

  rows(): Locator {
    return this.page.locator(`${L.table} tbody tr`);
  }

  row(jobName: string): Locator {
    return this.rows().filter({ has: this.page.locator(L.cell.name, { hasText: new RegExp(`^\\s*${escape(jobName)}\\s*$`) }) });
  }

  async getHeaders(): Promise<string[]> {
    return (await this.page.locator(`${L.table} thead th`).allInnerTexts()).map(t => t.trim());
  }

  async getRows(): Promise<{ name: string; description: string; schedule: string; nextDate: string; nextTime: string }[]> {
    return this.rows().evaluateAll((rs, c) => rs.map(r => {
      const t = (s: string) => ((r.querySelector(s) as HTMLElement | null)?.innerText || '').trim();
      return { name: t(c.name), description: t(c.description), schedule: t(c.schedule), nextDate: t(c.nextDate), nextTime: t(c.nextTime) };
    }), L.cell);
  }

  async runNow(jobName: string) {
    this.assertMocked('Run Now');
    await this.row(jobName).locator(L.runButton).click();
  }

  // ── Reschedule modal ─────────────────────────────────────────────────────

  modal(): Locator {
    return this.page.locator(L.modal);
  }

  async openReschedule(jobName: string) {
    await this.row(jobName).locator(L.rescheduleButton).click();
    await this.modal().locator(L.tabPanel).waitFor({ timeout: this.timeout_large });
  }

  async selectTab(name: string) {
    await this.modal().getByRole('tab', { name, exact: true }).click();
  }

  async activeTab(): Promise<string> {
    return (await this.modal().locator('[role="tab"][aria-selected="true"]').innerText()).trim();
  }

  async checkedRadio(): Promise<string> {
    return this.modal().locator(`${L.tabPanel} input[type="radio"]:checked`).inputValue();
  }

  async checkedValues(): Promise<string[]> {
    return this.modal().locator(`${L.tabPanel} input[type="checkbox"]:checked`).evaluateAll(cs => cs.map(c => (c as HTMLInputElement).value));
  }

  // The checkboxes are component-controlled, so toggle with a plain click (check()/uncheck() verify too early).
  async toggleValue(value: string) {
    await this.modal().locator(`${L.tabPanel} input[type="checkbox"][value="${value}"]`).click();
  }

  async saveSchedule() {
    this.assertMocked('Save Changes');
    await this.modal().getByRole('button', { name: L.saveButton, exact: true }).click();
  }

  async verifyToast(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).last()).toBeAttached({ timeout: this.timeout_large });
  }
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function fulfill(route: any, r: MockReply) {
  if ('data' in r) {
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: r.data, error: null }) });
  }
  const body = r.error === undefined ? {} : { success: false, statusCode: r.status, data: null, error: r.error };
  return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(body) });
}
