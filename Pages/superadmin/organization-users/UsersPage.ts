import { Page, Locator, Request, expect } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { UsersLocators as L } from '../../../locators/superadmin/organization-users/UsersLocators';

export type OrgUser = { organizationUserId: number; organizationId: number; userId: number; roleId: number; isActive: boolean };
export type PlatformUser = {
  userId: number; email: string; firstName: string | null; lastName: string | null; displayName: string | null;
  phoneNumber: string | null; isActive: boolean; lastLoginUtc: string | null; createdUtc: string;
};
export type Role = { roleId: number; roleCode: string; roleName: string; description: string };
export type Invite = {
  userInviteId: number; email: string; organizationId: number | null; roleId: number | null;
  inviteStatus: string; expiresUtc: string; acceptedUtc: string | null; token: string | null;
};
// What the page loaded on open: the org's memberships joined with users and roles.
export type UsersData = { orgUsers: OrgUser[]; users: PlatformUser[]; roles: Role[]; members: (OrgUser & { user: PlatformUser; role: Role })[] };

// /users ("Organization Users")
export class UsersPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  // A sidebar click while already on /users is a no-op (SPA state bleed), so leave via
  // Dashboard first. A modal left open by the previous test blocks the sidebar.

  async open(): Promise<UsersData> {
    const openModal = this.page.locator(L.modal);
    if (await openModal.count()) {
      await openModal.last().getByRole('button', { name: /cancel/i }).first().click().catch(() => this.page.keyboard.press('Escape'));
      await expect(openModal).toHaveCount(0, { timeout: this.timeout_large });
    }
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === L.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    const json = (pred: (url: URL) => boolean) => this.page.waitForResponse(r => r.request().method() === 'GET' && pred(new URL(r.url())), { timeout: this.timeout_large })
      .then(r => r.json()).then(b => b.data);
    const orgUsers = json(u => L.orgUsersApiPattern.test(u.pathname));
    const users = json(u => L.usersApiPattern.test(u.pathname));
    const roles = json(u => u.pathname.endsWith(L.assignableRolesApi));
    await sidebar.getByRole('link', { name: L.sidebarLinkText, exact: true }).click();
    await this.page.waitForURL(`**${L.pageUrl}`, { timeout: this.timeout_large });
    const data = { orgUsers: await orgUsers as OrgUser[], users: await users as PlatformUser[], roles: await roles as Role[] };
    await this.userRows().first().waitFor({ state: 'visible', timeout: this.timeout_large });
    const members = data.orgUsers.map(m => ({ ...m, user: data.users.find(u => u.userId === m.userId)!, role: data.roles.find(r => r.roleId === m.roleId)! }));
    return { ...data, members };
  }

  // Answers the Pending Invitations GET with the given invites. Call before open().
  async mockPendingInvites(invites: Invite[]) {
    await this.page.route(L.invitesApiGlob, route => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ success: true, statusCode: 200, data: invites, error: null }),
    }));
  }

  // Records every non-GET API call and answers it with a fake success. Every invite, edit,
  // remove and decline on this page is a real external change, so tests always use this.
  async interceptWrites(): Promise<Request[]> {
    const writes: Request[] = [];
    await this.page.route(L.writeGlob, async route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fallback();
      writes.push(request);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: null, error: null }) });
    });
    return writes;
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
  }

  // ── Layout ───────────────────────────────────────────────────────────────

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${L.breadcrumbNav} li`).allInnerTexts();
    // Each non-first item starts with a chevron icon glyph; keep only the label text.
    return items.map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  section(heading: string): Locator {
    return this.page.locator('.card').filter({ has: this.page.locator('h5', { hasText: heading }) }).last();
  }

  async verifyToastContains(text: string) {
    await expect(this.page.locator(L.toast).filter({ hasText: text }).first()).toBeVisible({ timeout: this.timeout_large });
  }

  // ── Invite form ──────────────────────────────────────────────────────────

  field(name: keyof typeof L.fields): Locator {
    return this.page.locator(L.fields[name]);
  }

  sendInviteButton(): Locator {
    return this.page.getByRole('button', { name: L.sendInviteButton });
  }

  inviteForm(): Locator {
    return this.section(L.inviteHeading);
  }

  // Fills the email, blurs it and waits for the /users/lookup call it triggers.
  async enterEmail(email: string): Promise<{ existsInExternalId: boolean; existsInPaycile: boolean }> {
    const lookup = this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.lookupApi) && new URL(r.url()).searchParams.get('email') === email, { timeout: this.timeout_large });
    await this.field('email').fill(email);
    await this.field('email').blur();
    return (await (await lookup).json()).data;
  }

  async selectRole(name: string) {
    await this.field('role').selectOption({ label: name });
  }

  async getRoleOptions(): Promise<string[]> {
    return (await this.field('role').locator('option').allInnerTexts()).map(t => t.trim());
  }

  async openRoleInfo(): Promise<Locator> {
    await this.inviteForm().locator('label', { hasText: 'Role' }).locator('svg, i').last().click();
    const popover = this.page.locator(L.popover);
    await popover.waitFor({ state: 'visible', timeout: this.timeout_large });
    return popover;
  }

  async getVisibleErrors(): Promise<string[]> {
    const texts = await this.inviteForm().locator('.invalid-feedback, .text-danger').allInnerTexts();
    // Required-field asterisks also use .text-danger.
    return texts.map(t => t.trim()).filter(t => t && t !== '*');
  }

  // ── Organization Users table ─────────────────────────────────────────────

  userRows(): Locator {
    return this.section(L.usersHeading).locator('table tbody tr');
  }

  userRow(email: string): Locator {
    return this.userRows().filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^\\s*${escapeRegExp(email)}\\s*$`) }) });
  }

  // Phone column removed 2026-12-01.
  async getUserRows(): Promise<{ email: string; displayName: string; userStatus: string; role: string; membership: string; lastLogin: string; created: string }[]> {
    const rows = this.userRows();
    const result = [];
    for (let i = 0; i < await rows.count(); i++) {
      const c = (await rows.nth(i).locator('td').allInnerTexts()).map(t => t.trim());
      result.push({ email: c[0], displayName: c[1], userStatus: c[2], role: c[3], membership: c[4], lastLogin: c[5], created: c[6] });
    }
    return result;
  }

  async getHeaders(section: string): Promise<string[]> {
    return (await this.section(section).locator('thead th').allTextContents()).map(t => t.trim());
  }

  editButton(email: string): Locator {
    return this.userRow(email).locator('td').last().locator('button').first();
  }

  removeButton(email: string): Locator {
    return this.userRow(email).locator('td').last().locator('button').last();
  }

  roleCell(email: string): Locator {
    return this.userRow(email).locator('td').nth(3);   // Role column (was nth(4) before Phone was removed 2026-12-01)
  }

  async startEdit(email: string) {
    await this.userRow(email).locator(`button[title="${L.editButtonTitle}"]`).click();
    await this.roleCell(email).locator('select').waitFor({ state: 'visible', timeout: this.timeout_large });
  }

  inlineRoleSelect(email: string): Locator {
    return this.roleCell(email).locator('select');
  }

  inlineActiveCheckbox(email: string): Locator {
    return this.roleCell(email).getByRole('checkbox', { name: L.activeMembershipLabel });
  }

  inlineButton(email: string, title: string): Locator {
    return this.roleCell(email).locator(`button[title="${title}"]`);
  }

  modal(): Locator {
    return this.page.locator(L.modal).last();
  }

  async verifyModalClosed() {
    await expect(this.page.locator(L.modal)).toHaveCount(0, { timeout: this.timeout_large });
  }

  async openRemove(email: string) {
    await this.userRow(email).locator(`button[title="${L.removeButtonTitle}"]`).click();
    await expect(this.modal().locator('.modal-title')).toHaveText(L.removeModalTitle, { timeout: this.timeout_large });
  }

  // ── Pending Invitations ──────────────────────────────────────────────────

  pendingRows(): Locator {
    return this.section(L.pendingHeading).locator('table tbody tr');
  }

  async getPendingRows(): Promise<{ email: string; role: string; expires: string; action: string }[]> {
    const rows = this.pendingRows();
    const result = [];
    for (let i = 0; i < await rows.count(); i++) {
      const c = (await rows.nth(i).locator('td').allInnerTexts()).map(t => t.trim());
      // Intl puts a narrow no-break space (U+202F) before AM/PM; normalise all space variants.
      const norm = (t: string) => t.replace(/[s  ]+/g, ' ');
      result.push({ email: c[0], role: c[1], expires: norm(c[2]), action: c[3] });
    }
    return result;
  }

  async openDecline(email: string) {
    await this.pendingRows().filter({ hasText: email }).getByRole('button', { name: L.declineButton }).click();
    await expect(this.modal().locator('.modal-title, h5').first()).toHaveText(L.declineModalTitle, { timeout: this.timeout_large });
  }
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
