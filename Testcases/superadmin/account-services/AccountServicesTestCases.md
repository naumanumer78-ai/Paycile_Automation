# Super Admin — Account Services Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev; PSAS004 and PSAS025 fixed and re-run 2026-11-13):** ✅ Automated: 32
> - **2026-12-15:** PSAS022 updated. Suggested Unit Price now blocks the minus sign itself: typing "-5" leaves "5" and ArrowDown stops at 0, so its "Must be 0 or greater" can't be reached. The test checks that block, and checks the error on a negative Minimum Quantity (the quantity fields still accept negatives). Unit Price is optional, so a blank price still submits.
<!-- run-status:end -->

## Test Suite Information
- **Module:** Account Services (Super Admin portal, org-scoped; sidebar ACCT MANAGEMENT › Account Services)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/account-services/accountservices.spec.ts`
- **Page Object:** `Pages/superadmin/account-services/AccountServicesPage.ts`
- **Locators:** `locators/superadmin/account-services/AccountServicesLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl` = `https://kind-sea-082dc180f.7.azurestaticapps.net`)
- **Page URL:** `/account-services`
- **Total Test Cases:** 32
- **Created:** 2026-10-29

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 32 | PSAS001–PSAS032 |

Last run 2026-10-29: 32/32 as expected (31 passed, 1 known bug failed as expected). PSAS022 and PSAS030 were re-run individually after small fixes. 2026-11-13: PSAS025 was reclassified from bug to passing after manual testing showed the server rejects min > max. The earlier result came from the mocked POST.

## Test Data and Write Policy
- **Read org:** `config.superadminOrgs.readOnlyOrg` = **"Nauman Umer Property"**. Most tests use its income account **"Direct Org Income Account"**. That account sits directly under the org and has DELIVERY, LATE_FEE and RENT assigned on 2026-10-29.
- **Empty state is mocked:** `mockTreeWithoutIncomeAccounts()` removes every Income node from the read org's real `/accounts/tree` GET. PSAS004 uses it. No org on dev stays empty reliably: Automation QA Org was empty until 2026-11-13, when it had 20 income accounts.
- **One real write: PSAS025.** It sends a real min > max POST on `config.superadminOrgs.writableOrg` ("Automation QA Org"), account **"def"** under "Automation QA Org › sub QA org". The form has no min/max check; the server rejects it with "MinimumQuantity cannot exceed MaximumQuantity." A mock would hide that rejection.
- **Every other write is mocked.** Assign, Save Changes, Deactivate, Activate and Remove are all answered by `interceptServiceWrites()`. It records non-GET calls to `/api/v1/accounts/{id}/services**` and returns a fake success.
  - The panel reloads the real list after each mocked write, so rows don't change. Tests assert on the request sent and on the toast.
- **Deactivate and Activate have no confirmation.** One click sends the PUT, so never click either without the mock.
- **States the real data doesn't have** (inactive rows, prices) come from `mockServicesList()`. It rewrites the real GET response for one account.
- **Expected values come from the API, not hard-coded lists.** The account tree (`GET /accounts/tree`) and each account's services (`GET /accounts/{id}/services`) are captured from the responses the page itself makes.

## Feature Overview
- **Layout:**
  - Page title "Account Services" with breadcrumb Home > Account Services.
  - Two panes. The left card (also titled "Account Services") holds the income account picker.
  - The right pane shows "Select an income account to manage its services." until an account is picked.
- **Picker:**
  - Only accounts with `accountType: "Income"` are listed.
  - They're grouped by parent account. The header text is the parent name, upper-cased by CSS. The header's `title` attribute holds the full path, e.g. "Nauman Umer Property › Commercial".
  - Names repeat: Residential has two accounts both called "Income".
- **Search ("Search by name or code..."):**
  - Filters on the client side, case-insensitively, and trims surrounding spaces.
  - Matches the account name and the parent group name.
  - No match shows "No income accounts found."
- **Services panel:**
  - Shows the account name (h5) and its full path.
  - Below them: the description text, an **Add Service** button, and a table with Code, Name, Billing Type, Unit Price, Status and Actions.
  - Billing types map from the API: `OneTime` → "One-Time", `RecurringOrOneTime` → "Recurring or One-Time", `UsageBased` → "Usage-Based".
  - Unit Price shows as `$1,234.50`, or `-` when null.
  - Status is a green Active badge or a grey Inactive badge.
