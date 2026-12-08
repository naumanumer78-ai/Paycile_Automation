import { Page, Locator, Response } from '@playwright/test';
import { GatewayPage } from './GatewayPage';
import { ChargebackStatusMappingsLocators as L } from '../../../locators/superadmin/gateway/ChargebackStatusMappingsLocators';

// /gateway/chargeback-status-mappings
export class ChargebackStatusMappingsPage extends GatewayPage {

  constructor(page: Page) {
    super(page);
  }

  // Returns the mappings and gateways responses the page made on load.
  async open(): Promise<{ mappings: Response; gateways: Response }> {
    const gateways = this.page.waitForResponse(r => L.legacyGatewaysApi.test(new URL(r.url()).pathname) || /\/api\/v1\/gateways$/.test(new URL(r.url()).pathname), { timeout: this.timeout_large });
    const mappings = (await this.openSubPage(L.cardTitle, L.mappingsApi))!;
    return { mappings, gateways: await gateways };
  }

  filterGateway(): Locator {
    return this.page.locator(L.filterGateway);
  }

  async openAdd() {
    await this.page.getByRole('button', { name: L.addButton }).click();
    await this.modal().locator('.modal-title', { hasText: L.modalTitle }).waitFor({ timeout: this.timeout_large });
  }

  modalSelect(index: number): Locator {
    return this.modal().locator('select').nth(index);
  }
}
