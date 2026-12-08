import { Page, Locator, Response, expect } from '@playwright/test';
import { GatewayPage } from './GatewayPage';
import { GatewayPaymentMethodsLocators as L } from '../../../locators/superadmin/gateway/GatewayPaymentMethodsLocators';

export type GatewayPaymentMethod = {
  gatewayPaymentMethodId: number; gatewayId: number; paymentMethodType: string; paymentMethodSubtype: string | null;
  displayName: string | null; isActive: boolean; sortOrder: number; configurationData: string | null;
};

// /gateway/payment-methods and its add / detail pages.
export class GatewayPaymentMethodsPage extends GatewayPage {

  constructor(page: Page) {
    super(page);
  }

  async open(): Promise<Response> {
    const r = (await this.openSubPage(L.cardTitle, L.gatewaysApi))!;
    await expect(this.gatewaySelect().locator('option').nth(1)).toBeAttached({ timeout: this.timeout_large });
    return r;
  }

  gatewaySelect(): Locator {
    return this.page.locator(L.gatewaySelect);
  }

  // Picks a gateway by its label and returns its payment-methods GET.
  async selectGateway(label: string): Promise<Response> {
    const response = this.waitForGet(L.methodsApi);
    await this.gatewaySelect().selectOption({ label });
    const r = await response;
    await this.waitForTime(500);
    return r;
  }

  addButton(): Locator {
    return this.page.getByRole('button', { name: L.addButton, exact: true });
  }

  rowById(id: number): Locator {
    return this.page.locator('.page-wrapper table tbody tr').filter({ has: this.page.locator('td:first-child', { hasText: new RegExp(`^\\s*${id}\\s*$`) }) });
  }

  field(id: string): Locator {
    return this.page.locator(L.field(id));
  }

  createButton(): Locator {
    return this.page.getByRole('button', { name: L.createButton });
  }
}
