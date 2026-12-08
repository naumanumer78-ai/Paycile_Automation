import { Page, Locator, Request, expect } from '@playwright/test';
import { AccountSetupPage, ContainerAccount } from './AccountSetupPage';
import { AccountSetupLocators as Hub } from '../../../locators/superadmin/account-setup/AccountSetupLocators';
import { AccountAnnouncementsLocators as L } from '../../../locators/superadmin/account-setup/AccountAnnouncementsLocators';

export type Announcement = {
  announcementId: number; accountId: number; message: string; type: string; isActive: boolean;
  startDate: string | null; endDate: string | null; createdUtc: string;
};

// /account-setup/announcements. Not the same page as Pages/superadmin/AnnouncementsPage.ts.
export class AccountAnnouncementsPage extends AccountSetupPage {

  constructor(page: Page) {
    super(page);
  }

  async openAnnouncements(): Promise<ContainerAccount[]> {
    const tree = await this.captureTree(() => this.openCard(Hub.cards[2]));
    return AccountSetupPage.containerAccounts(tree);
  }

  // Selects the account and returns the announcements the table was built from.
  async selectAnnouncementAccount(account: ContainerAccount): Promise<Announcement[]> {
    const response = this.page.waitForResponse(r => new URL(r.url()).pathname.endsWith(L.announcementsApi(account.accountId)) && r.request().method() === 'GET', { timeout: this.timeout_large });
    await this.pickFromDropdown(0, account.name);
    const data = (await (await response).json()).data as Announcement[];
    await expect(this.accountTreeToggle(0)).toHaveText(account.name);
    if (data.length) await this.announcementRows().first().waitFor({ state: 'visible', timeout: this.timeout_large });
    return data;
  }

  announcementRows(): Locator {
    return this.page.locator('.page-wrapper table tbody tr');
  }

  async getAnnouncementRows(): Promise<{ message: string; type: string; active: string; start: string; end: string; created: string }[]> {
    const rows = this.announcementRows();
    const result = [];
    for (let i = 0; i < await rows.count(); i++) {
      const c = (await rows.nth(i).locator('td').allInnerTexts()).map(t => t.trim());
      result.push({ message: c[0], type: c[1], active: c[2], start: c[3], end: c[4], created: c[5] });
    }
    return result;
  }

  announcementModal(): Locator {
    return this.page.locator(L.modal).last();
  }

  announcementField(name: keyof typeof L.fields): Locator {
    return this.announcementModal().locator(L.fields[name]);
  }

  async openAddAnnouncement() {
    await this.page.locator('.page-wrapper').getByRole('button', { name: L.addButton }).click();
    await expect(this.announcementModal().locator('.modal-title')).toHaveText(L.addTitle);
  }

  async openEditAnnouncement(rowIndex = 0) {
    await this.announcementRows().nth(rowIndex).locator(`button[title="${L.editRowTitle}"]`).click();
    await expect(this.announcementModal().locator('.modal-title')).toHaveText(L.editTitle);
  }

  async clickDeleteAnnouncement(rowIndex = 0) {
    await this.announcementRows().nth(rowIndex).locator(`button[title="${L.deleteRowTitle}"]`).click();
    await expect(this.announcementModal().locator('.modal-title, h5').first()).toHaveText(L.deleteTitle);
  }

  async fillAnnouncement(data: { message?: string; type?: string; active?: boolean; startDate?: string; endDate?: string }) {
    if (data.message !== undefined) await this.announcementField('message').fill(data.message);
    if (data.type !== undefined) await this.announcementField('type').selectOption({ label: data.type });
    if (data.active !== undefined) await this.announcementField('active').setChecked(data.active, { force: true });
    if (data.startDate !== undefined) await this.announcementField('startDate').fill(data.startDate);
    if (data.endDate !== undefined) await this.announcementField('endDate').fill(data.endDate);
  }

  async clickModalButton(name: string) {
    await this.announcementModal().getByRole('button', { name, exact: true }).click();
  }

  async verifyModalClosed() {
    await expect(this.page.locator(L.modal)).toHaveCount(0, { timeout: this.timeout_large });
  }

  // ── Real writes (cross-portal specs only) ────────────────────────────────
  // Each resolves with the announcement list the table re-fetches after the write.

  rowWithMessage(message: string): Locator {
    return this.announcementRows().filter({ has: this.page.locator('td').first().getByText(message, { exact: true }) });
  }

  // Index of the row whose Message cell is exactly `message` (Edit/Delete take a row index).
  async rowIndexOf(message: string): Promise<number> {
    const messages = (await this.announcementRows().locator('td:first-child').allInnerTexts()).map(t => t.trim());
    const index = messages.indexOf(message);
    if (index < 0) throw new Error(`No announcement row "${message}" (rows: ${JSON.stringify(messages)})`);
    return index;
  }

  async editAnnouncement(accountId: number, message: string, data: { message?: string; type?: string; active?: boolean; startDate?: string; endDate?: string }): Promise<Announcement[]> {
    await this.openEditAnnouncement(await this.rowIndexOf(message));
    await this.fillAnnouncement(data);
    return this.writeAndReload(accountId, 'PUT', () => this.clickModalButton(L.saveChangesButton), L.updatedToast);
  }

  async deleteAnnouncement(accountId: number, message: string): Promise<Announcement[]> {
    await this.clickDeleteAnnouncement(await this.rowIndexOf(message));
    return this.writeAndReload(accountId, 'DELETE', () => this.clickModalButton(L.deleteButton), L.deletedToast);
  }

  // Waits for the write to succeed, the toast, and the table's re-fetch (listener registered
  // before the click so a fast reload can't slip past it).
  private async writeAndReload(accountId: number, method: string, click: () => Promise<void>, toast: string): Promise<Announcement[]> {
    let written = false;
    const write = this.page.waitForResponse(r => r.request().method() === method && new URL(r.url()).pathname.includes('/api/v1/system/announcements'), { timeout: this.timeout_large });
    write.then(() => { written = true; }, () => {});
    const reload = this.page.waitForResponse(r => written && r.request().method() === 'GET' && new URL(r.url()).pathname.endsWith(L.announcementsApi(accountId)), { timeout: this.timeout_large });
    await click();
    const response = await write;
    if (!response.ok()) throw new Error(`${method} ${new URL(response.url()).pathname} -> ${response.status()}: ${(await response.text()).slice(0, 500)}`);
    await this.verifyToastContains(toast);
    await this.verifyModalClosed();
    return (await (await reload).json()).data as Announcement[];
  }

  // Mocks every non-GET call to /system/announcements**.
  async interceptAnnouncementWrites(): Promise<Request[]> {
    return this.interceptWrites(L.writeGlob);
  }
}
