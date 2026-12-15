import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { CustomersPage, money, day, words, pathOf } from '../../../Pages/superadmin/customers/CustomersPage';
import { CustomersLocators as L } from '../../../locators/superadmin/customers/CustomersLocators';
import config from '../../../config';

// Automated 2026-11-02 on Nauman Umer Property › Commercial (real customers and billing data).
// Every POST / PUT / PATCH / DELETE is answered by a mock (interceptWrites) - nothing here writes.
//   RICH     - contracts, charges, invoices and payments
//   RECEIPTS - receipts, saved payment methods and filled-in customer information
//   INACTIVE - the account's inactive customer
const ORG = config.superadminOrgs.readOnlyOrg;
const ACCOUNT = 'Commercial';
const RICH = 'Robert';
const RECEIPTS = 'Nauman';

async function openAccount(sharedPage: any) {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new CustomersPage(sharedPage);
  const customers = await page.openAccount(ACCOUNT);
  return { page, customers };
}

async function openCustomer(sharedPage: any, name = RICH) {
  const { page } = await openAccount(sharedPage);
  return { page, ...(await page.openCustomer(name)) };
}

test.afterEach(async ({ sharedPage }) => {
  await new CustomersPage(sharedPage).removeMocks();
});

const sortBy = <T>(xs: T[], key: (x: T) => string | number) => [...xs].sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0));

// ── Account picker ───────────────────────────────────────────────────────────

test('PSCU001 - Verify that Customers shows the title, breadcrumb, account picker and "Select an account" prompt', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new CustomersPage(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect(sharedPage.locator(L.breadcrumbNav)).toContainText(L.heading);
  await expect(page.picker()).toContainText(L.pickerHint);
  await expect(page.picker().getByPlaceholder(L.pickerSearchPlaceholder)).toBeVisible();
  await expect(page.workspace()).toContainText(L.noAccountSelected);
});

test('PSCU002 - Verify that the picker lists every container that has income accounts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new CustomersPage(sharedPage);
  await page.open();
  // Buttons are grouped under their parent, so compare without order.
  const names = (await page.pickerButtons().allInnerTexts()).map(t => t.trim());
  expect(names.sort()).toEqual(page.accounts.map(a => a.path.split(' › ').pop()!).sort());
});

test('PSCU003 - Verify that the picker search filters accounts and shows "No containers with income accounts found." for no match', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new CustomersPage(sharedPage);
  await page.open();
  const target = page.accounts[page.accounts.length - 1].path.split(' › ').pop()!;
  const search = page.picker().getByPlaceholder(L.pickerSearchPlaceholder);

  await search.fill(target.slice(0, 4));
  await expect(page.pickerButton(target)).toBeVisible();
  for (const t of (await page.pickerButtons().allInnerTexts()).map(s => s.trim())) expect(t.toLowerCase()).toContain(target.slice(0, 4).toLowerCase());

  await search.fill('zzzz-no-account');
  await expect(page.picker()).toContainText(L.pickerNoMatch);
  await expect(page.pickerButtons()).toHaveCount(0);
  await search.fill('');
});

test('PSCU004 - Verify that picking an account lists its customers (name, Inactive badge, email, code) from the API', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const { page, customers } = await openAccount(sharedPage);
  const account = page.account(ACCOUNT);
  await expect(page.workspace()).toContainText(account.path);
  await expect(page.workspaceButton(L.inviteButton)).toBeVisible();
  await expect(page.workspaceButton(L.changeAccountButton)).toBeVisible();
  await expect(page.workspace()).toContainText(L.customersSummary(customers.length));
  // The card button holds name, [Inactive] and email; the code sits beside it.
  expect(await page.cardTexts()).toEqual(customers.map(c => [c.displayName, ...(c.isActive ? [] : [L.inactiveBadge]), c.primaryEmail]));
  for (const c of customers.filter(c => c.customerCode)) await expect(page.workspace()).toContainText(c.customerCode!);
});

test('PSCU005 - Verify that customer search filters by name and by code, and shows "No customers match your search."', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, customers } = await openAccount(sharedPage);
  const search = page.workspace().getByPlaceholder(L.customerSearchPlaceholder);
  const rich = customers.find(c => c.displayName === RICH)!;

  await search.fill(RICH.slice(0, 3).toLowerCase());
  await expect(page.customerCard(RICH)).toBeVisible();
  const byName = customers.filter(c => c.displayName.toLowerCase().includes(RICH.slice(0, 3).toLowerCase()) || (c.customerCode ?? '').toLowerCase().includes(RICH.slice(0, 3).toLowerCase()));
  await expect(page.customerCards()).toHaveCount(byName.length);

  await search.fill(rich.customerCode!);
  await expect(page.customerCards()).toHaveCount(1);
  await expect(page.customerCard(RICH)).toBeVisible();

  await search.fill('zzzz-no-customer');
  await expect(page.workspace()).toContainText(L.noCustomerMatch);
  await search.fill('');
  await expect(page.customerCards()).toHaveCount(customers.length);
});

test('PSCU006 - Verify that "Change account" goes back to the "Select an account" prompt', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openAccount(sharedPage);
  await page.workspaceButton(L.changeAccountButton).click();
  await expect(page.workspace()).toContainText(L.noAccountSelected);
  await expect(page.customerCards()).toHaveCount(0);
});

// ── Invite ───────────────────────────────────────────────────────────────────

test('PSCU007 - Verify that "Invite customer" opens a modal naming the account, with Email, hint, Cancel and Send invitation', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openAccount(sharedPage);
  await page.workspaceButton(L.inviteButton).click();
  const m = page.modal();
  await expect(m.locator('.modal-title')).toHaveText(L.inviteTitle);
  await expect(m).toContainText(page.account(ACCOUNT).path);
  await expect(m.locator(L.inviteEmail)).toHaveAttribute('placeholder', L.inviteEmailPlaceholder);
  await expect(m).toContainText(L.inviteHint);
  await expect(m.getByRole('button', { name: L.sendInvitationButton })).toBeEnabled();
  await m.getByRole('button', { name: 'Cancel' }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
});

test('PSCU008 - Verify that an empty or invalid invite email is rejected and nothing is sent', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openAccount(sharedPage);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.inviteButton).click();
  const m = page.modal();
  const send = m.getByRole('button', { name: L.sendInvitationButton });

  await send.click();
  await expect(m.getByText(L.emailRequiredError)).toBeVisible();
  await m.locator(L.inviteEmail).fill('not-an-email');
  await send.click();
  await expect(m.getByText(L.emailInvalidError)).toBeVisible();
  await expect(m).toBeVisible();
  expect(writes).toHaveLength(0);
  await m.getByRole('button', { name: 'Cancel' }).click();
});

test('PSCU009 - Verify that Send invitation posts the email and account and shows "Invitation sent to <email>." (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page } = await openAccount(sharedPage);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.inviteButton).click();
  const email = 'automation.invite@yopmail.com';
  await page.modal().locator(L.inviteEmail).fill(email);
  await page.modal().getByRole('button', { name: L.sendInvitationButton }).click();

  await page.verifyToastContains(L.invitedToast(email));
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(/\/api\/v1\/customer-invites$/);
  expect(writes[0].postDataJSON()).toEqual({ email, accountId: page.account(ACCOUNT).accountId });
});

const PENDING = { customerInviteId: 999, email: 'pending.automation@yopmail.com', status: 'Sent', expiresUtc: '2026-11-09T12:00:00Z', createdUtc: '2026-11-02T12:00:00Z' };

