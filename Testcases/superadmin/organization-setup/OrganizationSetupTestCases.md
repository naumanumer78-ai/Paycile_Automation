# Super Admin — Organization Setup Test Cases

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 55 · 🐞 Bug: 9 · 📝 Not automated: 3
> - **2026-12-15:** PSOH011 updated — the Deluxe Disbursement block is now one required "Disbursement Account" picker instead of three text fields; Create without it shows "Select a funding account." and sends nothing. PSOC001 fixed — "Organization Configuration" now appears twice (page title + card title); both are checked by area.
> - PSOH011: rewritten 2026-11-18 — Income accounts now require a Deluxe Disbursement block; the test checks its three fields are present and required (no values entered, nothing sent)
> - PSOH013: fixed 2026-11-18 — expected PUT body now includes `disbursementTypeId/disbursementId/disbursementDescription: null`
> - PSSC014: fixed 2026-11-18 — only 1 catalog service is left, so ticking it already selects all and "Select all" is gone; the test now uses Select all from 0 selected
> - PSOC002 / PSOC006 / PSOC007: 🐞 `test.fail()` since 2026-11-18 — the list API `GET /api/TenantSetup/getall-yardi-configuration` returns 404, so no org has a row
<!-- run-status:end -->

## Test Suite Information
- **Module:** Organization Setup (Super Admin / Finance Portal — org-scoped)
- **Framework:** Playwright with TypeScript
- **Test Files:** `tests/superadmin/organization-setup/organizationsetup.spec.ts` (PSOS), `tests/superadmin/organization-setup/organizationhierarchy.spec.ts` (PSOH), `tests/superadmin/organization-setup/servicecatalog.spec.ts` (PSSC), `tests/superadmin/organization-setup/platformfeerules.spec.ts` (PSPF), `tests/superadmin/organization-setup/organizationconfiguration.spec.ts` (PSOC)
- **Page Objects:** `OrganizationSetupPage.ts`, `OrganizationHierarchyPage.ts`, `ServiceCatalogPage.ts`, `PlatformFeeRulesPage.ts`, `OrganizationConfigurationPage.ts` (all under `Pages/superadmin/`)
- **Environment last verified:** Dev (`https://financeportal.dev.paycile.com`), 2026-11-03
- **Test org:** Nauman Umer Property (`config.superadminOrgs.readOnlyOrg`) — real data; every write is mocked
- **Page URL:** `/tenant-setup`
- **Related:** `OrganizationsTestCases.md` (PSOR, the platform-level `/tenants` list — a different page)

### Status as of 2026-11-03 — page redesigned
The page was **redesigned** after the July automation pass. A full run on 2026-11-03 failed 30 of 39 old tests. They were outdated, not flaky:

| Area | What changed | Action taken |
|------|--------------|--------------|
| Hub (`/tenant-setup`) | Heading "{Org} - Organization Setup" (was "- System Setup"), new subtitle, breadcrumb Home › Organization Setup (no "System"), new card set | PSOS001–003 rewritten; PSOS011–012 added |
| "No Active Organization" gate | A fresh context from `.auth/superadmin.json` already has an org active (Automation QA Org), so the gate can't be reached | PSOS004–010 **retired** |
| Platform Fee Rules | Add/Edit are full pages instead of modals; Gateway select removed; new Fee Label / Account columns; Disable has no confirm dialog | PSPF001–010 rewritten, PSPF011–018 added |
| Organization Properties (`/tenant-setup/tenant-properties`) | Card removed; route redirects to `/dashboard` | PSOP001–006 **retired**, spec + page object + locators deleted |
| Yardi Audit Logs (`/tenant-setup/yardi-audit-logs`) | Card removed; route redirects to `/dashboard` | PSYA001–007 **retired**, spec + page object + locators deleted |
| Organization Configuration (`/tenant-setup/tenant-configuration`) | Card removed, but the route still renders by direct URL (with an "An unexpected server error occurred." toast) | PSOC kept; **not yet updated**, see its section |
| New cards | Organization Hierarchy, Service Catalog, Organization Gateways | Hierarchy automated as PSOH001–018, Service Catalog as PSSC001–016; Gateways **not yet automated** (explored only, see Feature Overview) |

---

## Test Case Summary

