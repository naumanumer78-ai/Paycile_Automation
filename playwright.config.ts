import { defineConfig, devices } from '@playwright/test';
import { activeTestSuite } from './config';

// smoke / sanity / regression / all - from --grep (see config.testSuites). Shown in the reports.
const testSuite = activeTestSuite();

export default defineConfig({
  metadata: { testSuite },
  globalSetup: './global-setup',
  timeout: 120_000,
  expect: { timeout: 10_000 },

  fullyParallel: false,
  forbidOnly: false,
  retries: 1,
  workers: 4,

  reporter: [
  ['list'],
  ['allure-playwright', {
    // Allure: "Test Suite" in the Environment widget, plus a suite label on every result.
    environmentInfo: { 'Test Suite': testSuite },
    globalLabels: { testSuite },
  }],
],

  use: {
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
  },

  projects: [
    // ── Client (Customer Portal) ──────────────────────────────────────────
    {
      name: 'client',
      testDir: './tests/client',
      testIgnore: /login\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://customerportal.dev.paycile.com',
      },
    },
    {
      name: 'client-login',
      testDir: './tests/client',
      testMatch: /login\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://customerportal.dev.paycile.com',
      },
    },

    // ── Admin (Tenant Admin Portal) ───────────────────────────────────────
    {
      name: 'admin',
      testDir: './tests/admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://lakeside.dev.paycile.com',
      },
    },

    // ── Cross-portal (admin portal + customer portal in one test) ─────────
    // The fixture opens both portals by absolute URL, so no baseURL. Makes REAL writes.
    // One worker: every spec signs into the same two accounts and edits the same customer account;
    // run in parallel, the admin org switcher failed to list the org (2026-11-23).
    {
      name: 'cross-portal',
      testDir: './tests/cross-portal',
      workers: 1,
      use: { ...devices['Desktop Chrome'] },
    },

    // ── SuperAdmin ────────────────────────────────────────────────────────
    {
      name: 'superadmin',
      testDir: './tests/superadmin',
      testIgnore: /login\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://financeportal.dev.paycile.com/',
      },
    },
    {
      name: 'superadmin-login',
      testDir: './tests/superadmin',
      testMatch: /login\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://financeportal.dev.paycile.com/',
      },
    },
  ],
});