test('PSCU010 - Verify that pending invitations are listed under "Invited awaiting acceptance" with expiry and Decline (mocked list)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new CustomersPage(sharedPage);
  await page.open();
  await page.mockPendingInvites([{ ...PENDING, accountId: page.account(ACCOUNT).accountId, accountName: ACCOUNT }]);
  await page.pickAccount(ACCOUNT);

  await expect(page.workspace()).toContainText(L.pendingHeading);
  await expect(page.workspace()).toContainText(PENDING.email);
  await expect(page.workspace()).toContainText(L.pendingBadge);
  await expect(page.workspace()).toContainText(`expires ${day(PENDING.expiresUtc)}`);
  await expect(page.workspace()).toContainText(L.pendingHint);
  await expect(page.workspaceButton(L.declineButton)).toBeVisible();
});

test('PSCU011 - Verify that Decline confirms and posts /customer-invites/{id}/decline (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await new SuperAdminDashboardPage(sharedPage).switchToOrganization(ORG);
  const page = new CustomersPage(sharedPage);
  await page.open();
  await page.mockPendingInvites([{ ...PENDING, accountId: page.account(ACCOUNT).accountId, accountName: ACCOUNT }]);
  await page.pickAccount(ACCOUNT);
  const writes = await page.interceptWrites();

  await page.workspaceButton(L.declineButton).click();
  await expect(page.modal()).toContainText(L.declineTitle);
  await expect(page.modal()).toContainText(L.declineText(PENDING.email));
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  expect(writes).toHaveLength(0);

  await page.workspaceButton(L.declineButton).click();
  await page.modal().getByRole('button', { name: L.declineButton }).click();
  await page.verifyToastContains(L.declinedToast(PENDING.email));
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/customer-invites/${PENDING.customerInviteId}/decline$`));
});

// ── Customer header ──────────────────────────────────────────────────────────

test('PSCU012 - Verify that opening a customer shows name, email · account · code, the 7 tabs and the header actions', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, customer } = await openCustomer(sharedPage);
  await expect(page.workspace()).toContainText(`${customer.primaryEmail} · ${ACCOUNT} · ${customer.customerCode}`);
  expect((await page.workspace().getByRole('tab').allInnerTexts()).map(t => t.trim())).toEqual(L.tabs);
  await expect(page.workspace().getByRole('tab', { name: 'Contracts' })).toHaveAttribute('aria-selected', 'true');
  // Since 2026-12-01 "Reactivate sign-in" only shows for a customer whose sign-in was deactivated.
  if (customer.isSignInDeactivated) {
    await expect(page.workspaceButton(L.reactivateSignInButton)).toHaveAttribute('title', L.reactivateSignInTitle);
  } else {
    await expect(page.workspaceButton(L.reactivateSignInButton)).toHaveCount(0);
  }
  await expect(page.workspaceButton(L.deactivateButton)).toHaveAttribute('title', L.deactivateTitle);
  await expect(page.workspaceButton(L.changeCustomerButton)).toBeVisible();
});

test('PSCU013 - Verify that an inactive customer shows the Inactive badge and Activate instead of Deactivate', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, customers } = await openAccount(sharedPage);
  const inactive = customers.find(c => !c.isActive);
  test.skip(!inactive, 'No inactive customer on this account');
  await page.openCustomer(inactive!.displayName);
  await expect(page.workspace().getByText(L.inactiveBadge, { exact: true }).first()).toBeVisible();
  await expect(page.workspaceButton(L.activateButton)).toHaveAttribute('title', L.activateTitle);
  await expect(page.workspaceButton(L.deactivateButton)).toHaveCount(0);
});

test('PSCU014 - Verify that Deactivate asks for confirmation, and Cancel sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openCustomer(sharedPage);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.deactivateButton).click();
  await expect(page.modal()).toContainText(L.deactivateModalTitle);
  await expect(page.modal()).toContainText(L.deactivateModalText(RICH));
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  await expect(sharedPage.locator(L.modal)).toHaveCount(0);
  expect(writes).toHaveLength(0);
});

test('PSCU015 - Verify that confirming Deactivate sends isActive=false and switches the header to Inactive / Activate (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, customer } = await openCustomer(sharedPage);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.deactivateButton).click();
  await page.modal().getByRole('button', { name: L.deactivateButton }).click();

  await page.verifyToastContains(L.deactivatedToast(RICH));
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PATCH');
  expect(pathOf(writes[0])).toMatch(new RegExp(`/customers/${customer.customerId}/isActive\\?isActive=false$`));
  await expect(page.workspaceButton(L.activateButton)).toBeVisible();
});

test('PSCU016 - Verify that Activate on an inactive customer sends isActive=true and shows "<name> is active again." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, customers } = await openAccount(sharedPage);
  const inactive = customers.find(c => !c.isActive);
  test.skip(!inactive, 'No inactive customer on this account');
  await page.openCustomer(inactive!.displayName);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.activateButton).click();

  await page.verifyToastContains(L.activatedToast(inactive!.displayName));
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PATCH');
  expect(pathOf(writes[0])).toMatch(new RegExp(`/customers/${inactive!.customerId}/isActive\\?isActive=true$`));
  await expect(page.workspaceButton(L.deactivateButton)).toBeVisible();
});

// Since 2026-12-01 the button only shows for a sign-in-deactivated customer, so the account's
// customer list is patched to mark the test customer that way (the write itself is mocked).
test('PSCU017 - Verify that Reactivate sign-in posts /customers/{id}/reactivate-sign-in (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  await sharedPage.route('**/customers/by-account/**', async (route: any) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    const body = await response.json();
    for (const c of body.data ?? []) if (c.displayName === RICH) c.isSignInDeactivated = true;
    await route.fulfill({ response, json: body });
  });
  const { page, customer } = await openCustomer(sharedPage);
  expect(customer.isSignInDeactivated).toBe(true);
  await expect(page.workspaceButton(L.reactivateSignInButton)).toHaveAttribute('title', L.reactivateSignInTitle);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.reactivateSignInButton).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/customers/${customer.customerId}/reactivate-sign-in$`));
});

test('PSCU018 - Verify that "Change customer" returns to the account\'s customer list', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openCustomer(sharedPage);
  await page.workspaceButton(L.changeCustomerButton).click();
  await expect(page.customerCard(RICH)).toBeVisible();
  await expect(page.workspace().getByRole('tab')).toHaveCount(0);
});

// ── Contracts tab ────────────────────────────────────────────────────────────

const lineTotal = (lines: any[]) => lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);

test('PSCU019 - Verify that the Contracts tab lists the customer\'s contracts from the API', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  await expect(page.pane()).toContainText(L.contractsIntro);
  expect(await page.headers()).toEqual(L.contractColumns);
  expect((await page.rowCells()).map(c => c.slice(1, 9))).toEqual(contracts.map(c => [
    c.name, c.accountName, c.code || L.emptyValue, L.relationships[c.relationshipType], L.billingFrequencies[c.billingFrequency],
    String(c.lines.length), money(lineTotal(c.lines)), L.contractStatuses[c.status],
  ]));
});

test('PSCU020 - Verify that a contract row menu offers Edit contract, View Document and Unlink contract', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  expect(await page.openRowMenu(page.rows().first())).toEqual(L.contractMenu);
  await sharedPage.keyboard.press('Escape');
});

