import { Page, Locator, Response, expect } from '@playwright/test';
import { GatewayPage } from './GatewayPage';
import { GatewaysLocators as L } from '../../../locators/superadmin/gateway/GatewaysLocators';

export type Gateway = {
  gatewayId: number; gatewayProviderId: number; gatewayIdentifier: string | null; gatewayName: string | null;
  isDefault: boolean; gatewayEnv: string | null; baseUrl: string | null;
};

// /gateway/gateways
export class GatewaysPage extends GatewayPage {

  constructor(page: Page) {
    super(page);
  }

  // Waits for the gateways GET (the providers GET runs alongside it).
  async open(): Promise<Response> {
    const r = (await this.openSubPage(L.cardTitle, L.api))!;
    await expect(this.page.getByRole('button', { name: L.addButton, exact: true })).toBeEnabled({ timeout: this.timeout_large });
    return r;
  }

  async openAdd() {
    await this.page.getByRole('button', { name: L.addButton, exact: true }).click();
    await expect(this.modal().locator('.modal-title')).toHaveText(L.addModalTitle);
  }

  // By ID cell: names repeat ("Deluxe Sandbox 1" twice on dev).
  rowById(id: number): Locator {
    return this.page.locator('.page-wrapper table tbody tr').filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^\\s*${id}\\s*$`) }) });
  }

  async openEdit(id: number) {
    await this.rowById(id).getByTitle(L.editTitle).click();
    await expect(this.modal().locator('.modal-title')).toHaveText(L.editModalTitle);
  }

  field(name: string): Locator {
    return this.modal().locator(L.field(name));
  }

  submitButton(): Locator {
    return this.modal().locator('button[type="submit"]');
  }

  async fill(values: { provider?: string; gatewayIdentifier?: string; gatewayName?: string; gatewayEnv?: string; baseUrl?: string; isDefault?: boolean }) {
    if (values.provider) await this.field('gatewayProviderId').selectOption({ label: values.provider });
    for (const name of ['gatewayIdentifier', 'gatewayName', 'gatewayEnv', 'baseUrl'] as const) {
      if (values[name] !== undefined) await this.field(name).fill(values[name]!);
    }
    if (values.isDefault !== undefined) await this.field('isDefault').setChecked(values.isDefault);
  }
}
