# Super Admin — Gateway (hub) Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 4
> - **2026-12-01:** Chargeback Status Mappings card removed from the hub — PSGW002 now expects four cards. API paths moved to /portal/api/v1 (PSGM009, PSGP007, PSGG007, PSMC005 path expectations).
<!-- run-status:end -->

## Test Suite Information
- **Module:** Gateway hub (Super Admin portal, sidebar Sys Administration › Gateway)
- **Test File:** `tests/superadmin/gateway/gateway.spec.ts`
- **Page Object:** `Pages/superadmin/gateway/GatewayPage.ts`. It also holds the helpers the five sub-page objects extend: `openSubPage`, `mockGet`, `interceptWrites`, `verifyToast`, `getRows`, `confirmDialog`.
- **Locators:** `locators/superadmin/gateway/GatewayLocators.ts`
- **Page URL:** `/gateway`
- **Total Test Cases:** 4 (PSGW001–PSGW004), all automated and passing
- **Rewritten:** 2026-11-06. The July 2026 suite expected an "Organization Gateways" card, which has since moved to Organization Setup, and a "System" breadcrumb.

## Sub-page suites
Each sub-page has its own spec, page object, locators and test-case doc. All of them sit in this `gateway/` folder in every layer (`tests/`, `Pages/`, `locators/`, `Testcases/`); they were moved here from separate top-level folders on 2026-11-12.

| Card | Route | Spec | Test cases | Tests |
|------|-------|------|------------|-------|
| Gateway Providers | `/gateway/providers` | `gatewayproviders.spec.ts` | [GatewayProvidersTestCases.md](GatewayProvidersTestCases.md) | PSGP001–010 |
| Gateways | `/gateway/gateways` | `gateways.spec.ts` | [GatewaysTestCases.md](GatewaysTestCases.md) | PSGG001–011 |
| Payment Methods | `/gateway/payment-methods` | `gatewaypaymentmethods.spec.ts` | [GatewayPaymentMethodsTestCases.md](GatewayPaymentMethodsTestCases.md) | PSGM001–014 |
| Chargeback Status Mappings | `/gateway/chargeback-status-mappings` | `chargebackstatusmappings.spec.ts` | [ChargebackStatusMappingsTestCases.md](ChargebackStatusMappingsTestCases.md) | PSGC001–004 |
| Pending Merchant Credentials | `/gateway/pending-merchant-credentials` | `pendingmerchantcredentials.spec.ts` | [PendingMerchantCredentialsTestCases.md](PendingMerchantCredentialsTestCases.md) | PSMC001–007 |

**Write policy for all of them:** gateway settings are system-wide and route real payments. Every POST / PUT / DELETE is intercepted by `interceptWrites()`, recorded and answered with a fake reply. Nothing is ever saved.

## Feature Overview
- **Header:** title "Gateway", breadcrumb Home > Gateway, banner subtitle "Configure gateway related settings and providers.".
- **Cards:** five, in this order. Each card is a `div[role="button"][aria-label="<Title> configuration"]` with a description, "Open" and a "Manage" badge. "Manage" is not a button: click the card itself.
- **Sub-pages:** each has the breadcrumb Home > Gateway > <card title>. Its "Gateway" crumb links back to the hub.
- **Heading text:** "Gateway" appears in several headings on the hub, so match the title exactly. On a sub-page the breadcrumb also has a "Gateway" link, so the sidebar link is scoped to `a.sidebar-link`.

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSGW001 | Hub header | `/gateway`; title "Gateway"; breadcrumb Home > Gateway; subtitle |
| ✅ Automated | PSGW002 | Cards | Exactly Gateway Providers, Gateways, Payment Methods, Chargeback Status Mappings, Pending Merchant Credentials, in order; each with its description, "Open" and "Manage"; no Organization Gateways card |
| ✅ Automated | PSGW003 | Card navigation | Each card opens its route with its title and breadcrumb Home > Gateway > <card> (Payment Methods' page title is "Gateway Payment Methods") |
| ✅ Automated | PSGW004 | Back to hub | The breadcrumb's "Gateway" link returns to the hub |
