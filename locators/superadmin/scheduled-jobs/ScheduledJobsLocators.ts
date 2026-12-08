// Locators for Scheduled Jobs (/job-schedule, sidebar System › Scheduled Jobs).
// Checked live 2026-11-13.
export class ScheduledJobsLocators {
  static readonly pageUrl = '/job-schedule';
  static readonly sidebarLinkText = 'Scheduled Jobs';
  static readonly root = 'app-job-schedule';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly heading = 'Scheduled Jobs';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  static readonly breadcrumb = ['Home', 'Scheduled Jobs'];
  static readonly cardTitle = 'app-job-schedule h4.card-title';
  static readonly cardHeading = 'Job Schedule';
  static readonly intro = 'Job schedule is a list of jobs that are scheduled to run at a specific time.';

  static readonly table = 'app-job-schedule table.job-schedule-table';
  static readonly headers = ['Job', 'Schedule', 'Next Execution', 'Actions'];
  static readonly cell = {
    name: '.job-name',
    description: '.job-description',
    schedule: '.schedule-value',
    nextDate: '.next-execution-date',
    nextTime: '.next-execution-time',
  };
  static readonly rescheduleButton = '.job-action-btn--reschedule';
  static readonly runButton = '.job-action-btn--run';
  static readonly buttonSpinner = 'app-spinner';

  // ── Reschedule modal (cron editor) ──────────────────────────────────────
  static readonly modal = 'ngb-modal-window';
  static readonly modalTitle = (jobName: string) => `Manage Job Schedule for ${jobName}`;
  static readonly tabs = ['Minutes', 'Hours', 'Day', 'Month'];
  static readonly tabPanel = '[role="tabpanel"]';
  // Radio values in each tab: every / every-n / specific (AND) / range.
  static readonly radio = { every: 'EVERY', increment: 'INCREMENT', specific: 'AND', range: 'RANGE' };
  static readonly cancelButton = 'Cancel';
  static readonly saveButton = 'Save Changes';

  static readonly toast = 'app-toasts ngb-toast';
  static readonly msg = {
    runOk: 'Job successfully executed',
    runOkBody: (jobName: string) => `The ${jobName} job has been successfully executed.`,
    runFailed: 'Job execution failed',
    runFailedBody: (jobName: string) => `The ${jobName} job could not be executed.`,
    saveFailed: 'Failed to update job schedule',
  };

  // ── API ─────────────────────────────────────────────────────────────────
  static readonly api = {
    list: '/portal/api/v1/system/jobs',
    execute: (jobId: string) => `/portal/api/v1/system/jobs/${jobId}/execute`,
    cron: (jobId: string) => `/portal/api/v1/system/jobs/${jobId}/cron`,
  };
}