test('PSCU021 - Verify that expanding a contract shows its lines (with Accrue Now) and documents', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  const c = contracts[0];
  await page.expand(page.rows().first());

  const lines = page.pane().locator('table table').first();
  await expect(lines).toBeVisible();
  expect((await lines.locator('thead th').allInnerTexts()).map(t => t.trim())).toEqual(L.contractLineColumns);
  const rows = lines.locator('tbody tr');
  await expect(rows).toHaveCount(c.lines.length);
  for (const [i, l] of c.lines.entries()) {
    const cells = (await rows.nth(i).locator('td').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim());
    expect(cells.slice(0, 7)).toEqual([l.serviceDisplayName, l.description ?? L.emptyValue, l.unitOfMeasure ?? L.emptyValue, String(l.quantity), money(l.unitPrice), money(l.unitPrice * l.quantity), l.isActive ? 'Active' : 'Inactive']);
  }
  await expect(rows.getByText(L.accrueNowButton)).toHaveCount(c.lines.length);
});

// Accrue Now is an item in each line's menu; it is disabled until the line's next accrual is due.
test('PSCU022 - Verify that Accrue Now is disabled for a line whose next accrual is still in the future', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  const i = contracts[0].lines.findIndex((l: any) => l.nextAccrualDueUtc && new Date(l.nextAccrualDueUtc) > new Date());
  test.skip(i < 0, 'No line with a future accrual');
  await page.expand(page.rows().first());
  const line = page.pane().locator('table table').first().locator('tbody tr').nth(i);
  await expect(line).toContainText(new Date(contracts[0].lines[i].nextAccrualDueUtc).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }));
  await line.locator('td:last-child button').first().click();
  await expect(sharedPage.locator(L.openMenuItem, { hasText: L.accrueNowButton })).toBeDisabled();
  await sharedPage.keyboard.press('Escape');
});

test('PSCU023 - Verify that contract search filters by name', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  await page.pane().getByPlaceholder(L.contractSearchPlaceholder).fill(contracts[0].name.slice(0, 4));
  await expect(page.rowWith(contracts[0].name)).toBeVisible();
});

// Known bug (found 2026-11-02): a no-match search shows the "no contracts" empty state and
// removes the search box, so the search can't be cleared without leaving the tab.
test('PSCU024 - Verify that a contract search with no match keeps the search box so it can be cleared', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: no-match search hides the search box and shows "No contracts linked to this customer yet."');
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  await page.pane().getByPlaceholder(L.contractSearchPlaceholder).fill('zzzz-no-contract');
  await sharedPage.waitForTimeout(2000);
  await expect(page.pane().getByPlaceholder(L.contractSearchPlaceholder)).toBeVisible({ timeout: 5000 });
  await expect(page.pane()).not.toContainText(L.noContracts);
});

test('PSCU025 - Verify that Edit contract opens the 4-step editor prefilled, with the account locked, and Back returns', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  const c = contracts[0];
  await page.rowAction(page.rows().first(), 'Edit contract');

  await expect(page.pane()).toContainText('Edit Contract');
  for (const s of L.wizardSteps) await expect(page.pane()).toContainText(s);
  await expect(page.pane()).toContainText(L.accountLockedHint);
  await expect(page.pane().locator('input[formcontrolname=name]')).toHaveValue(c.name);
  await expect(page.pane().locator('select[formcontrolname=status] option:checked')).toHaveText(L.contractStatuses[c.status]);
  expect((await page.pane().locator('select[formcontrolname=status] option').allInnerTexts()).map(t => t.trim())).toEqual(['Draft', 'Active', 'Suspended', 'Terminated']);
  await expect(page.pane().locator('select[formcontrolname=billingFrequency] option:checked')).toHaveText(L.billingFrequencies[c.billingFrequency]);

  await page.workspaceButton(L.backToContracts).click();
  await expect(page.rows()).toHaveCount(contracts.length);
});

test('PSCU026 - Verify that View Document opens the contract\'s Documents panel with Upload disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  await page.rowAction(page.rows().first(), 'View Document');
  await expect(page.pane()).toContainText('Documents');
  await expect(page.pane()).toContainText(contracts[0].name);
  await expect(page.pane()).toContainText(L.docsHint);
  await expect(page.pane().getByRole('button', { name: /Upload/ })).toBeDisabled();
  await page.workspaceButton(L.backToContracts).click();
  await expect(page.rows()).toHaveCount(contracts.length);
});

// Known bug (found 2026-11-02): Unlink sends DELETE immediately - no confirmation, unlike
// Void invoice / Refund & reverse / Remove payment method.
test('PSCU027 - Verify that Unlink contract asks for confirmation before unlinking', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: Unlink contract sends DELETE /contracts/{id}/customers/{linkId} with no confirmation');
  const { page, contracts } = await openCustomer(sharedPage);
  test.skip(!contracts.length, 'Customer has no contracts');
  const writes = await page.interceptWrites();
  await page.rowAction(page.rows().first(), 'Unlink contract');
  await sharedPage.waitForTimeout(1500);
  expect(writes, `sent ${writes.map(w => `${w.method()} ${pathOf(w)}`).join(', ')}`).toHaveLength(0);
  await expect(page.modal()).toBeVisible({ timeout: 3000 });
});

test('PSCU028 - Verify that the Contract Templates panel lists the account\'s organization-defined contracts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // The account's contracts load with the customer, not with the panel.
  const { page } = await openAccount(sharedPage);
  const templates = page.json('/contracts?page=');
  await page.openCustomer(RICH);
  const data = await templates;
  await page.workspaceButton(L.contractTemplatesButton).click();
  await expect(page.pane()).toContainText(L.templatesHint(RICH));
  for (const t of data.items.filter((t: any) => t.isOrgDefined)) await expect(page.pane()).toContainText(t.name);
  await page.workspaceButton(L.backToContracts).click();
  await expect(page.pane()).toContainText(L.contractsIntro);
});

test('PSCU029 - Verify that New Contract step 1 shows the fields and requires Name and Effective From', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openCustomer(sharedPage);
  await page.workspaceButton(L.newContractButton).click();
  const pane = page.pane();
  for (const s of L.wizardSteps) await expect(pane).toContainText(s);
  await expect(pane.locator('#contractName')).toHaveAttribute('maxlength', '200');
  await expect(pane.locator('#contractCode')).toHaveAttribute('maxlength', '50');
  expect((await pane.locator('#contractStatus option').allInnerTexts()).map(t => t.trim())).toEqual(['Draft', 'Active']);
  expect((await pane.locator('#contractBillingFrequency option').allInnerTexts()).map(t => t.trim())).toEqual(L.billingFrequencies);
  const today = new Date().toLocaleDateString('en-CA');
  await expect(pane.locator('#contractEffectiveFrom')).toHaveAttribute('min', today);

  await pane.getByRole('button', { name: /Next: Contract Lines/ }).click();
  await expect(pane).toContainText(L.nameRequired);
  await expect(pane).toContainText(L.effectiveFromRequired);
  await page.workspaceButton(L.backToContracts).click();
});

test('PSCU030 - Verify that New Contract step 2 needs at least one line, and Back keeps step 1 values', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openCustomer(sharedPage);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.newContractButton).click();
  const pane = page.pane();
  await pane.locator('#contractName').fill('Automation Contract');
  await pane.locator('#contractEffectiveFrom').fill(new Date().toLocaleDateString('en-CA'));
  await pane.getByRole('button', { name: /Next: Contract Lines/ }).click();

  await expect(pane).toContainText('Automation Contract');
  await expect(pane).toContainText('Draft · Monthly');
  await expect(pane).toContainText(L.noLinesYet);
  await pane.getByRole('button', { name: /Next: Documents/ }).click();
  await expect(pane).toContainText(L.addLineFirst);

  await pane.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(pane.locator('#contractName')).toHaveValue('Automation Contract');
  expect(writes).toHaveLength(0);
  await page.workspaceButton(L.backToContracts).click();
});

