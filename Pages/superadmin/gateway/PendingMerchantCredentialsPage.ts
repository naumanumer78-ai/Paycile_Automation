import { Page, Locator, Response, expect } from '@playwright/test';
import { GatewayPage } from './GatewayPage';
import { PendingMerchantCredentialsLocators as L } from '../../../locators/superadmin/gateway/PendingMerchantCredentialsLocators';

export type PendingCredential = {
  pendingMerchantCredentialId: number; providerCode: string | null; displayName: string | null; merchantId: string | null;
  retailerId: string | null; receivedUtc: string; tenantGatewayId: number | null;
};
export type TenantGateway = { tenantGatewayId: number; gatewayId: number; displayName: string | null; accountId: number | null; accountName: string | null };

// /gateway/pending-merchant-credentials
export class PendingMerchantCredentialsPage extends GatewayPage {

  constructor(page: Page) {
    super(page);
  }

  async open(): Promise<Response> {
    return (await this.openSubPage(L.cardTitle, L.api))!;
  }

  toggle(name: string): Locator {
    return this.page.locator('.page-wrapper').getByRole('button', { name, exact: true });
  }

  async showAll(): Promise<Response> {
    const r = this.waitForGet(L.api);
    await this.toggle(L.allButton).click();
    return await r;
  }

  async openLink(merchantId: string) {
    const gateways = this.waitForGet(L.tenantGatewaysApi);
    await this.row(merchantId).getByTitle(L.linkTitle).click();
    await expect(this.modal().locator('.modal-title')).toHaveText(L.linkModalTitle);
    await gateways;
  }

  gatewaySelect(): Locator {
    return this.modal().locator('select');
  }
}
