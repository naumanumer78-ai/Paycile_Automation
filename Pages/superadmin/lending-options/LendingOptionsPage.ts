import { Page, Locator } from '@playwright/test';
import { CommonSteps } from '../../../common functions/CommonSteps';
import { LendingOptionsLocators as L } from '../../../locators/superadmin/lending-options/LendingOptionsLocators';

// Sidebar Banking › Lending Options: an external link, not a portal page.
export class LendingOptionsPage extends CommonSteps {

  constructor(page: Page) {
    super(page);
  }

  link(): Locator {
    return this.page.locator('aside').getByRole('link', { name: L.sidebarLinkText, exact: true });
  }

  // Sidebar link names between the "Banking" heading and the next section heading.
  async getBankingSectionLinks(): Promise<string[]> {
    return await this.page.locator('aside li').evaluateAll((items, title) => {
      const names: string[] = [];
      let inSection = false;
      for (const li of items as HTMLElement[]) {
        const cap = li.querySelector('.nav-small-cap');
        if (cap) { if (inSection) break; inSection = cap.textContent!.trim().toLowerCase() === title.toLowerCase(); continue; }
        const a = li.querySelector(':scope > a');
        if (inSection && a) names.push(a.textContent!.trim());
      }
      return names;
    }, L.sectionTitle);
  }

  // Clicks the link and returns the tab it opened (loaded far enough to have its URL).
  async openInNewTab(): Promise<Page> {
    const [tab] = await Promise.all([this.page.context().waitForEvent('page', { timeout: this.timeout_large }), this.link().click()]);
    await tab.waitForLoadState('domcontentloaded', { timeout: this.timeout_large }).catch(() => {});
    return tab;
  }
}