// ── Charges tab ──────────────────────────────────────────────────────────────

async function openCharges(sharedPage: any) {
  const ctx = await openCustomer(sharedPage);
  const charges: any[] = await ctx.page.openTab('Charges', `/charges?CustomerId=${ctx.customer.customerId}`);
  test.skip(!charges.length, 'Customer has no charges');
  return { ...ctx, charges };
}

test('PSCU031 - Verify that the Charges tab lists the customer\'s charges from the API', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, charges } = await openCharges(sharedPage);
  expect(await page.headers()).toEqual(L.chargeColumns);
  // Since 2026-12-01 the tab is paged (10 per page, "Showing 1 to 10 of N charges") and sorted by
  // ID, newest first, so page 1 holds the API's 10 highest charge IDs.
  await expect(page.pane().getByText(new RegExp(`Showing 1 to ${Math.min(10, charges.length)} of ${charges.length} charges`))).toBeVisible();
  const rows = (await page.rowCells()).map(c => c.slice(0, 9));
  const firstPage = sortBy(charges, c => -c.chargeId).slice(0, 10);
  expect(rows).toEqual(firstPage.map(c => [
    String(c.chargeId), day(c.chargeDateUtc), c.accountServiceDisplayName, c.description, String(c.quantity),
    money(c.unitPrice), money(c.totalAmount), words(c.status), words(c.paymentStatus),
  ]));
});

test('PSCU032 - Verify that charge menus offer Reverse for unpaid charges and Refund & reverse for paid ones', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, charges } = await openCharges(sharedPage);
  const unpaid = charges.find(c => c.paymentStatus === 'Unpaid');
  const paid = charges.find(c => c.paymentStatus === 'Paid');
  if (unpaid) { expect(await page.openRowMenu(page.rowWith(String(unpaid.chargeId)))).toEqual(L.unpaidChargeMenu); await sharedPage.keyboard.press('Escape'); }
  if (paid) { expect(await page.openRowMenu(page.rowWith(String(paid.chargeId)))).toEqual(L.paidChargeMenu); await sharedPage.keyboard.press('Escape'); }
});

test('PSCU033 - Verify that New Charge lists the billable services and requires a service', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, customer } = await openCustomer(sharedPage);
  const services = page.json('/charges/billable-services/');
  await page.openTab('Charges', `/charges?CustomerId=${customer.customerId}`);
  const billable = await services;
  await page.workspaceButton(L.newChargeButton).click();
  const pane = page.pane();

  expect((await pane.locator('select[formcontrolname=accountServiceId] option').allInnerTexts()).map(t => t.trim()))
    .toEqual([L.servicePlaceholder, ...billable.map((s: any) => `${s.incomeAccountName} — ${s.serviceDisplayName}`)]);
  await expect(pane.locator('input[formcontrolname=quantity]')).toHaveValue('1');
  await pane.getByRole('button', { name: L.createChargeButton }).click();
  await expect(pane).toContainText(L.serviceRequired);
  await pane.getByRole('button', { name: 'Cancel' }).click();
});

test('PSCU034 - Verify that Create Charge posts the charge and shows "Charge created." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, customer } = await openCustomer(sharedPage);
  const services = page.json('/charges/billable-services/');
  await page.openTab('Charges', `/charges?CustomerId=${customer.customerId}`);
  const service = (await services)[0];
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.newChargeButton).click();
  const pane = page.pane();

  await pane.locator('select[formcontrolname=accountServiceId]').selectOption({ index: 1 });
  await pane.locator('input[formcontrolname=quantity]').fill('2');
  await pane.locator('input[formcontrolname=unitPrice]').fill('12.5');
  await pane.locator('input[type=date]').fill('2026-11-02');
  await pane.locator('textarea').fill('Automation charge (mocked)');
  await pane.getByRole('button', { name: L.createChargeButton }).click();

  await page.verifyToastContains(L.chargeCreatedToast);
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(/\/api\/v1\/charges$/);
  expect(writes[0].postDataJSON()).toEqual({
    accountServiceId: service.accountServiceId, customerId: customer.customerId, quantity: 2, unitPrice: 12.5,
    description: 'Automation charge (mocked)', chargeDateUtc: '2026-11-02T00:00:00.000Z',
  });
});

test('PSCU035 - Verify that New Credit requires a positive amount and a reason', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openCharges(sharedPage);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.newCreditButton).click();
  const pane = page.pane();
  await pane.getByRole('button', { name: L.createCreditButton }).click();
  await expect(pane).toContainText(L.creditAmountError);
  await expect(pane).toContainText(L.creditReasonError);
  await pane.locator('input[formcontrolname=amount]').fill('-5');
  await pane.getByRole('button', { name: L.createCreditButton }).click();
  await expect(pane).toContainText(L.creditAmountError);
  expect(writes).toHaveLength(0);
  await pane.getByRole('button', { name: 'Cancel' }).click();
});

test('PSCU036 - Verify that Create Credit posts /charges/adjustment and shows "Adjustment charge created." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, customer } = await openCharges(sharedPage);
  const writes = await page.interceptWrites();
  await page.workspaceButton(L.newCreditButton).click();
  const pane = page.pane();
  await pane.locator('input[formcontrolname=amount]').fill('15');
  await pane.locator('textarea').fill('Automation credit (mocked)');
  await pane.getByRole('button', { name: L.createCreditButton }).click();

  await page.verifyToastContains(L.creditCreatedToast);
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(/\/api\/v1\/charges\/adjustment$/);
  expect(writes[0].postDataJSON()).toEqual({ accountId: page.account(ACCOUNT).accountId, customerId: customer.customerId, amount: 15, description: 'Automation credit (mocked)', chargeDateUtc: null });
});

// Known bug (found 2026-11-02): Reverse charge posts immediately - no confirmation, while
// "Refund & reverse charge" asks ("This cannot be undone.").
test('PSCU037 - Verify that Reverse charge asks for confirmation before reversing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: Reverse charge sends POST /charges/{id}/reverse with no confirmation');
  const { page, charges } = await openCharges(sharedPage);
  const unpaid = charges.find(c => c.paymentStatus === 'Unpaid');
  test.skip(!unpaid, 'No unpaid charge');
  const writes = await page.interceptWrites();
  await page.rowAction(page.rowWith(String(unpaid!.chargeId)), 'Reverse charge');
  await sharedPage.waitForTimeout(1500);
  expect(writes, `sent ${writes.map(w => `${w.method()} ${pathOf(w)}`).join(', ')}`).toHaveLength(0);
  await expect(page.modal()).toBeVisible({ timeout: 3000 });
});

