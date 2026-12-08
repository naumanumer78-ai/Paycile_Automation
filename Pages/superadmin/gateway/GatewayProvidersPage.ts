import { Page, Locator, Response, expect } from '@playwright/test';
import { GatewayPage } from './GatewayPage';
import { GatewayProvidersLocators as L } from '../../../locators/superadmin/gateway/GatewayProvidersLocators';

export type GatewayProvider = {
  gatewayProviderId: number; providerCode: string | null; providerName: string | null; description: string | null; isActive: boolean;
};

// /gateway/providers
export class GatewayProvidersPage extends GatewayPage {

  constructor(page: Page) {
    super(page);
  }

  async open(): Promise<Response> {
    const r = (await this.openSubPage(L.cardTitle, L.api))!;
    await expect(this.page.getByRole('button', { name: L.addButton })).toBeEnabled({ timeout: this.timeout_large });
    return r;
  }

  async openAdd() {
    await this.page.getByRole('button', { name: L.addButton }).click();
    await expect(this.modal().locator('.modal-title')).toHaveText(L.addModalTitle);
  }

  async openEdit(code: string) {
    await this.row(code).getByTitle(L.editTitle).click();
    await expect(this.modal().locator('.modal-title')).toHaveText(L.editModalTitle);
  }

  field(name: string): Locator {
    return this.modal().locator(L.field(name));
  }

  submitButton(): Locator {
    return this.modal().locator('button[type="submit"]');
  }

  async fill(values: Partial<Record<'providerCode' | 'providerName' | 'description', string>> & { isActive?: boolean }) {
    for (const [name, value] of Object.entries(values)) {
      if (name === 'isActive') await this.field('isActive').setChecked(value as boolean);
      else await this.field(name).fill(value as string);
    }
  }
}