| Status (2026-11-12) | Test ID | Test Name | Priority |
| --- | --- | --- | --- |
| ✅ Automated | PSOS001 | Hub shows "{Org} - Organization Setup" heading, subtitle, breadcrumb and exactly 4 cards in order | P1 |
| ✅ Automated | PSOS002 | Each card shows a "Configure" label and a "Setup" badge | P2 |
| ✅ Automated | PSOS003 | Each card navigates to its sub-route | P1 |
| 📝 Not automated | PSOS004–010 | "No Active Organization" gate and its sub-route deep-link gap | — |
| ✅ Automated | PSOS011 | Each sub-page's breadcrumb "Organization Setup" link returns to the hub | P2 |
| ✅ Automated | PSOS012 | Removed routes `tenant-properties` / `yardi-audit-logs` redirect to `/dashboard` | P3 |
| ✅ Automated | PSOH001 | Hierarchy loads with heading, List/Chart toggle, search and the org root's top-level children | P1 |
| ✅ Automated | PSOH002 | A container expands to show its children and collapses to hide them | P2 |
| ✅ Automated | PSOH003 | Containers have "Add account under this container"; income nodes don't | P2 |
| ✅ Automated | PSOH004 | More actions menu items differ for containers (Manage branding) and income accounts (Manage services); current status is disabled | P2 |
| ✅ Automated | PSOH005 | Search keeps matches and their ancestors; Clear search brings the tree back (collapsed) | P2 |
| ✅ Automated | PSOH006 | A search with no matches shows no nodes | P3 |
| ✅ Automated | PSOH007 | Chart view shows the same tree; List view switches back | P3 |
| ✅ Automated | PSOH008 | Add modal defaults to Container and changes its help text per account type | P2 |
| ✅ Automated | PSOH009 | Level Label default follows the parent level ("Divisions" under root, "Property" under a Division) | P3 |
| ✅ Automated | PSOH010 | Cancel closes the Add modal and sends nothing | P2 |
| ✅ Automated | PSOH011 | An Income account requires a Deluxe Disbursement account (funding-account picker) | P1 |
| 🐞 Bug | PSOH012 | Whitespace-only Name should not be submitted on Create | P2 |
| ✅ Automated | PSOH013 | Edit details opens pre-filled; Save Changes PUTs the edit | P1 |
| 🐞 Bug | PSOH014 | Whitespace-only Name should not be submitted on Edit | P2 |
| ✅ Automated | PSOH015 | Move excludes the account, its descendants and income accounts; PATCHes the new parent | P1 |
| ✅ Automated | PSOH016 | Set status applies immediately, **no confirmation** | P1 |
| ✅ Automated | PSOH017 | Delete confirms first; Cancel sends nothing; confirming sends DELETE | P1 |
| ✅ Automated | PSOH018 | Manage branding opens the container's branding modal; Cancel closes it | P3 |
| ✅ Automated | PSSC001 | Service Catalog loads with heading, org-specific description, search, both Add buttons and 6 columns | P1 |
| ✅ Automated | PSSC002 | Every row has a code, a name, a known Billing Type and Status | P2 |
| ✅ Automated | PSSC003 | Row menu lists Edit details / Deactivate / Delete | P2 |
| ✅ Automated | PSSC004 | Search matches code or name, case-insensitive; clearing restores the full list | P2 |
| 🐞 Bug | PSSC005 | A no-match search should not say "No services defined yet" | P3 |
| ✅ Automated | PSSC006 | Add Service modal shows all fields; Billing Type options, default Recurring | P2 |
| ✅ Automated | PSSC007 | Cancel closes Add Service and sends nothing | P2 |
| ✅ Automated | PSSC008 | Create Service POSTs the entered service + "Service created." toast | P1 |
| 🐞 Bug | PSSC009 | Whitespace-only Code and Name should not be submitted on Create | P2 |
| ✅ Automated | PSSC010 | Edit opens pre-filled with Code read-only; Save PUTs the edit (no `code`) | P1 |
| 🐞 Bug | PSSC011 | Whitespace-only Name should not be submitted on Edit | P2 |
| ✅ Automated | PSSC012 | Deactivate sends `isActive:false` immediately, **no confirmation** | P1 |
| ✅ Automated | PSSC013 | Delete confirms first; Cancel sends nothing; confirming sends DELETE | P1 |
| ✅ Automated | PSSC014 | System Catalog modal: "n of N selected" and the Add button label/enabled state track the selection; Select all / Clear all | P2 |
| ✅ Automated | PSSC015 | Adding a catalog service POSTs it + "Added 1 service to {Org}." | P1 |
| ✅ Automated | PSSC016 | Cancel in the System Catalog modal adds nothing | P2 |
| ✅ Automated | PSPF001 | List loads with heading, 9 columns, "Add Platform Fee Rule" button | P1 |
| ✅ Automated | PSPF002 | Rows show well-formed Fee Label / Payment Method / Account / Fee Type / Amount / Date / Status | P2 |
| ✅ Automated | PSPF003 | "Add Platform Fee Rule" opens the full-page Add form with all fields and defaults | P1 |
| ✅ Automated | PSPF004 | Fee Amount prefix switches between "$" and "%" with Fee Type | P3 |
| ✅ Automated | PSPF005 | "Create Rule" stays disabled until every required field (including Effective Date) is filled | P1 |
| ✅ Automated | PSPF006 | Cancel on the Add page returns to the list and sends nothing | P2 |
| ✅ Automated | PSPF007 | Each row has Edit Rule / Disable Platform Fee / Delete Rule icons | P2 |
| ✅ Automated | PSPF008 | Edit Rule opens the detail page (`/{id}?edit=true`) pre-filled with the row's data | P1 |
| ✅ Automated | PSPF009 | Delete Rule shows "Confirm Delete" naming the rule; confirming sends DELETE + toast | P1 |
| ✅ Automated | PSPF010 | Disable Platform Fee sends PUT `isActive:false` immediately, **no confirmation** | P2 |
| ✅ Automated | PSPF011 | Fee Amount 0 or negative keeps "Create Rule" disabled | P2 |
| ✅ Automated | PSPF012 | Percentage > 100 shows "Percentage cannot exceed 100%" and disables Create; 100 is allowed | P2 |
| ✅ Automated | PSPF013 | Expiration before Effective shows an error and disables Create; same day allowed | P2 |
| ✅ Automated | PSPF014 | Create Rule POSTs the entered rule + "created successfully" toast | P1 |
| ✅ Automated | PSPF015 | Save Changes on the edit page PUTs the edit + "updated successfully" toast | P1 |
| ✅ Automated | PSPF016 | Cancelling the detail page's Delete confirmation sends nothing | P2 |
| ✅ Automated | PSPF017 | "Back to Platform Fee Rules" on the Add page returns to the list | P3 |
| 🐞 Bug | PSPF018 | "Apply To" options should not show empty "()" codes | P3 |
| ✅ Automated | PSOC001–007 | Organization Configuration (orphaned route) | — |
| 📝 Not automated | PSOP001–006 | Organization Properties | — |
| 📝 Not automated | PSYA001–007 | Yardi Audit Logs | — |