test('PSCU038 - Verify that Record adjustment shows type, direction hint, and requires amount and reason', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, charges } = await openCharges(sharedPage);
  const charge = charges[0];
  const writes = await page.interceptWrites();
  await page.rowAction(page.rowWith(String(charge.chargeId)), 'Record adjustment');
  const m = page.modal();

  await expect(m.locator('.modal-title')).toHaveText(L.adjustmentTitle(charge.chargeId));
  expect((await m.locator('select[formcontrolname=adjustmentType] option').allInnerTexts()).map(t => t.trim())).toEqual(L.adjustmentTypes);
  await expect(m).toContainText(L.adjustmentReduceHint);
  await m.locator('label[for=chargeAdjDirIncrease]').click();
  await expect(m).toContainText(L.adjustmentIncreaseHint);
  await m.getByRole('button', { name: 'Record Adjustment' }).click();
  await expect(m).toContainText(L.adjustmentAmountError);
  await expect(m).toContainText(L.adjustmentReasonError);
  expect(writes).toHaveLength(0);
  await m.getByRole('button', { name: 'Cancel' }).click();
});

test('PSCU039 - Verify that Record Adjustment posts to /charges/{id}/adjustments and shows "Adjustment recorded." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, charges } = await openCharges(sharedPage);
  const charge = charges[0];
  const writes = await page.interceptWrites();
  await page.rowAction(page.rowWith(String(charge.chargeId)), 'Record adjustment');
  const m = page.modal();
  await m.locator('select[formcontrolname=adjustmentType]').selectOption({ label: 'Correction' });
  await m.locator('input[formcontrolname=amount]').fill('5');
  await m.locator('textarea').fill('Automation adjustment (mocked)');
  await m.getByRole('button', { name: 'Record Adjustment' }).click();

  // "Reduce" (the default) is sent as a negative amount.
  await page.verifyToastContains(L.adjustmentToast);
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/charges/${charge.chargeId}/adjustments$`));
  expect(writes[0].postDataJSON()).toEqual({ adjustmentType: 'Correction', amount: -5, reason: 'Automation adjustment (mocked)' });

  await page.rowAction(page.rowWith(String(charge.chargeId)), 'Record adjustment');
  await m.locator('label[for=chargeAdjDirIncrease]').click();
  await m.locator('input[formcontrolname=amount]').fill('5');
  await m.locator('textarea').fill('Automation adjustment (mocked)');
  await m.getByRole('button', { name: 'Record Adjustment' }).click();
  await expect.poll(() => writes.length).toBe(2);
  expect(writes[1].postDataJSON()).toMatchObject({ amount: 5 });
});

test('PSCU040 - Verify that Refund & reverse charge confirms with the paid amount, and Cancel sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, charges } = await openCharges(sharedPage);
  const paid = charges.find(c => c.paymentStatus === 'Paid');
  test.skip(!paid, 'No paid charge');
  const writes = await page.interceptWrites();
  await page.rowAction(page.rowWith(String(paid!.chargeId)), 'Refund & reverse charge');
  await expect(page.modal()).toContainText(L.refundReverseTitle);
  await expect(page.modal()).toContainText(L.refundReverseText(money(paid!.amountPaid)));
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  expect(writes).toHaveLength(0);
});

test('PSCU041 - Verify that confirming Refund & reverse posts /charges/{id}/refund-and-reverse (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, charges } = await openCharges(sharedPage);
  const paid = charges.find(c => c.paymentStatus === 'Paid');
  test.skip(!paid, 'No paid charge');
  const writes = await page.interceptWrites();
  await page.rowAction(page.rowWith(String(paid!.chargeId)), 'Refund & reverse charge');
  await page.modal().getByRole('button', { name: 'Refund & Reverse' }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].method()).toBe('POST');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/charges/${paid!.chargeId}/refund-and-reverse$`));
});

test('PSCU042 - Verify that "Go to invoice" opens the Invoices tab with the charge\'s invoice expanded', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, charges } = await openCharges(sharedPage);
  const charge = charges.find(c => c.invoiceId)!;
  await page.rowAction(page.rowWith(String(charge.chargeId)), 'Go to invoice');
  await expect(page.workspace().getByRole('tab', { name: 'Invoices' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.pane().locator('table table').first()).toContainText(charge.description);
});

// ── Invoices tab ─────────────────────────────────────────────────────────────

async function openInvoices(sharedPage: any) {
  const ctx = await openCustomer(sharedPage);
  const invoices: any[] = await ctx.page.openTab('Invoices', `/invoices?CustomerId=${ctx.customer.customerId}`);
  test.skip(!invoices.length, 'Customer has no invoices');
  return { ...ctx, invoices };
}

test('PSCU043 - Verify that the Invoices tab lists the customer\'s invoices from the API', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  expect(await page.headers()).toEqual(L.invoiceColumns);
  const rows = (await page.rowCells()).map(c => c.slice(1, 8));
  expect(sortBy(rows, r => r[0])).toEqual(sortBy(invoices.map(i => [
    i.invoiceNumber, day(i.invoiceDateUtc), day(i.dueDateUtc), money(i.subtotal), money(i.amountPaid), words(i.status), words(i.paymentStatus),
  ]), r => r[0]));
});

// Since 2026-12-15 "Void invoice" is offered only while no payment has been applied (Unpaid); a
// Partially Paid or Paid invoice can't be voided from the menu.
test('PSCU044 - Verify that invoice menus depend on payment status (Record payment unless paid, View payments once paid, Void only while unpaid)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  for (const status of ['Unpaid', 'PartiallyPaid', 'Paid']) {
    const inv = invoices.find(i => i.paymentStatus === status);
    if (!inv) continue;
    const expected = ['Download PDF', 'Email invoice', ...(status !== 'Paid' ? ['Record payment'] : []), ...(status !== 'Unpaid' ? ['View payments'] : []), ...(status === 'Unpaid' ? ['Void invoice'] : [])];
    expect(await page.openRowMenu(page.rowWith(inv.invoiceNumber)), status).toEqual(expected);
    await sharedPage.keyboard.press('Escape');
  }
});

test('PSCU045 - Verify that Generate Invoice is disabled with no pending charges, and Drafts shows the empty state', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, customer } = await openCustomer(sharedPage);
  const pending = page.json(`/charges?CustomerId=${customer.customerId}&Status=Pending`);
  await page.openTab('Invoices', `/invoices?CustomerId=${customer.customerId}`);
  test.skip((await pending).length > 0, 'Customer has pending charges');
  await expect(page.workspaceButton(L.generateInvoiceButton)).toBeDisabled();
  await page.workspaceButton(L.draftsButton).click();
  await expect(page.pane()).toContainText(L.noDrafts);
});

test('PSCU046 - Verify that expanding an invoice lists its charges and total', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  const inv = invoices[0];
  await page.expand(page.rowWith(inv.invoiceNumber));
  const nested = page.pane().locator('table table').first();
  await expect(nested.locator('tbody tr').filter({ hasText: '$' })).toHaveCount(inv.charges.length);
  for (const c of inv.charges) await expect(nested).toContainText(c.description);
  await expect(page.pane()).toContainText(`Invoice Total${money(inv.subtotal)}`);
});

test('PSCU047 - Verify that Download PDF downloads Invoice-<number>.pdf', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  const download = sharedPage.waitForEvent('download');
  await page.rowAction(page.rowWith(invoices[0].invoiceNumber), 'Download PDF');
  expect((await download).suggestedFilename()).toBe(`Invoice-${invoices[0].invoiceNumber}.pdf`);
});