- **Row menu ("More actions"):**
  - Active rows: Edit details / Deactivate / Remove.
  - Inactive rows: Edit details / Activate / Remove.
- **Add Service:**
  - Opens an inline form that replaces the table, not a modal.
  - Fields: Catalog Service* (lists only services not yet assigned, as "CODE — Name"), Display Name (max 100, with counter), Billing Type* (default Recurring), Description (max 500), Unit of Measure (max 50), Suggested Unit Price, Minimum Quantity, Maximum Quantity.
  - Picking a catalog service sets Billing Type to that service's type.
  - Submitting sends `POST /accounts/{id}/services` and shows the toast "Service assigned to account."
- **Edit details:**
  - Same form, with Catalog Service as a read-only text box, an Active checkbox, and Save Changes.
  - Saving sends `PUT /accounts/{id}/services/{accountServiceId}` and shows "Account service updated."
- **Deactivate / Activate:** send a PUT with `isActive:false` / `true` immediately, then show "Service deactivated for this account." / "Service activated for this account."
- **Remove:**
  - Shows an inline red alert in the panel: "Remove <name> from this account?" with **Yes, remove** and **Cancel**.
  - **Yes, remove** sends `DELETE /accounts/{id}/services/{accountServiceId}` and shows "Service removed from account."

## Test Cases

### Layout & navigation
| Status (2026-11-12) | ID | Title | Steps | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSAS001 | Page layout | Switch to read org, open Account Services from the sidebar | Page title and card title "Account Services", breadcrumb Home > Account Services, helper text, search box, empty detail text, no services panel |
| ✅ Automated | PSAS002 | Sidebar link route | Click the sidebar link | URL path is `/account-services` |
| ✅ Automated | PSAS003 | Picker matches account tree | Open page and compare with `/accounts/tree` | Every Income account is listed under a header whose title is its parent path; no extra accounts or groups |
| ✅ Automated | PSAS004 | Empty org (mocked) | Mock `/accounts/tree` with Income nodes removed, open page | Tree has no Income accounts; "No income accounts found." shown, no account buttons, empty detail pane |

### Search
| Status (2026-11-12) | ID | Title | Steps | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSAS005 | Partial, case-insensitive name | Search "TESTING" | Exactly the accounts whose name contains "testing" ("Testing", "Add testing") |
| ✅ Automated | PSAS006 | Matches parent group | Search "Commercial" | Only the accounts under "Nauman Umer Property › Commercial" and that one group |
| ✅ Automated | PSAS007 | Trims spaces | Search "   Direct Org Income Account   " | Only "Direct Org Income Account" |
| ✅ Automated | PSAS008 | No match | Search "zzz-no-such-account" | "No income accounts found.", no buttons |
| ✅ Automated | PSAS009 | Clear restores list | Search no-match, then clear | All income accounts listed again |

### Selecting an account
| Status (2026-11-12) | ID | Title | Steps | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSAS010 | Selection and panel header | Select "Direct Org Income Account" | Button has `active` class (only one active); panel shows name, "Nauman Umer Property › Direct Org Income Account", description and Add Service; empty-pane text gone |
| ✅ Automated | PSAS011 | Table columns | Select account | Headers: Code, Name, Billing Type, Unit Price, Status, Actions |
| ✅ Automated | PSAS012 | Rows match API | Select account, compare with `/accounts/{id}/services` | Same codes in order; Name = displayName or name; Billing Type label mapped; Status Active/Inactive from `isActive` |
| ✅ Automated | PSAS013 | Switching accounts | Select Direct Org Income Account, then "Testing" (Commercial) | Header and rows switch to Testing's services; one active button |
| ✅ Automated | PSAS014 | Unit Price formatting | Mock first service price 1234.5, others null | First row "$1,234.50", second row "-" |
| ✅ Automated | PSAS015 | Inactive service | Mock first service inactive | Grey "Inactive" badge; menu: Edit details, Activate, Remove |
| ✅ Automated | PSAS016 | Active row menu | Open More actions on an active row | Green "Active" badge; menu: Edit details, Deactivate, Remove |