---

## Feature Overview

Reached from the sidebar's **ORG MANAGEMENT → Organization Setup** link (`a.sidebar-link`, scoped because the breadcrumb renders a link with the same name). The page is org-scoped and uses the org selected in the header switcher.

- **Heading:** "{Organization Name} - Organization Setup"; subtitle "Configure organization settings and business rules for your organization"; breadcrumb Home › Organization Setup.
- **Cards:** each is a `div[role="button"][aria-label="Navigate to {X} setup"]` with an icon, an h5 title, a description, a "Configure" label and a "Setup" badge.

  | Card | Description | Route |
  |------|-------------|-------|
  | Organization Hierarchy | Build and manage your organization's account hierarchy | `/tenant-setup/organization-accounts` |
  | Service Catalog | Define reusable services (parking, late fees, etc.) to enable on income accounts | `/tenant-setup/service-definitions` |
  | Platform Fee Rules | Configure platform fee calculations and allocation rules | `/tenant-setup/platform-fee-rules` |
  | Organization Gateways | Associate gateways with current organization. | `/tenant-setup/tenant-gateways` |

### Not yet automated — exploration notes (2026-11-03, Nauman Umer Property)
- **Organization Gateways:** table columns ID, Gateway, Account, Display Name, Secret URL, Status, Actions (Edit / Delete). The "Add Organization Gateway" modal has Gateway* (select), Account (Org-wide or a container account), Display Name, Secret URL, an Active checkbox, and "Create", which is disabled until a gateway is chosen.

### Platform Fee Rules — API (for mocks)
- List: `GET /api/v1/tenants/organizations/{orgId}/partner-fees`
- Detail: `GET /api/v1/tenants/partner-fees/{id}`
- Create: `POST /api/v1/tenants/partner-fees`
- Update / Disable: `PUT /api/v1/tenants/partner-fees/{id}`, full body; Disable sends the rule with `isActive:false`
- Delete: `DELETE /api/v1/tenants/partner-fees/{id}`
- Body shape: `{ organizationId, accountId (null = org-wide), gatewayPaymentMethodId, feeLabel, feeType: "Fixed"|"Percentage", feeAmount, minimumFee, maximumFee, effectiveDate: "YYYY-MM-DD", expirationDate, isActive }`

`PlatformFeeRulesPage.interceptFeeWrites()` matches `**/api/v1/tenants/**partner-fees**`, lets GETs through, and records and fulfills everything else. `removeMocks()` runs in `afterEach` because routes on `sharedPage` would otherwise leak into the next test.

---

## Notes
- **Disable has no confirmation (changed in the redesign).** The July version showed a "Confirm" dialog with Yes/Cancel before toggling. Now the row's "Disable Platform Fee" icon and the detail page's "Disable Platform Fee Rules" button both fire the PUT immediately. Never click either one without `interceptFeeWrites()`. Delete still confirms.
- **Status is CSS-uppercased.** The table cell's `innerText` returns "ACTIVE" but its `textContent` is "Active". `getRowSummary()` reads `textContent`. This is the same trap as on Account Info.
- **Heading collisions:** "Platform Fee Rules" also matches the empty-state heading "No Platform Fee Rules Found", and "Platform Fee Rule Detail" also matches the card heading "Platform Fee Rule Details". Both lookups use `exact: true`.
- **Detail page:** `/platform-fee-rules/{id}?edit=true` opens straight into the edit form. After a save it switches to read-only view, with Edit / Disable / Delete / Back actions in the side panel.
- **Apply To bug (PSPF018):** every account option renders an empty code in parentheses, e.g. "Commercial ()", "Income ()". Nauman Umer Property has 6 accounts named "Income"/"income", so they can't be told apart in the dropdown. Kept as `test.fail()`.
- **Client-side validation is solid on this page.** Create stays disabled for an amount of 0, a negative amount, a percentage over 100 and an expiration before the effective date, with inline messages for the last two. Contrast with PSOC004, which has no client-side gating.
- **Org-switch persistence:** the active org now survives across browser contexts, so a fresh context is no longer a "no org" state. Any other suite that relied on that, such as Properties Setup's PSPS001–003 gate tests, may break the same way.