test('PSCU048 - Verify that Email invoice posts /invoices/{id}/send and shows "Invoice emailed to customer." (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  const writes = await page.interceptWrites();
  await page.rowAction(page.rowWith(invoices[0].invoiceNumber), 'Email invoice');
  await page.verifyToastContains(L.invoiceEmailedToast);
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/invoices/${invoices[0].invoiceId}/send$`));
});

test('PSCU049 - Verify that Void invoice confirms, Cancel sends nothing, and Void Invoice sends PATCH /void (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  // Only an Unpaid invoice offers Void (PSCU044).
  const inv = invoices.find(i => i.paymentStatus === 'Unpaid');
  test.skip(!inv, 'No unpaid invoice to void');
  const writes = await page.interceptWrites();
  await page.rowAction(page.rowWith(inv!.invoiceNumber), 'Void invoice');
  await expect(page.modal()).toContainText(L.voidTitle);
  await expect(page.modal()).toContainText(L.voidText(inv!.invoiceNumber));
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  expect(writes).toHaveLength(0);

  await page.rowAction(page.rowWith(inv!.invoiceNumber), 'Void invoice');
  await page.modal().getByRole('button', { name: L.voidTitle }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].method()).toBe('PATCH');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/invoices/${inv!.invoiceId}/void$`));
});

test('PSCU050 - Verify that Record payment opens "Pay Invoice" with the invoice lines, totals and the balance prefilled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  const inv = invoices.find(i => i.paymentStatus !== 'Paid');
  test.skip(!inv, 'No unpaid invoice');
  await page.rowAction(page.rowWith(inv!.invoiceNumber), 'Record payment');
  const m = page.modal();
  await expect(m.locator('.modal-title')).toHaveText(L.payInvoiceTitle);
  for (const s of L.paySteps) await expect(m).toContainText(s);
  await expect(m).toContainText(`Invoice ${inv!.invoiceNumber}`);
  await expect(m).toContainText(`Due ${day(inv!.dueDateUtc)}`);
  for (const c of inv!.charges) await expect(m).toContainText(c.description);
  await expect(m).toContainText(`Invoice Total${money(inv!.subtotal)}`);
  await expect(m).toContainText(`Outstanding Balance${money(inv!.balanceDue)}`);
  await expect(m.locator('input[formcontrolname=amount]')).toHaveValue(String(inv!.balanceDue));
  await m.getByRole('button', { name: 'Cancel' }).click();
});

test('PSCU051 - Verify that Pay Invoice rejects an empty amount and step 2 offers Manual (test) and Card / ACH', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  const inv = invoices.find(i => i.paymentStatus !== 'Paid');
  test.skip(!inv, 'No unpaid invoice');
  const writes = await page.interceptWrites();
  await page.rowAction(page.rowWith(inv!.invoiceNumber), 'Record payment');
  const m = page.modal();
  await m.locator('input[formcontrolname=amount]').fill('');
  await m.getByRole('button', { name: L.continueToPaymentMethod }).click();
  await expect(m).toContainText(L.payAmountError);

  await m.locator('input[formcontrolname=amount]').fill('1');
  await m.getByRole('button', { name: L.continueToPaymentMethod }).click();
  for (const o of L.paymentOptions) await expect(m).toContainText(o);
  await expect(m).toContainText(L.platformFeesHeading);
  expect(writes).toHaveLength(0);
  // Not Escape: the card form's iframe can hold the focus, leaving the dialog open for the next test.
  await m.locator('.btn-close').click();
  await expect(sharedPage.locator('.modal.show')).toHaveCount(0);
});

test('PSCU052 - Verify that View payments opens Payments filtered to the invoice, and Clear filter removes it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, invoices } = await openInvoices(sharedPage);
  const inv = invoices.find(i => i.paymentStatus !== 'Unpaid');
  test.skip(!inv, 'No paid invoice');
  // The tabs are paged since 2026-12-01, so the invoice may not be on page 1: search for it first.
  const search = page.pane().getByPlaceholder(/^Search/);
  if (await search.count()) {
    await search.fill(inv!.invoiceNumber);
    await sharedPage.waitForTimeout(1500);
  }
  await page.rowAction(page.rowWith(inv!.invoiceNumber), 'View payments');
  await expect(page.workspace().getByRole('tab', { name: 'Payments' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.pane()).toContainText(L.paymentsForInvoice(inv!.invoiceNumber));
  const filtered = await page.rows().count();
  await page.workspaceButton(L.clearFilter).click();
  await expect(page.pane()).not.toContainText(L.paymentsForInvoice(inv!.invoiceNumber));
  expect(await page.rows().count()).toBeGreaterThanOrEqual(filtered);
});

// ── Payments tab ─────────────────────────────────────────────────────────────

async function openPayments(sharedPage: any) {
  const ctx = await openCustomer(sharedPage);
  const payments: any[] = await ctx.page.openTab('Payments', `/payments?CustomerId=${ctx.customer.customerId}`);
  test.skip(!payments.length, 'Customer has no payments');
  return { ...ctx, payments };
}

test('PSCU053 - Verify that the Payments tab lists the customer\'s payments from the API', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, payments } = await openPayments(sharedPage);
  expect(await page.headers()).toEqual(L.paymentColumns);
  const rows = (await page.rowCells()).map(c => c.slice(1, 8));
  expect(sortBy(rows, r => r.join())).toEqual(sortBy(payments.map(p => [
    day(p.paymentDateUtc), p.referenceNumber ?? L.emptyValue, p.source, money(p.amount), money(p.allocatedAmount), money(p.unallocatedAmount), words(p.status),
  ]), r => r.join()));
});

test('PSCU054 - Verify that payment menus offer Refund unapplied credit only when there is unallocated money', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, payments } = await openPayments(sharedPage);
  for (const [i, p] of payments.entries()) {
    const items = await page.openRowMenu(page.rows().nth(i));
    await sharedPage.keyboard.press('Escape');
    expect(items, p.referenceNumber).toEqual(['Download receipt', 'Email receipt', ...(p.unallocatedAmount > 0 ? ['Refund unapplied credit'] : []), 'Refund entire payment']);
  }
});

test('PSCU055 - Verify that expanding a payment lists its allocations', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, payments } = await openPayments(sharedPage);
  const p = payments[0];
  await page.expand(page.rows().first());
  const nested = page.pane().locator('table table').first();
  expect((await nested.locator('thead th').allInnerTexts()).map(t => t.trim())).toEqual(L.allocationColumns);
  await expect(nested.locator('tbody tr')).toHaveCount(p.allocations.length);
});

test('PSCU056 - Verify that Download receipt downloads Receipt-<number>.pdf', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPayments(sharedPage);
  const download = sharedPage.waitForEvent('download');
  await page.rowAction(page.rows().first(), 'Download receipt');
  expect((await download).suggestedFilename()).toMatch(/^Receipt-\d+\.pdf$/);
});

test('PSCU057 - Verify that Email receipt posts /payments/{id}/receipts/{receiptId}/send (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, payments } = await openPayments(sharedPage);
  const writes = await page.interceptWrites();
  await page.rowAction(page.rows().first(), 'Email receipt');
  await page.verifyToastContains(L.receiptEmailedToast);
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/payments/${payments[0].paymentId}/receipts/\\d+/send$`));
});

test('PSCU058 - Verify that Refund unapplied credit shows the refundable amount and posts the amount (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, payments } = await openPayments(sharedPage);
  const i = payments.findIndex(p => p.unallocatedAmount > 0);
  test.skip(i < 0, 'No payment with unapplied credit');
  const p = payments[i];
  const writes = await page.interceptWrites();
  await page.rowAction(page.rows().nth(i), 'Refund unapplied credit');
  const m = page.modal();
  await expect(m.locator('.modal-title')).toHaveText(L.refundTitle);
  await expect(m).toContainText(p.referenceNumber);
  await expect(m).toContainText('Unapplied credit');
  await expect(m).toContainText(`Refundable Amount${money(p.unallocatedAmount)}`);
  await expect(m.locator('input[formcontrolname=amount]')).toHaveAttribute('max', String(p.unallocatedAmount));
  await m.getByRole('button', { name: 'Refund' }).click();

  await expect.poll(() => writes.length).toBe(1);
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/payments/${p.paymentId}/refund-unallocated$`));
  expect(writes[0].postDataJSON()).toMatchObject({ amount: p.unallocatedAmount, idempotencyKey: expect.any(String) });
});

