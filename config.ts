import * as fs from 'fs';
import * as path from 'path';

// Secrets live in a git-ignored .env next to this file (copy .env.example). In CI they come
// from repository secrets as environment variables instead.
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

// Every test account created for this project uses the same password.
const TEST_ACCOUNT_PASSWORD = process.env.TEST_ACCOUNT_PASSWORD ?? '';
if (!TEST_ACCOUNT_PASSWORD) {
  console.warn('TEST_ACCOUNT_PASSWORD is not set: copy .env.example to .env and fill it in. Logins will fail.');
}

const config = {
  customerPortalUrl: 'https://customerportal.dev.paycile.com',
  superadminPortalUrl: 'https://partnerportal.dev.paycile.com/',
  credentials: {
    validEmail: 'TestCustomer@yopmail.com',
    validPassword: TEST_ACCOUNT_PASSWORD,
    invalidEmail: 'notregistered@invalid.com',
    invalidPassword: 'WrongPassword@123',
    emptyEmail: '',
    emptyPassword: '',
    validOtp: '111111',
    invalidOtp: '000000',
  },
  // Super admin org context (2026-10-28; "Vandelay Residential" no longer exists).
  // readOnlyOrg has real customers/invoices/transactions - use it only for tests
  // that read. writableOrg was created for automation (ID 26, can't be deleted) -
  // use it for anything that changes org data. Never create orgs from tests.
  superadminOrgs: {
    readOnlyOrg: 'Nauman Umer Property',
    writableOrg: 'Automation QA Org',
  },
  // Organization the test-data seeder fills (tests/superadmin/test-data, run with SEED_DATA=1).
  // Demo (2026-11-26) has only this org; on dev use superadminOrgs.writableOrg instead.
  superadminSeed: {
    orgName: 'Nauman demo ORG',
  },
  superadminCredentials: {
    validEmail: 'nauman@paycile.com',
    validPassword: TEST_ACCOUNT_PASSWORD,
    invalidEmail: 'notregistered@invalid.com',
    invalidPassword: 'WrongPassword@123',
  },
  // Accounts the superadmin-portal fixture can sign in as. Pick one per spec with
  // test.use({ account: 'financeViewer' }); the default is 'superadmin'. Each account keeps
  // its own saved session (.auth/superadmin.json for the default, .auth/superadmin-<name>.json
  // for the rest), so switching accounts never logs another one out.
  superadminAccounts: {
    superadmin: { email: 'nauman@paycile.com', password: TEST_ACCOUNT_PASSWORD },
    // Invited 2026-10-29 to Automation QA Org as Finance Viewer.
    financeViewer: { email: 'automationqa.invite.20261029@yopmail.com', password: TEST_ACCOUNT_PASSWORD },
  },
  card: {
    validCardNumber: '5218702135306288',
    validExpiryDate: '01/30',
    validCvv: '5555',
    invalidCardNumber: '1234567890123456',
    invalidExpiryDate: '01/19',
    invalidCvv: '12',
    visaCardNumber: '4012000077777777',
    expiredCardNumber: '4000000000000069',
  },
  // Test suites (2026-11-17). Each test carries Playwright tags: { tag: ['@smoke', '@regression'] }.
  // - @regression is on every test (so it includes every @smoke and @sanity test).
  // - @smoke: one or two critical "page/flow works" checks per page - run on every new build.
  // - @sanity: a few core functional checks per page (search, filter, validation, main save) -
  //   run after a fix or small change, usually narrowed to the changed area by path or project.
  // Known-bug (test.fail) and obsolete tests are regression-only.
  // Commands also exist as npm scripts (npm run test:smoke ...). Extra args go after "--",
  // e.g. npm run test:sanity -- tests/superadmin/customers   or   -- --project=client
  testSuites: {
    smoke: {
      tag: '@smoke',
      command: 'npx playwright test --grep "@smoke"',
      npmScript: 'npm run test:smoke',
    },
    sanity: {
      tag: '@sanity',
      command: 'npx playwright test --grep "@sanity"',
      npmScript: 'npm run test:sanity',
    },
    regression: {
      tag: '@regression',
      command: 'npx playwright test --grep "@regression"',
      npmScript: 'npm run test:regression',
    },
    all: {
      tag: '',
      command: 'npx playwright test',
      npmScript: 'npm run test:all',
    },
  },
  bank: {
    routingNumber: '021000021',
    accountNumber: '1234567890',
  },
  billing: {
    firstName: 'Nauman',
    lastName: 'Umer',
    address: 'Street 142A house# 1245',
    address2: '',
    city: 'Rawalpindi',
    state: 'TX',
    postalCode: '11111',
  },
};

export type TestSuiteName = keyof typeof config.testSuites;

// Which suite this run is, read from the command line's --grep (so the plain npx commands and the
// npm scripts are both recognised). No suite tag in --grep = 'all'. Used to label the reports.
// Workers don't get the CLI args, so the main process passes the answer on in TEST_SUITE.
export function activeTestSuite(argv: string[] = process.argv): TestSuiteName {
  const fromEnv = process.env.TEST_SUITE;
  if (fromEnv && fromEnv in config.testSuites) return fromEnv as TestSuiteName;
  const greps = argv.flatMap((arg, i) =>
    arg === '--grep' || arg === '-g' ? [argv[i + 1] ?? ''] : arg.startsWith('--grep=') ? [arg.slice(7)] : []);
  let suite: TestSuiteName = 'all';
  for (const name of ['smoke', 'sanity', 'regression'] as const) {
    if (greps.some(g => g.includes(config.testSuites[name].tag))) { suite = name; break; }
  }
  process.env.TEST_SUITE = suite;
  return suite;
}

// Page objects build URLs as `portalUrl + '/path'`. A trailing slash on a portal URL (the superadmin
// one had one on 2026-12-01) turns that into "//path", which breaks hard loads. Strip it here so the
// URLs above can be written either way.
config.customerPortalUrl = config.customerPortalUrl.replace(/\/+$/, '');
config.superadminPortalUrl = config.superadminPortalUrl.replace(/\/+$/, '');

export default config;
