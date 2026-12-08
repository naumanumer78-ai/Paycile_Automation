import { Page } from '@playwright/test';
import { DashboardPage } from '../client/dashboard/DashboardPage';
import config from '../../config';

// The account + customer a cross-portal spec works on, resolved at run time from the customer
// portal so the specs work for any client login (config.credentials).
export type CrossPortalTarget = {
  orgName: string;      // admin org to switch to
  accountId: number;    // the account (admin Customers / Account Setup), e.g. 36 = Commercial
  accountName: string;
  customerId: number;   // the logged-in customer in the admin portal, e.g. 6 = "Nauman"
  clientTitle: string;  // the customer portal's account-switcher title, e.g. "Commercial · TestCustomer@yopmail.com"
};

// Picks the login's first active Primary (own) account in an org the superadmin may use
// (Automation QA Org preferred, then Nauman Umer Property), from the customer portal's
// /accounts/by-customer. For TestCustomer@yopmail.com: Nauman Umer Property › Commercial › customer 6.
export async function resolveCrossPortalTarget(clientPage: Page): Promise<CrossPortalTarget> {
  const dashboard = new DashboardPage(clientPage);
  const accountsResponse = clientPage.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname.endsWith('/api/v1/accounts/by-customer'), { timeout: 60_000 });
  await dashboard.openDashboard();
  const accounts: any[] = (await (await accountsResponse).json()).data;

  const orgs = [config.superadminOrgs.writableOrg, config.superadminOrgs.readOnlyOrg];
  const candidates = accounts
    .filter(a => a.relationshipType === 'Primary' && a.status === 'Active' && orgs.includes(a.organizationName))
    .sort((a, b) => orgs.indexOf(a.organizationName) - orgs.indexOf(b.organizationName));

  await dashboard.selectAllAccounts();
  const titles = await dashboard.getAccountTitles();
  const email = config.credentials.validEmail.toLowerCase();
  for (const a of candidates) {
    // Own accounts are listed as "<account> · <login email>".
    const clientTitle = titles.find(t => t === a.accountName || (t.startsWith(`${a.accountName} · `) && t.toLowerCase().endsWith(email)));
    if (clientTitle) {
      const target = { orgName: a.organizationName, accountId: a.accountId, accountName: a.accountName, customerId: a.customerId, clientTitle };
      console.log(`Cross-portal target: ${target.orgName} › ${target.accountName} (account ${target.accountId}) › customer ${target.customerId} (client: "${clientTitle}")`);
      return target;
    }
  }
  throw new Error(`${config.credentials.validEmail} has no active Primary account in ${orgs.join(' / ')}`);
}
