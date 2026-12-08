# Super Admin — Chargeback Status Mappings Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 2 · 🐞 Bug: 2
> - **2026-12-01:** Page removed from the Gateway hub; /gateway/chargeback-status-mappings now redirects to /login. Whole spec skipped (`test.skip`) until it comes back.
<!-- run-status:end -->

## Test Suite Information
- **Module:** Gateway › Chargeback Status Mappings (`/gateway/chargeback-status-mappings`)
- **Test File:** `tests/superadmin/gateway/chargebackstatusmappings.spec.ts`
- **Page Object:** `Pages/superadmin/gateway/ChargebackStatusMappingsPage.ts` (extends `GatewayPage`)
- **Locators:** `locators/superadmin/gateway/ChargebackStatusMappingsLocators.ts`
- **Total Test Cases:** 4 (PSGC001–PSGC004): 2 passing and 2 known bugs (`test.fail`, PSGC002, PSGC003)
- **Written:** 2026-11-06

## The page is broken on dev
- **It uses an old generated API client** (unlike every other Gateway page). Its routes no longer exist:
  - GET `/api/chargeback-status-mappings` → **404**
  - GET `/api/gateways/gateway` → **404**
- **What the user sees on opening:** two red toasts, "Failed to load chargeback status mappings" and "Failed to load gateways. Please try again.". The table says "No chargeback status mappings found.", and the gateway filter and form only offer their placeholders.
- **Saving can't work either.** The form needs a gateway, and none can be chosen; create / update / delete use the same legacy routes. No test saves a mapping.

## Feature Overview (from the page's source)
- **Toolbar:** "Add Mapping", Gateway filter (`#filterGateway`, "All Gateways") and "Reset Filters".
- **Table:** Gateway, Status (badge), Reference Field, Reference Value, Actions; 10 per page.
- **Modal "Create Chargeback Status Mapping":**
  - Gateway\* (select).
  - Status\*: In Progress (default), Merchant Response Needed, Represented, Resolved to Merchant, Resolved to Other.
  - Reference Field\* and Reference Value\*.
  - Save stays disabled while invalid.
  - Per the source, errors use the control name capitalised, e.g. "GatewayId is required" (not seen live).

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSGC001 | Layout | Title; breadcrumb Home > Gateway > Chargeback Status Mappings; Add Mapping enabled; filter "All Gateways"; Reset Filters; headers |
| 🐞 Bug | PSGC002 🐞 | Mappings load | **Expected:** the mappings GET succeeds with no error toast. **Actual:** GET `/api/chargeback-status-mappings` 404 and "Failed to load chargeback status mappings" |
| 🐞 Bug | PSGC003 🐞 | Gateway list | **Expected:** the filter lists the system's gateways (7 on dev). **Actual:** GET `/api/gateways/gateway` 404; only "All Gateways" |
| ✅ Automated | PSGC004 | Add form | Title "Create Chargeback Status Mapping"; gateway placeholder; the five statuses with In Progress selected; Save disabled; Cancel closes |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSGC002 | The page calls the non-existent `/api/chargeback-status-mappings` (404): mappings can't be listed, created, edited or deleted | 2026-11-06 |
| PSGC003 | The page calls the non-existent `/api/gateways/gateway` (404): no gateway can be chosen in the filter or the form | 2026-11-06 |

## Not Automated
- Create / edit / delete of a mapping: impossible while PSGC002–003 stand. Once fixed, they must be mocked like the other Gateway pages.