---

## Test Cases — Hub

### ✅ Automated [2026-11-12] PSOS001 — Hub heading, subtitle, breadcrumb and 4 cards
**Steps:** Switch to the test org, then click the Organization Setup sidebar link.
**Expected:** Heading "Nauman Umer Property - Organization Setup"; subtitle as above; the breadcrumb has a Home link and contains "Organization Setup"; exactly the 4 cards in the table above, in that order, each with its title and description.

### ✅ Automated [2026-11-12] PSOS002 — Configure label and Setup badge
**Expected:** Every card contains the exact texts "Configure" and "Setup".

### ✅ Automated [2026-11-12] PSOS003 — Card navigation
**Steps:** For each card, return to the hub from the sidebar and click the card.
**Expected:** The URL ends with the card's route.

### ✅ Automated [2026-11-12] PSOS011 — Breadcrumb back to the hub
**Steps:** For each card, open its sub-page and click the breadcrumb's "Organization Setup" link.
**Expected:** The URL ends with `/tenant-setup` and the org heading is visible.

### ✅ Automated [2026-11-12] PSOS012 — Removed routes redirect
**Steps:** Navigate directly to `/tenant-setup/tenant-properties` and to `/tenant-setup/yardi-audit-logs`.
**Expected:** Each lands on `/dashboard`.

### 📝 Not automated [2026-11-12] PSOS004–010 — Retired
These covered the "No Active Organization" gate on `/tenant-setup` and the July finding that deep-linking to sub-routes skipped it. Both were tested from a fresh browser context, which now already has an org active, so the gate is unreachable. Revive them if a way to clear the active org is found, such as a logout/login that resets it or an API.

---

## Test Cases — Organization Hierarchy (`/tenant-setup/organization-accounts`)

Automated 2026-11-03 against Nauman Umer Property's real account tree. Every write is mocked by `OrganizationHierarchyPage.interceptAccountWrites()`, which matches `**/api/v1/accounts**`, lets GETs through, and records and fulfills everything else. `removeMocks()` runs in `afterEach`.

**Page:** heading "Organization Hierarchy", description "Build your organization's account hierarchy. Container accounts organize the structure; Income and Expense accounts are where contracts attach.", a List/Chart toggle (`group "View mode"`), and a "Search by name or code..." box. The tree loads with the root expanded and everything below the first level collapsed. Each node shows its name, a level badge (Organization / Divisions / Property…) and a type badge for Income/Expense accounts; Archived accounts get an "Archived" badge.

**Data used:** root "Nauman Umer Property" → Commercial (Divisions, contains the income account "Testing"), Residential (contains the containers Sub Residential › sub sub child and child residential), Bahria Heights, and the income account "Direct Org Income Account" directly under the root.

**API (for mocks):** tree `GET /api/v1/accounts/tree`; create `POST /api/v1/accounts` `{name, code, levelName, accountType, parentAccountId}`; edit `PUT /api/v1/accounts/{id}` `{name, code, levelName}`; move `PATCH /api/v1/accounts/{id}/parent` `{newParentAccountId}`; status `PATCH /api/v1/accounts/{id}/status` `{status, applyToDescendants:false}`; delete `DELETE /api/v1/accounts/{id}`. Toasts: "Account created.", "Account updated.", "Account moved.", "Status updated to {X}.", "Account deleted."

### Notes
- **Set status has no confirmation**, and the menu is offered on the **root org node** too: one click on "Set status: Archived" on the root would archive the whole organization. Never click a Set status item unmocked. Delete does confirm: `Delete "{name}"? This will soft-delete the account. It's blocked if this account still has active descendants.`
- **Name\* has no client-side validation (PSOH012/014).** Create Account / Save Changes are never disabled, and a whitespace-only name is trimmed and sent as `name:""`. Server behavior is unconfirmed because the call was mocked.
- **Clear search collapses everything:** after Clear search the tree returns fully collapsed, root included, unlike a fresh load. A no-match search shows an empty area with no "no results" message. Both are minor UX points, documented rather than failed.
- **Move:** options are every container except the account itself and its descendants, plus "— No parent (root container) —". Move Account stays enabled even when the current parent is still selected, so a no-op move can be submitted.
- **Expand/collapse chevrons have no accessible name.** `toggleNode()` uses the first button on the row.
- **Level Label suggestion:** pre-filled from the level being added to: "Divisions" under the root, "Property" under a Division.