test('PSCU059 - Verify that Refund entire payment confirms, Cancel sends nothing, and Refund sends PATCH /refund (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, payments } = await openPayments(sharedPage);
  const p = payments[0];
  const writes = await page.interceptWrites();
  await page.rowAction(page.rows().first(), 'Refund entire payment');
  await expect(page.modal()).toContainText(L.refundEntireText(p.referenceNumber));
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  expect(writes).toHaveLength(0);

  await page.rowAction(page.rows().first(), 'Refund entire payment');
  await page.modal().getByRole('button', { name: 'Refund' }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].method()).toBe('PATCH');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/payments/${p.paymentId}/refund$`));
  expect(writes[0].postDataJSON()).toMatchObject({ idempotencyKey: expect.any(String) });
});

// ── Receipts tab ─────────────────────────────────────────────────────────────

async function openReceipts(sharedPage: any, name = RECEIPTS) {
  const ctx = await openCustomer(sharedPage, name);
  const receipts: any[] = await ctx.page.openTab('Receipts', `/payments/receipts?AccountId=`);
  return { ...ctx, receipts };
}

test('PSCU060 - Verify that a customer without receipts shows "No receipts issued for this customer yet."', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, receipts } = await openReceipts(sharedPage, RICH);
  test.skip(receipts.length > 0, 'Customer has receipts');
  await expect(page.pane()).toContainText(L.noReceipts);
});

test('PSCU061 - Verify that the Receipts tab lists the first 10 receipts from the API and paginates', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, receipts } = await openReceipts(sharedPage);
  test.skip(!receipts.length, 'Customer has no receipts');
  expect(await page.headers()).toEqual(L.receiptColumns);
  const rows = (await page.rowCells()).map(c => c.slice(1, 7));
  expect(rows).toEqual(receipts.slice(0, 10).map(r => [r.receiptNumber, day(r.paymentDateUtc), r.paymentReferenceNumber, r.paymentSource, money(r.amountSnapshot), words(r.status)]));
  if (receipts.length > 10) {
    await page.pane().locator('.pagination').getByText('2', { exact: true }).click();
    await expect(page.rows().first()).toContainText(receipts[10].receiptNumber);
  }
});

test('PSCU062 - Verify that a receipt menu offers Download PDF, Email receipt and Correct receipt…', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, receipts } = await openReceipts(sharedPage);
  test.skip(!receipts.length, 'Customer has no receipts');
  expect(await page.openRowMenu(page.rows().first())).toEqual(L.receiptMenu);
  await sharedPage.keyboard.press('Escape');
});

test('PSCU063 - Verify that receipt Download PDF downloads Receipt-<number>.pdf', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, receipts } = await openReceipts(sharedPage);
  test.skip(!receipts.length, 'Customer has no receipts');
  const download = sharedPage.waitForEvent('download');
  await page.rowAction(page.rows().first(), 'Download PDF');
  expect((await download).suggestedFilename()).toBe(`Receipt-${receipts[0].receiptNumber}.pdf`);
});

test('PSCU064 - Verify that receipt Email receipt posts the send request (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, receipts } = await openReceipts(sharedPage);
  test.skip(!receipts.length, 'Customer has no receipts');
  const r = receipts[0];
  const writes = await page.interceptWrites();
  await page.rowAction(page.rows().first(), 'Email receipt');
  await page.verifyToastContains(L.receiptEmailedToast);
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/payments/${r.paymentId}/receipts/${r.paymentReceiptId}/send$`));
});

test('PSCU065 - Verify that Correct receipt explains the supersede, requires a reason, and posts it (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, receipts } = await openReceipts(sharedPage);
  test.skip(!receipts.length, 'Customer has no receipts');
  const r = receipts[0];
  const writes = await page.interceptWrites();
  await page.rowAction(page.rows().first(), 'Correct receipt');
  const m = page.modal();
  await expect(m.locator('.modal-title')).toHaveText(L.correctReceiptTitle);
  await expect(m).toContainText(`marks receipt ${r.receiptNumber} as superseded`);
  await m.getByRole('button', { name: 'Issue Corrected Receipt' }).click();
  await expect(m).toContainText(L.correctReasonError);
  expect(writes).toHaveLength(0);

  await m.locator('textarea').fill('Automation correction (mocked)');
  await m.getByRole('button', { name: 'Issue Corrected Receipt' }).click();
  await page.verifyToastContains(L.correctedToast);
  expect(writes).toHaveLength(1);
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/payments/${r.paymentId}/receipts/${r.paymentReceiptId}/correct$`));
  expect(writes[0].postDataJSON()).toEqual({ reason: 'Automation correction (mocked)' });
});

// ── Payment Methods tab ──────────────────────────────────────────────────────

async function openPaymentMethods(sharedPage: any, name = RECEIPTS) {
  const ctx = await openCustomer(sharedPage, name);
  const methods: any[] = await ctx.page.openTab('Payment Methods', `/payments/customers/${ctx.customer.customerId}/payment-methods`);
  return { ...ctx, methods };
}

test('PSCU066 - Verify that a customer without saved methods shows the empty state and Add New Payment Method', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, methods } = await openPaymentMethods(sharedPage, RICH);
  test.skip(methods.length > 0, 'Customer has payment methods');
  await expect(page.pane()).toContainText(L.noPaymentMethods);
  await expect(page.workspaceButton(L.addPaymentMethodButton)).toBeVisible();
});

test('PSCU067 - Verify that saved payment methods show masked number, expiry and the Default badge from the API', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, methods } = await openPaymentMethods(sharedPage);
  test.skip(!methods.length, 'Customer has no payment methods');
  expect(await page.headers()).toEqual(L.paymentMethodColumns);
  const rows = await page.rowCells();
  expect(rows).toHaveLength(methods.length);
  for (const [i, m] of methods.entries()) {
    expect(rows[i][1]).toBe(`•••• ${m.last4}`);
    expect(rows[i][2]).toBe(m.expiry ?? 'N/A');
    expect(rows[i][0].includes(L.defaultBadge)).toBe(m.isDefault);
  }
});

test('PSCU068 - Verify that the default method offers only Remove, others Set Default and Remove', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, methods } = await openPaymentMethods(sharedPage);
  test.skip(methods.length < 2, 'Needs 2+ payment methods');
  for (const [i, m] of methods.entries()) {
    const items = await page.openRowMenu(page.rows().nth(i));
    await sharedPage.keyboard.press('Escape');
    expect(items).toEqual(m.isDefault ? ['Remove'] : ['Set Default', 'Remove']);
  }
});

test('PSCU069 - Verify that Set Default sends PATCH /payment-methods/{id}/default (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, methods, customer } = await openPaymentMethods(sharedPage);
  const i = methods.findIndex(m => !m.isDefault);
  test.skip(i < 0, 'No non-default payment method');
  const writes = await page.interceptWrites();
  await page.rowAction(page.rows().nth(i), 'Set Default');
  await page.verifyToastContains(L.defaultUpdatedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PATCH');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/payments/customers/${customer.customerId}/payment-methods/${methods[i].customerPaymentMethodId}/default$`));
});