### Add Service
| Status (2026-11-12) | ID | Title | Steps | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSAS017 | Form layout | Click Add Service | Labels: Catalog Service *, Display Name, Billing Type *, Description, Unit of Measure, Suggested Unit Price, Minimum Quantity, Maximum Quantity. Catalog placeholder "Select a service...". Billing types Recurring / One-Time / Recurring or One-Time / Usage-Based, default Recurring. Cancel + Assign Service shown. Table hidden |
| ✅ Automated | PSAS018 | Catalog excludes assigned | Open form | No option code matches a service already on the account |
| ✅ Automated | PSAS019 | Catalog required | Click Assign Service with nothing picked | "A catalog service is required.", form stays, no request |
| ✅ Automated | PSAS020 | Billing type from catalog | Pick APPLICATION_FEE | Billing Type switches to "One-Time" |
| ✅ Automated | PSAS021 | Max lengths and counters | Check maxlength, type text | Display Name 100, Description 500, Unit of Measure 50; counters "0/100" → "10/100", "4/50"; typing 120 chars keeps 100 |
| ✅ Automated | PSAS022 | Negative price / quantity | Pick service; type -5 in Suggested Unit Price; ArrowDown from 0; Minimum Quantity -5, submit | Price shows "5" (minus blocked) and stays 0 on ArrowDown; Minimum Quantity shows "Must be 0 or greater"; no request *(changed 2026-12-15; before, price -5 showed the error)* |
| ✅ Automated | PSAS023 | Assign (mocked) | Pick APPLICATION_FEE, fill all fields, submit | Toast "Service assigned to account.", form closes; one POST to `/accounts/{id}/services` with displayName, description, billingType "OneTime", unitOfMeasure, price 12.5, min 1, max 3 and a numeric serviceDefinitionId |
| ✅ Automated | PSAS024 | Cancel | Pick service, Cancel | Form closes, table back, no request |
| ✅ Automated | PSAS025 | Min > Max rejected (real POST, Automation QA Org › def) | Pick APPLICATION_FEE, price 5, min 10, max 2, submit | Server rejects the POST; toast "MinimumQuantity cannot exceed MaximumQuantity."; form stays open |

### Edit details
| Status (2026-11-12) | ID | Title | Steps | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSAS026 | Edit form prefilled | More actions › Edit details on an active service | Read-only "CODE — Name" box (no catalog select), Billing Type and Display Name from API, Active checked, Save Changes + Cancel |
| ✅ Automated | PSAS027 | Save (mocked) | Change Display Name and price, Save Changes | Toast "Account service updated.", form closes; one PUT to `/accounts/{id}/services/{accountServiceId}` with new values, same billingType, isActive true |
| ✅ Automated | PSAS028 | Cancel | Change Display Name, Cancel | Form closes, no request |

### Deactivate / Activate
| Status (2026-11-12) | ID | Title | Steps | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSAS029 | Deactivate (mocked) | More actions › Deactivate on an active service | No confirm/modal; toast "Service deactivated for this account."; one PUT with isActive false |
| ✅ Automated | PSAS030 | Activate (mocked) | Mock first service inactive, More actions › Activate | Toast "Service activated for this account."; one PUT to that service with isActive true |

### Remove
| Status (2026-11-12) | ID | Title | Steps | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSAS031 | Inline confirm + Cancel | More actions › Remove, then Cancel | Red inline alert "Remove <name> from this account?" with Yes, remove / Cancel (no modal); Cancel hides it; row still there; no request |
| ✅ Automated | PSAS032 | Remove (mocked) | More actions › Remove › Yes, remove | Toast "Service removed from account."; one DELETE to `/accounts/{id}/services/{accountServiceId}` |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSAS025 | Add Service accepts Minimum Quantity greater than Maximum Quantity (10 > 2): no field error, and the POST goes out. Server-side handling unknown, since it was only ever sent to a mock | 2026-10-29 |

## Not Automated
- **Real Assign / Edit / Deactivate / Activate / Remove.** These would change the read-only org's real data, and Automation QA Org has no income account to write to. They can be automated as real writes once an income account exists under Automation QA Org (Account Setup).