### ✅ Automated [2026-11-12] PSOH001 — Page load
**Expected:** heading, description, List/Chart toggle and search are visible; the root has the "Organization" badge; Commercial, Residential, Bahria Heights and Direct Org Income Account are visible.

### ✅ Automated [2026-11-12] PSOH002 — Expand / collapse
**Expected:** "Testing" is hidden on load; clicking Commercial's chevron shows it; clicking again hides it.

### ✅ Automated [2026-11-12] PSOH003 — Add button only on containers
**Expected:** Commercial has "Add account under this container"; Direct Org Income Account has only "More actions".

### ✅ Automated [2026-11-12] PSOH004 — More actions menu
**Expected:** Container menu: Edit details, Move to another parent, Manage branding, Set status: Active (disabled, the current status), Set status: Inactive, Set status: Archived, Delete. The income account's menu is the same but has Manage services in place of Manage branding.

### ✅ Automated [2026-11-12] PSOH005 — Search and clear
**Expected:** Searching "Bahria Heights" shows it and the root, and hides Commercial. Clear search empties the box and brings back a collapsed tree; expanding the root shows Commercial and Direct Org Income Account again.

### ✅ Automated [2026-11-12] PSOH006 — No-match search
**Expected:** No nodes (no "More actions" buttons) are shown.

### ✅ Automated [2026-11-12] PSOH007 — Chart view
**Expected:** Chart view renders the root, Commercial and Testing as nested list items with no "Add account" buttons; List view brings the tree controls back.

### ✅ Automated [2026-11-12] PSOH008 — Add modal account types
**Expected:** Opening Add under the root shows `Add Account Under "Nauman Umer Property"`, with Container checked and Level Label "Divisions". Selecting each type checks it and shows its help text (Container: "Groups accounts together — cannot hold contracts directly."; Income: "Holds income contracts (rent, fees, etc.)."; Expense: "Holds expense contracts (payroll, vendors, etc.).").

### ✅ Automated [2026-11-12] PSOH009 — Level Label default under a Division
**Expected:** Add under Commercial pre-fills Level Label "Property".

### ✅ Automated [2026-11-12] PSOH010 — Cancel
**Expected:** The modal closes and no write is sent.

