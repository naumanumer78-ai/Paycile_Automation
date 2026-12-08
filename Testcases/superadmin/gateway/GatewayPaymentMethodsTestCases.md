# Super Admin — Gateway Payment Methods Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 13 · 🐞 Bug: 1
<!-- run-status:end -->

## Test Suite Information
- **Module:** Gateway › Payment Methods (`/gateway/payment-methods`, `/{gatewayId}`, `/{gatewayId}/add`, `/{gatewayId}/{paymentMethodId}[?edit=true]`)
- **Test File:** `tests/superadmin/gateway/gatewaypaymentmethods.spec.ts`
- **Page Object:** `Pages/superadmin/gateway/GatewayPaymentMethodsPage.ts` (extends `GatewayPage`)
- **Locators:** `locators/superadmin/gateway/GatewayPaymentMethodsLocators.ts`
- **Total Test Cases:** 14 (PSGM001–PSGM014): 13 passing and 1 known bug (`test.fail`, PSGM007)
- **Written:** 2026-11-06

## Test Data and Write Policy
- **These settings decide what customers can pay with.** Every gateway on dev has 1–5 methods; Deluxe QA (gateway 5) has one, "Credit Method" (Credit Card / MasterCard).
- **PSGM002 reads Deluxe QA live.** The other tests mock three gateways and three methods.
- **Writes are always mocked:**
  - create = POST `/api/v1/gateways/{gid}/payment-methods`;
  - update / toggle = PUT `…/{id}`;
  - delete = DELETE `…/{id}`.

## Feature Overview
- **Picker:** "Select Gateway" (`#headerGatewaySelect`) lists every gateway as "Name (Env)" (identifier when unnamed).
  - With none selected: "No Gateway Selected" / "Please select a gateway…" and "Add Payment Method" is disabled.
  - Choosing one puts its ID in the URL, shows "Managing payment methods for gateway: <label>" and loads GET `/api/v1/gateways/{gid}/payment-methods`.
- **Table:** ID, Display Name ("—"), Type, Subtype ("—"), Status, Sort Order, Actions.
  - Type labels: Ach → ACH, CreditCard → Credit Card, DebitCard → Debit Card, DigitalWallet → Digital Wallet. Unknown types show as-is (dev has "ApplePay", "GooglePay").
  - Subtype labels: Visa, MasterCard, American Express, Discover, Checking / Savings / Business Account.
  - Actions: Edit ("Edit Payment Method"), toggle ("Disable Payment Method" / "Enable Payment Method"), Delete.
- **Empty:** "No Payment Methods", "This gateway doesn't have any payment methods configured yet." and "Add First Payment Method".
- **Add page** ("Add Payment Method", "Gateway: <label>"):
  - Fields: Payment Method Type\* (select), Subtype (select, optional), Display Name (max 100), Active (on), Sort Order (number ≥ 0, default 0), Configuration Data (must be valid JSON when filled).
  - "Create Payment Method" stays disabled while the form is invalid. Cancel returns to the gateway's list.
  - Create trims the values, sends `null` for blanks and a numeric sortOrder, shows "Payment method created successfully." and opens the new method's page.
- **Toggle** re-sends the method with only `isActive` flipped: "Payment method deactivated / activated successfully.".
- **Delete** asks "Confirm Delete": `Are you sure you want to delete "<display name or type>"?` (Cancel / Delete), then "Payment method deleted successfully.".
- **Edit** opens `/{gid}/{id}?edit=true` with the form pre-filled.

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSGM001 | Opening state (mocked) | Title "Gateway Payment Methods"; options = placeholder + "Mock Gateway", "Mock Sandbox (Sandbox)", "MOCK-ID-ONLY"; no-gateway texts; Add disabled |
| ✅ Automated | PSGM002 | Live gateway | Choosing Deluxe QA puts its ID in the URL, shows "Managing…", enables Add and lists the API's methods |
| ✅ Automated | PSGM003 | Labels and badges (mocked) | Rows with type / subtype labels, "ApplePay" as-is, "—" blanks; badge classes; toggle title by state |
| ✅ Automated | PSGM004 | Empty (mocked) | "No Payment Methods", the explanation and "Add First Payment Method" |
| ✅ Automated | PSGM005 | Deselect | Back to "Select a gateway": no-gateway state, URL `/gateway/payment-methods`, Add disabled |
| ✅ Automated | PSGM006 | Add page | `/51/add`; "Gateway: Mock Gateway"; type and subtype options; Active on; sort 0; maxlength 100; Create disabled |
| 🐞 Bug | PSGM007 🐞 | Type required | **Expected:** "Payment Method Type is required". **Actual:** "paymentMethodType is required" |
| ✅ Automated | PSGM008 | JSON | "{not json" shows "Configuration Data must be valid JSON" and blocks Create; valid JSON clears it |
| ✅ Automated | PSGM009 | Create (mocked) | One POST `{DebitCard, Discover, "Discover Debit", isActive false, sortOrder 3, configurationData null}`; toast; opens `/51/901` |
| ✅ Automated | PSGM010 | Cancel add | Returns to `/51` with the list; nothing sent |
| ✅ Automated | PSGM011 | Toggle (mocked) | Two PUTs with only `isActive` flipped; "deactivated" then "activated" toasts |
| ✅ Automated | PSGM012 | Delete (mocked) | Confirm title and message; Cancel sends nothing; Delete sends one DELETE; toast |
| ✅ Automated | PSGM013 | Delete unnamed (mocked) | The confirmation names the method by its type ("ApplePay") |
| ✅ Automated | PSGM014 | Edit | `/51/901?edit=true` with type, subtype, name and sort order filled in |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSGM007 | Field errors on the add / edit page use the form control name, e.g. "paymentMethodType is required" (seen live). The source builds the other messages the same way ("sortOrder must be at least 0", "displayName is too long"), but those weren't seen on screen | 2026-11-06 |

## Observations
- Dev has methods typed "ApplePay" and "GooglePay", which aren't in the type list. Their type shows as-is, and editing them would show an empty type select.