test('PSCU070 - Verify that Remove confirms with the card name and sends DELETE (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, methods, customer } = await openPaymentMethods(sharedPage);
  const i = methods.findIndex(m => !m.isDefault);
  test.skip(i < 0, 'No non-default payment method');
  const writes = await page.interceptWrites();
  await page.rowAction(page.rows().nth(i), 'Remove');
  await expect(page.modal()).toContainText(L.removePmTitle);
  await expect(page.modal()).toContainText(`•••• ${methods[i].last4}`);
  await page.modal().getByRole('button', { name: 'Cancel' }).click();
  expect(writes).toHaveLength(0);

  await page.rowAction(page.rows().nth(i), 'Remove');
  await page.modal().getByRole('button', { name: 'Remove' }).click();
  await page.verifyToastContains(L.removedPmToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('DELETE');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/payments/customers/${customer.customerId}/payment-methods/${methods[i].customerPaymentMethodId}$`));
});

test('PSCU071 - Verify that Add New Payment Method shows the platform fees panel and Back', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openPaymentMethods(sharedPage, RICH);
  await page.workspaceButton(L.addPaymentMethodButton).click();
  await expect(page.pane()).toContainText(L.platformFeesHeading);
  await expect(page.pane()).toContainText('Per-transaction fee by payment method');
  await page.pane().getByRole('button', { name: /Back/ }).first().click();
  await expect(page.workspaceButton(L.addPaymentMethodButton)).toBeVisible();
});

// ── Customer Information tab ─────────────────────────────────────────────────

async function openInfo(sharedPage: any, name = RECEIPTS) {
  const ctx = await openCustomer(sharedPage, name);
  const info = await ctx.page.openTab('Customer Information', `/customers/${ctx.customer.customerId}/customer-information`);
  return { ...ctx, info };
}

test('PSCU072 - Verify that Customer Information is prefilled from the API (contact, address, contacts, vehicles)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, info } = await openInfo(sharedPage);
  test.skip(!info.customerInformationId, 'Customer has no saved information');
  const pane = page.pane();
  await expect(pane.locator(L.ci.email)).toHaveValue(info.emailAddress);
  expect((await pane.locator(L.ci.phone).inputValue()).replace(/\D/g, '')).toBe(info.phoneNumber.replace(/^\+1/, ''));
  await expect(pane.locator(L.ci.address1)).toHaveValue(info.address1);
  await expect(pane.locator(L.ci.address2)).toHaveValue(info.address2 ?? '');
  await expect(pane.locator(L.ci.city)).toHaveValue(info.city);
  await expect(pane.locator(L.ci.state)).toHaveValue(info.state);
  await expect(pane.locator(L.ci.zip)).toHaveValue(info.zipCode);
  await expect(pane.locator(`${L.ci.country} option:checked`)).toHaveText(info.country);
  await expect(pane.getByRole('button', { name: /Remove emergency contact/ })).toHaveCount(info.emergencyContacts.length);
  await expect(pane.getByRole('button', { name: /Remove vehicle/ })).toHaveCount(info.vehicles.length);
  if (info.emergencyContacts.length) await expect(pane.locator('select[id^=ciEmRel]').first().locator('option:checked')).toHaveText(info.emergencyContacts[0].relationship);
});

test('PSCU073 - Verify that saving an empty form shows every required-field error and sends nothing', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page, info } = await openInfo(sharedPage, RICH);
  test.skip(!!info.customerInformationId, 'Customer already has information');
  const writes = await page.interceptWrites();
  const pane = page.pane();
  await pane.getByRole('button', { name: 'Save Changes' }).click();
  for (const e of L.ciRequiredErrors) await expect(pane.getByText(e).first()).toBeVisible();
  await expect(pane.getByText('Full Name is required')).toBeVisible();
  await expect(pane.getByText('Relationship is required')).toBeVisible();
  for (const e of ['Make is required', 'Model is required', 'Color is required', 'License Number is required', L.ciYearInvalid]) await expect(pane.getByText(e)).toBeVisible();
  expect(writes).toHaveLength(0);
});

// Known bug (found 2026-11-02): an empty Email gets no error on Save, unlike every other required field.
test('PSCU074 - Verify that saving with an empty Email flags the Email field', { tag: ['@regression'] }, async ({ sharedPage }) => {
  test.fail(true, 'Known bug: empty Email shows no error on Save (other required fields do)');
  const { page, info } = await openInfo(sharedPage, RICH);
  test.skip(!!info.customerInformationId, 'Customer already has information');
  await page.pane().getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.pane().locator(L.ci.email)).toHaveClass(/is-invalid/, { timeout: 5000 });
});

test('PSCU075 - Verify that an invalid email, ZIP and vehicle year are rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openInfo(sharedPage, RICH);
  const pane = page.pane();
  await pane.locator(L.ci.email).fill('bad-email');
  await pane.locator(L.ci.zip).fill('12');
  await pane.locator('input[placeholder=YYYY]').first().fill('12');
  await pane.locator(L.ci.city).click();
  await expect(pane.getByText(L.ciEmailInvalid)).toBeVisible();
  await expect(pane.getByText(L.ciZipInvalid)).toBeVisible();
  await expect(pane.getByText(L.ciYearInvalid)).toBeVisible();
  await expect(pane.locator(L.ci.zip)).toHaveAttribute('maxlength', '10');
  await expect(pane.locator(L.ci.address1)).toHaveAttribute('maxlength', '100');
});

test('PSCU076 - Verify that the relationship list has 10 options and contacts / vehicles are capped at 5', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const { page } = await openInfo(sharedPage, RICH);
  const pane = page.pane();
  expect((await pane.locator('select[id^=ciEmRel] option').allInnerTexts()).map(t => t.trim()).slice(1)).toEqual(L.relationshipOptions);
  for (const [button, remove, max] of [['Add Contact', /Remove emergency contact/, L.maxContacts], ['Add Vehicle', /Remove vehicle/, L.maxVehicles]] as const) {
    const add = pane.getByRole('button', { name: button });
    while (await pane.getByRole('button', { name: remove }).count() < max) await add.click();
    await expect(pane.getByRole('button', { name: remove })).toHaveCount(max);
    await expect(add).toBeDisabled();
    await pane.getByRole('button', { name: remove }).last().click();
    await expect(add).toBeEnabled();
  }
});

test('PSCU077 - Verify that Save Changes sends PUT /customer-information with the form values (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const { page, info, customer } = await openInfo(sharedPage);
  test.skip(!info.customerInformationId, 'Customer has no saved information');
  const writes = await page.interceptWrites();
  await page.pane().locator(L.ci.city).fill('Automation City');
  await page.pane().getByRole('button', { name: 'Save Changes' }).click();

  await page.verifyToastContains(L.ciSavedToast);
  expect(writes).toHaveLength(1);
  expect(writes[0].method()).toBe('PUT');
  expect(new URL(writes[0].url()).pathname).toMatch(new RegExp(`/customers/${customer.customerId}/customer-information$`));
  const body = writes[0].postDataJSON();
  expect(body).toMatchObject({ emailAddress: info.emailAddress, phoneNumber: info.phoneNumber, address1: info.address1, city: 'Automation City', zipCode: info.zipCode, country: info.country });
  expect(body.emergencyContacts).toHaveLength(info.emergencyContacts.length);
  expect(body.vehicles).toHaveLength(info.vehicles.length);
});