### ✅ Automated [2026-12-15] PSOH011 — Income account: Deluxe Disbursement account required
**Steps:**
1. Open Add Account under Commercial and choose Income.
2. Check the "Deluxe Disbursement (Income DDA)" block.
3. Fill only Name `PSOH011 Income` and Code `P11`, then click Create Account.
4. Cancel.
**Expected:** The block shows a "Disbursement Account *" picker reading "Select a funding account". Create Account shows "Select a funding account." and nothing is sent. Cancel closes the modal.
*(Updated 2026-12-15: the three text fields (Disbursement ID / Type ID / Description) were replaced by one funding-account picker (`#incomeDisbursementAccount`, options from `GET /portal/api/v1/system/merchant-disbursements`). The picked account's ID, Type ID and Description are saved together. Nauman Umer Property currently has no funding accounts ("No Deluxe funding accounts are available for this organization." + Refresh), so no account is picked. First rewritten 2026-11-18, when the fields became required.)*

### 🐞 Bug [2026-11-12] PSOH012 — Whitespace name on Create (known bug)
**Expected (correct):** nothing is sent. **Actual:** `POST` with `name:""`. Kept as `test.fail()`.

### ✅ Automated [2026-11-18] PSOH013 — Edit (mocked)
**Expected:** "Edit Account" opens pre-filled (Name "Commercial", Level Label "Divisions"). Saving sends exactly `{name:"Commercial PSOH013", code:"P13", levelName:"Divisions", disbursementTypeId:null, disbursementId:null, disbursementDescription:null}` via `PUT /accounts/{id}` and shows "Account updated.". *(The three disbursement fields were added to the PUT on 2026-11-18.)*

### 🐞 Bug [2026-11-12] PSOH014 — Whitespace name on Edit (known bug)
**Expected (correct):** nothing is sent. **Actual:** `PUT` with `name:""`. Kept as `test.fail()`.

### ✅ Automated [2026-11-12] PSOH015 — Move (mocked)
**Expected:** `Move "Residential"` lists the root option and Bahria Heights, but not Residential, its descendants (Sub Residential, sub sub child, child residential) or the income account. Moving to Bahria Heights sends `PATCH /accounts/{id}/parent` with a numeric `newParentAccountId` and shows "Account moved.".

### ✅ Automated [2026-11-12] PSOH016 — Set status (mocked)
**Expected:** "Set status: Inactive" on Direct Org Income Account opens no dialog, sends `PATCH /accounts/{id}/status` `{status:"Inactive", applyToDescendants:false}` and shows "Status updated to Inactive.".

### ✅ Automated [2026-11-12] PSOH017 — Delete (mocked)
**Expected:** The dialog shows `Delete "Direct Org Income Account"?` and "This will soft-delete the account."; Cancel sends nothing. Confirming sends `DELETE /accounts/{id}` and shows "Account deleted.".

### ✅ Automated [2026-11-12] PSOH018 — Manage branding
**Expected:** Commercial's "Manage branding" opens "Branding — Commercial" with a "Use Parent Branding" toggle; Cancel closes it with no write.

---

## Test Cases — Service Catalog (`/tenant-setup/service-definitions`)

Automated 2026-11-03 against Nauman Umer Property's real catalog (13 services, all Active, e.g. APPLICATION_FEE, LATE_FEE "Late Fee", NSF_FEE, RENT, STORAGE). Every write is mocked by `ServiceCatalogPage.interceptServiceWrites()`, which matches `**/api/v1/service-definitions**`, lets GETs through, and records and fulfills everything else. `removeMocks()` runs in `afterEach`.

**Page:** card heading "Your Organization's Service Catalog"; description "Define the reusable services (income line items) {Org} offers, such as parking, late fees, or application fees. Enable them on individual income accounts from the Organization Hierarchy screen."; a "Search by code or name..." box; "Add from System Catalog" and "Add Service" buttons. Columns: Code, Name, Billing Type, Unit of Measure, Status, Actions (a "More actions" menu).

**API (for mocks):** create `POST /api/v1/service-definitions` `{code, name, description, defaultBillingType: "Recurring"|"OneTime"|"RecurringOrOneTime"|"UsageBased", defaultUnitOfMeasure}`. The System Catalog add sends one such POST per picked service. Edit / Deactivate: `PUT /api/v1/service-definitions/{id}` `{name, description, defaultBillingType, defaultUnitOfMeasure, isActive}` (no `code`). Delete: `DELETE /api/v1/service-definitions/{id}`. Toasts: "Service created.", "Service updated.", "Service deactivated.", "Service deleted.", "Added N service(s) to {Org}.".

### Notes
- **Deactivate has no confirmation** (PSSC012). Delete confirms with `Delete "{name}"? This will soft-delete the catalog entry. It's blocked if this service is still assigned to an account — deactivate it instead.`
- **Code is read-only in Edit** and isn't sent on PUT. An earlier probe that only checked `disabled` wrongly suggested it was editable but dropped; it's `readonly`.
- **No client-side validation on Code\* / Name\*** (PSSC009/011). Whitespace-only values are sent as `""`. Server behavior is unconfirmed because the call was mocked.
- **Misleading empty state** (PSSC005): a no-match search shows "No services defined yet. Add one from the system catalog or create your own."
- **Not covered:** the Activate path for an inactive service, since the org has no inactive services; duplicate-code handling (no client-side warning was seen, and server behavior was not tested).

### ✅ Automated [2026-11-12] PSSC001 — Page load
**Expected:** card heading, a description containing the org name, search, both Add buttons and all 6 column headers are visible.

### ✅ Automated [2026-11-12] PSSC002 — Row values
**Expected:** every row has a non-empty Code and Name, a Billing Type from {Recurring, One-Time, Recurring or One-Time, Usage-Based}, and Status Active or Inactive.

### ✅ Automated [2026-11-12] PSSC003 — Row menu
**Expected:** LATE_FEE's menu is exactly Edit details, Deactivate, Delete.

### ✅ Automated [2026-11-12] PSSC004 — Search
**Expected:** "late" → only LATE_FEE (matches the name, case-insensitive); "NSF_" → only NSF_FEE (matches the code); emptying the box restores the original list in order.

### 🐞 Bug [2026-11-12] PSSC005 — No-match message (known bug)
**Expected (correct):** no rows and no "No services defined yet" text. **Actual:** that message is shown. Kept as `test.fail()`.

### ✅ Automated [2026-11-12] PSSC006 — Add Service modal
**Expected:** "Add Service" shows Code*, Name*, Description, Default Billing Type* (options Recurring / One-Time / Recurring or One-Time / Usage-Based, default Recurring), Default Unit of Measure, and "Create Service".

### ✅ Automated [2026-11-12] PSSC007 — Cancel
**Expected:** the modal closes and no write is sent.

### ✅ Automated [2026-11-12] PSSC008 — Create (mocked)
**Expected:** exactly `{code:"PSSC008", name:"PSSC008 Service", description:"Automated", defaultBillingType:"OneTime", defaultUnitOfMeasure:"Space"}` is POSTed, and "Service created." appears.

### 🐞 Bug [2026-11-12] PSSC009 — Whitespace on Create (known bug)
**Expected (correct):** nothing is sent. **Actual:** POST with `code:""`, `name:""`.

### ✅ Automated [2026-11-12] PSSC010 — Edit (mocked)
**Expected:** "Edit Service" is pre-filled (Code LATE_FEE, readonly; Name "Late Fee"; Active checked). Saving a new name PUTs `{name:"Late Fee PSSC010", isActive:true, …}` with no `code` key, and "Service updated." appears.

### 🐞 Bug [2026-11-12] PSSC011 — Whitespace on Edit (known bug)
**Expected (correct):** nothing is sent. **Actual:** PUT with `name:""`.

### ✅ Automated [2026-11-12] PSSC012 — Deactivate (mocked)
**Expected:** no dialog; one PUT with `{name:"Late Fee", isActive:false}`; "Service deactivated.".

### ✅ Automated [2026-11-12] PSSC013 — Delete (mocked)
**Expected:** the dialog shows `Delete "Late Fee"?` and the soft-delete message; Cancel sends nothing; confirming sends `DELETE /service-definitions/{id}` and shows "Service deleted.".

### ✅ Automated [2026-11-18] PSSC014 — System Catalog selection
**Steps:** Open Add from System Catalog; click "Select all"; click "Clear all"; tick the first service; untick it.
**Expected:** It opens at "0 of N selected" with "Add Services" disabled. "Select all" shows "N of N" and "Add N Services", and the link becomes "Clear all" ("Select all" is gone). "Clear all" goes back to 0 selected with Add disabled. Ticking one shows "1 of N selected" and an enabled "Add 1 Service". N was 2 on 2026-11-03 and is 1 on 2026-11-18 (UTILITY_REIMB only); with N = 1 ticking the service already selects everything, which is why Select all is now used from 0 selected.

### ✅ Automated [2026-11-12] PSSC015 — System Catalog add (mocked)
**Expected:** one POST with the picked service's non-empty code and name, and the toast "Added 1 service to Nauman Umer Property.".

### ✅ Automated [2026-11-12] PSSC016 — System Catalog cancel
**Expected:** with one service ticked, Cancel closes the modal and sends nothing.

---

## Test Cases — Platform Fee Rules (`/tenant-setup/platform-fee-rules`)

All tests run against Nauman Umer Property's real rules (4 org-wide Deluxe_testing rules on 2026-11-03), and assertions are structural so they hold as the data changes. Every write is mocked.

### ✅ Automated [2026-11-12] PSPF001 — List page
**Expected:** Heading "Platform Fee Rules"; columns Fee Label, Payment Method, Account, Fee Type, Fee Amount, Effective Date, Expiration Date, Status, Actions; an "Add Platform Fee Rule" button.

### ✅ Automated [2026-11-12] PSPF002 — Row values
**Expected (first row):** non-empty Fee Label; Payment Method in "{Gateway} — {Method}" format; non-empty Account ("All" for org-wide); Fee Type Fixed or Percentage; Fee Amount "$x.xx" for Fixed or "x%" for Percentage; Effective Date M/D/YYYY; Status Active or Inactive.

### ✅ Automated [2026-11-12] PSPF003 — Add page
**Steps:** Click "Add Platform Fee Rule".
**Expected:** URL `/platform-fee-rules/add`; heading "Add Platform Fee Rule"; a breadcrumb link back to Platform Fee Rules; fields Apply To (defaults to "All Accounts (Organization-Wide Rule)"), Payment Method*, Fee Label*, Status (Active, checked), Fee Type*, Fee Amount*, Effective Date*, Expiration Date; the org-wide info note; buttons Create Rule, Cancel and Back to Platform Fee Rules.

### ✅ Automated [2026-11-12] PSPF004 — Fee Amount prefix
**Expected:** The prefix is "$" by default, "%" after choosing Percentage, and "$" again after choosing Fixed Amount.

### ✅ Automated [2026-11-12] PSPF005 — Required-field gating
**Expected:** Create Rule is disabled when the form is empty, still disabled with every field except Effective Date filled, and enabled once Effective Date is set.

### ✅ Automated [2026-11-12] PSPF006 — Cancel
**Expected:** After filling a valid rule and clicking Cancel, the URL is back on the list and no partner-fees write was sent.

### ✅ Automated [2026-11-12] PSPF007 — Row action icons
**Expected:** Every row has buttons titled "Edit Rule", "Disable Platform Fee" and "Delete Rule" (mdi pencil / pause-circle / delete icons).

### ✅ Automated [2026-11-12] PSPF008 — Edit pre-fill
**Steps:** Click Edit Rule on the first row.
**Expected:** URL `/platform-fee-rules/{id}?edit=true`; heading "Platform Fee Rule Detail"; Fee Label, Payment Method, Fee Type, Fee Amount (compared numerically) and Effective Date (as ISO) match the row.

### ✅ Automated [2026-11-12] PSPF009 — Delete (mocked)
**Expected:** Clicking Delete Rule opens a "Confirm Delete" dialog reading `Are you sure you want to delete "{Fee Label}"?`, with nothing sent yet. Confirming sends one `DELETE /tenants/partner-fees/{id}` and shows the toast "Platform fee rule deleted successfully."

### ✅ Automated [2026-11-12] PSPF010 — Disable without confirmation (mocked)
**Expected:** Clicking Disable Platform Fee on an Active rule opens no dialog and immediately sends one PUT whose body has the same feeLabel and `isActive:false`. The test skips if the first rule isn't Active.

### ✅ Automated [2026-11-12] PSPF011 — Amount ≤ 0
**Expected:** With an otherwise valid form, an amount of 0 or -5 disables Create Rule.

### ✅ Automated [2026-11-12] PSPF012 — Percentage over 100
**Expected:** Percentage 150 shows "Percentage cannot exceed 100%" and disables Create. At 100 the error is gone and Create is enabled.

### ✅ Automated [2026-11-12] PSPF013 — Expiration before Effective
**Expected:** Effective 2026-12-01 with Expiration 2026-11-01 shows "Expiration date must be on or after the effective date" and disables Create. With the same date for both, the error is gone and Create is enabled.

### ✅ Automated [2026-11-12] PSPF014 — Create (mocked)
**Expected:** One POST with `accountId:null, feeLabel, feeType:"Fixed", feeAmount:1, effectiveDate:"2026-12-01", expirationDate:null, isActive:true`, and the toast "Platform fee rule created successfully."

### ✅ Automated [2026-11-12] PSPF015 — Save Changes (mocked)
**Expected:** After editing Fee Label on the edit page, one PUT carrying the new label is sent and the toast "Platform fee rule updated successfully." appears.

### ✅ Automated [2026-11-12] PSPF016 — Detail-page Delete, cancelled
**Expected:** "Delete Platform Fee Rules" opens the same Confirm Delete dialog; Cancel closes it and nothing is sent.

### ✅ Automated [2026-11-12] PSPF017 — Back to list
**Expected:** On the Add page, "Back to Platform Fee Rules" returns to the list.

### 🐞 Bug [2026-11-12] PSPF018 — Apply To labels (known bug)
**Expected (correct behavior):** No Apply To option ends in an empty "()".
**Actual:** All account options do, e.g. "Income ()". Kept as `test.fail()`.

---

## Organization Configuration (`/tenant-setup/tenant-configuration`) — orphaned route

**⚠️ Needs update (2026-11-03).** This card was removed from the hub, but the route still renders by direct URL: heading "Organization Configuration", an "Add Configuration" button, columns API Base Address / API Token / Creation Time / Actions. It also shows the toast **"An unexpected server error occurred."** Neither Automation QA Org (which the spec uses) nor Nauman Umer Property has a configuration row, so the row-based cases PSOC002, PSOC006 and PSOC007 fail with "No Yardi configuration found." PSOC001, 003, 004 and 005 still pass. **Update 2026-11-18:** the empty table is caused by the list API itself — `GET /api/TenantSetup/getall-yardi-configuration` returns **404** in every org. PSOC002, PSOC006 and PSOC007 are now `test.fail()` (PSOC007 first checks for the empty-table text so it fails fast instead of timing out). Check with the dev team whether this page is deprecated: if it is, retire PSOC; if the API comes back, the three tests will report "expected to fail but passed".

| Status (2026-11-12) | Test ID | Test Name | Status 2026-11-03 |
| --- | --- | --- | --- |
| ✅ Automated | PSOC001 | Page loads with heading, columns, "Add Configuration" button | ✅ Passing |
| 🐞 Automated as `test.fail()` — list API 404 | PSOC002 | API Token shows a masked value with a "Toggle visibility" icon | ✘ No rows |
| ✅ Automated | PSOC003 | Add modal shows API Base Address and API Token fields | ✅ Passing |
| ✅ Automated | PSOC004 | "Create" is enabled even with empty fields (no client-side gating) | ✅ Passing |
| ✅ Automated | PSOC005 | Cancel closes the modal | ✅ Passing |
| 🐞 Automated as `test.fail()` — list API 404 | PSOC006 | Rows show only an Edit action (no Delete) | ✘ No rows |
| 🐞 Automated as `test.fail()` — list API 404 | PSOC007 | Edit opens pre-filled with the existing API Base Address | ✘ No rows |

The detailed July write-ups of these cases are in this file's history. Behavior notes still worth keeping: "Create" is never disabled (PSOC004). Don't submit an empty or invalid config, because the page has no Delete to clean it up.

---

## Retired — Organization Properties (PSOP001–006) and Yardi Audit Logs (PSYA001–007)
Both routes now redirect to `/dashboard` (PSOS012), and their cards are gone. `tenantproperties.spec.ts`, `yardiauditlogs.spec.ts`, `TenantPropertiesPage.ts`, `YardiAuditLogsPage.ts` and both locator files were deleted on 2026-11-03. They had also never been migrated off the deleted "Vandelay Residential" org. Properties management is still covered by Properties Setup (PSPP, `PropertiesSetupTestCases.md`).
