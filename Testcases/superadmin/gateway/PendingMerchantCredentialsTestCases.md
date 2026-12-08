# Super Admin — Pending Merchant Credentials Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 7
<!-- run-status:end -->

## Test Suite Information
- **Module:** Gateway › Pending Merchant Credentials (`/gateway/pending-merchant-credentials`)
- **Test File:** `tests/superadmin/gateway/pendingmerchantcredentials.spec.ts`
- **Page Object:** `Pages/superadmin/gateway/PendingMerchantCredentialsPage.ts` (extends `GatewayPage`)
- **Locators:** `locators/superadmin/gateway/PendingMerchantCredentialsLocators.ts`
- **Total Test Cases:** 7 (PSMC001–PSMC007), all automated and passing
- **Written:** 2026-11-06

## Test Data and Write Policy
- **What the page holds:** merchant-boarding credentials (e.g. from Deluxe "Merchant Boarded" events) waiting to be linked to an organization's gateway.
- **Dev has none,** for both Unlinked and All. PSMC001–002 check the live empty lists; the row tests mock three credentials and three org gateways.
- **Link and Unlink are always mocked.** They change which merchant account an org's real payments use:
  - POST `/api/v1/gateways/pending-merchant-credentials/{id}/link` `{tenantGatewayId}`
  - POST `…/{id}/unlink`

## Feature Overview
- **Filter toggle:** "Unlinked" (default, `unlinkedOnly=true`) / "All" (`unlinkedOnly=false`). The active one is `btn-primary`.
- **Table:** Provider, DBA Name, Merchant ID, Retailer ID ("—" for blanks), Received (Angular short date, local), Status, Actions.
  - Status is a green "Linked (Gateway #N)" badge with an Unlink button, or a grey "Unlinked" badge with a Link button.
- **Empty:** "No pending merchant credentials found."
- **Load error:** a toast with the API's error.
- **Link modal ("Link Merchant Credential"):**
  - Loads the current org's gateways (GET `/api/v1/gateways/tenant`) as "<name or Gateway #id> — <account name, Account #id, or Org-wide>".
  - "An organization gateway is required."
  - With none: "This organization has no activated gateways yet — create one first under Organization Gateways."
  - Link → toast "Merchant credential linked successfully." and the list reloads.
- **Unlink:** confirm "Unlink Merchant Credential": "Unlink this credential from Gateway #N? The organization's gateway will stop working until a correct credential is linked." (Cancel / Unlink) → "Merchant credential unlinked successfully.".

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSMC001 | Opening state (live) | Title; `unlinkedOnly=true`; Unlinked highlighted; headers; live rows or the empty text |
| ✅ Automated | PSMC002 | All (live) | `unlinkedOnly=false`; All highlighted; live rows or the empty text |
| ✅ Automated | PSMC003 | Rows (mocked) | "—" for blanks; short local dates; green Linked + Unlink / grey Unlinked + Link |
| ✅ Automated | PSMC004 | Load error (mocked 500) | Toast with the API's error; empty text |
| ✅ Automated | PSMC005 | Link (mocked) | Options = placeholder + "Org Deluxe — Org-wide", "Gateway #6 — Commercial", "Unnamed account — Account #40"; one POST `/71/link` `{tenantGatewayId: 32}`; toast; reload; modal closes |
| ✅ Automated | PSMC006 | No org gateways (mocked) | The "no activated gateways" message; Cancel sends nothing |
| ✅ Automated | PSMC007 | Unlink (mocked) | Confirm title and message; Cancel sends nothing; Unlink sends one POST `/72/unlink`; toast |
