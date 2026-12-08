# Super Admin — Execution Status

Run: 2026-11-12 on dev (`--project=superadmin --project=superadmin-login`, 2 workers, 729 tests; 635 after the 2026-11-13 legacy cleanup). Tests that failed were re-run once on their own; where the re-run passed they are counted as ✅ and listed under Flaky.


> 2026-11-13: the 8 legacy specs for pages no longer in the sidebar (their 94 failing tests) were deleted, and their rows removed from this report.
> 2026-11-13: 3 new SYSTEM-section suites were added (Hangfire Dashboard, Scheduled Jobs, Terms of Use: 41 tests, run on their own: 38 ✅, 3 🐞). The total is now 676.
> **2026-11-18 fix pass** (targeted re-runs only; the counts below are still from the 2026-11-12 full run, so re-run the full suite to refresh them):
> - Dashboard rewritten for the redesign: old PSAD001–024 replaced by PSAD001–015 (14 ✅, PSAD008 🐞 custom range Start > End can be applied).
> - High Yield Savings renamed **High Yield Account** in the UI → PSHY001–008 and PSLO001 fixed (11/11 pass).
> - Fixed: PSAC039 (Chicago offset follows DST), PSAC052 (past End Date silently blocks Save → test uses future dates), PSOH011 (now checks the new required Deluxe Disbursement fields, no values entered), PSOH013 (PUT has 3 new null disbursement fields), PSSC014 (only 1 catalog service left), PSOR024 (Industry Type gained "Other"), PSFR014 / TSPR016 (sort checks kept, icon checks split out).
> - Bugs fixed in the app → `test.fail()` removed: PSAC011, PSAC042, PSOR031.
> - New known bugs (`test.fail()`): PSFR023 and TSPR031 (sort icons never show direction), PSOC002 / PSOC006 / PSOC007 (`GET /api/TenantSetup/getall-yardi-configuration` returns 404).
> - PSTU014 passed on re-run (flaky in the full run).

| Status | Count |
|---|---|
| ✅ Automated | 603 |
| 🐞 Bug | 40 |
| ⚠️ Bug not reproduced | 3 |
| ❌ Failed | 29 |
| ⏭️ Skipped | 1 |

## By spec file

| Spec | ✅ | 🐞 | ⚠️ | ❌ | ⏭️ |
|---|---|---|---|---|---|
| `tests/superadmin/account-services/accountservices.spec.ts` | 32 | 0 | 0 | 0 | 0 |
| `tests/superadmin/account-setup/accountannouncements.spec.ts` | 12 | 1 | 0 | 1 | 0 |
| `tests/superadmin/account-setup/accountbranding.spec.ts` | 14 | 0 | 0 | 0 | 0 |
| `tests/superadmin/account-setup/accountinformation.spec.ts` | 11 | 1 | 1 | 1 | 0 |
| `tests/superadmin/account-setup/accountsetup.spec.ts` | 10 | 1 | 0 | 0 | 0 |
| `tests/superadmin/account-setup/supportrequests.spec.ts` | 14 | 0 | 0 | 0 | 0 |
| `tests/superadmin/audit-logs/auditlogs.spec.ts` | 32 | 4 | 0 | 0 | 0 |
| `tests/superadmin/autopay-report/autopayreport.spec.ts` | 23 | 2 | 0 | 0 | 0 |
| `tests/superadmin/contract-templates/contracttemplates.spec.ts` | 45 | 2 | 0 | 0 | 0 |
| `tests/superadmin/customers/customers.spec.ts` | 73 | 4 | 0 | 0 | 0 |
| `tests/superadmin/dashboard/dashboard.spec.ts` | 5 | 0 | 0 | 18 | 0 |
| `tests/superadmin/gateway/chargebackstatusmappings.spec.ts` | 2 | 2 | 0 | 0 | 0 |
| `tests/superadmin/gateway/gateway.spec.ts` | 4 | 0 | 0 | 0 | 0 |
| `tests/superadmin/gateway/gatewaypaymentmethods.spec.ts` | 13 | 1 | 0 | 0 | 0 |
| `tests/superadmin/gateway/gatewayproviders.spec.ts` | 9 | 1 | 0 | 0 | 0 |
| `tests/superadmin/gateway/gateways.spec.ts` | 10 | 1 | 0 | 0 | 0 |
| `tests/superadmin/gateway/pendingmerchantcredentials.spec.ts` | 7 | 0 | 0 | 0 | 0 |
| `tests/superadmin/hangfire-dashboard/hangfiredashboard.spec.ts` | 8 | 0 | 0 | 0 | 0 |
| `tests/superadmin/high-yield-savings/highyieldsavings.spec.ts` | 7 | 2 | 0 | 0 | 0 |
| `tests/superadmin/lending-options/lendingoptions.spec.ts` | 2 | 0 | 0 | 0 | 0 |
| `tests/superadmin/login.spec.ts` | 7 | 0 | 0 | 0 | 0 |
| `tests/superadmin/manual-login.spec.ts` | 0 | 0 | 0 | 0 | 1 |
| `tests/superadmin/organization-setup/organizationconfiguration.spec.ts` | 4 | 0 | 0 | 3 | 0 |
| `tests/superadmin/organization-setup/organizationhierarchy.spec.ts` | 14 | 2 | 0 | 2 | 0 |
| `tests/superadmin/organization-setup/organizationsetup.spec.ts` | 6 | 0 | 0 | 0 | 0 |
| `tests/superadmin/organization-setup/platformfeerules.spec.ts` | 17 | 1 | 0 | 0 | 0 |
| `tests/superadmin/organization-setup/servicecatalog.spec.ts` | 12 | 3 | 0 | 1 | 0 |
| `tests/superadmin/organization-users/users.spec.ts` | 28 | 0 | 0 | 0 | 0 |
| `tests/superadmin/organizations/organizations.spec.ts` | 31 | 0 | 2 | 1 | 0 |
| `tests/superadmin/platform-fee-report/platformfeereport.spec.ts` | 20 | 1 | 0 | 1 | 0 |
| `tests/superadmin/scheduled-jobs/scheduledjobs.spec.ts` | 14 | 3 | 0 | 0 | 0 |
| `tests/superadmin/support-requests/systemsupportrequests.spec.ts` | 32 | 0 | 0 | 0 | 0 |
| `tests/superadmin/system-admins/systemadmins.spec.ts` | 26 | 2 | 0 | 0 | 0 |
| `tests/superadmin/system-catalog/systemcatalog.spec.ts` | 17 | 3 | 0 | 0 | 0 |
| `tests/superadmin/terms-of-use/termsofuse.spec.ts` | 16 | 0 | 0 | 0 | 0 |
| `tests/superadmin/transaction-register/transactionregister.spec.ts` | 26 | 3 | 0 | 1 | 0 |

## 🔁 Flaky — failed in the full run, re-run result used (5)

| ID | Test | Spec | Detail |
|---|---|---|---|
| PSCT001 | Verify that the Contract Templates list shows heading, breadcrumb, search, account filter, Clear, Add Templat… | `contracttemplates.spec.ts` | flaky: failed in the full run (TimeoutError: locator.waitFor: Timeout 75000ms exceeded.), passed on re-run |
| PSCT012 | Verify that the detail lines table matches the template's lines | `contracttemplates.spec.ts` | flaky: failed in the full run (Error: expect(received).toEqual(expected) // deep equality), passed on re-run |
| PSCT039 | Verify that "Delete Contract Template" on the detail confirms, sends DELETE and returns to the list (mocked) | `contracttemplates.spec.ts` | flaky: failed in the full run (Error: expect(locator).toBeVisible() failed), passed on re-run |
| PSSR028 | Verify that a failed Send shows "Failed to send message." with the API error and keeps the typed text (mocked) | `systemsupportrequests.spec.ts` | flaky: failed in the full run (Error: expect(locator).toBeVisible() failed), passed on re-run |
| PSSC001 | Verify that the page shows its title, breadcrumb, description, search, Add System Service and the table heade… | `systemcatalog.spec.ts` | flaky: failed in the full run (Error: locator.click: Target page, context or browser has been closed), passed on re-run |

## ❌ Failed (29)

| ID | Test | Spec | Detail |
|---|---|---|---|
| PSAC052 | Verify that Save Changes sends a PUT for that announcement and shows "Announcement updated." (mocked) | `accountannouncements.spec.ts` | Toast "Announcement updated." never appeared after the mocked PUT |
| PSAC039 | Verify that the Time zone picker can be searched | `accountinformation.spec.ts` | Time zone search no longer shows "(UTC-05:00) Central Time (Chicago)" |
| PSAD002 | Verify that the dashboard should display the System Administration heading | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD003 | Verify that the dashboard should display all system stat cards | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD004 | Verify that the Organization Management section should be visible on the dashboard | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD005 | Verify that the Recent System Activities section should be visible on the dashboard | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD006 | Verify that the Quick Actions section should be visible with all action buttons | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD007 | Verify that clicking Manage Organizations should navigate to the Organizations page | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD008 | Verify that clicking Manage Users should navigate to the Users page | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD009 | Verify that clicking System Logs should navigate to the System Logs page | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD010 | Verify that clicking System Settings should navigate to the System Settings page | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD011 | Verify that the sidebar navigation link for Premium Reconciliation should navigate correctly | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD012 | Verify that the sidebar navigation link for Claim Reconciliation should navigate correctly | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD014 | Verify that the sidebar navigation link for Clients should navigate correctly | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD015 | Verify that the sidebar navigation link for Escrow Accounts should navigate correctly | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD018 | Verify that the sidebar navigation link for Properties Setup should navigate correctly | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD020 | Verify that switching to an organization via the dashboard Organization Management section should load that o… | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD021 | Verify that the organization dashboard should display organization-specific stat cards | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD022 | Verify that the organization dashboard should display chart sections | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSAD023 | Verify that the organization dashboard should display Recent Activities section | `dashboard.spec.ts` | Dashboard redesigned: no "System Administration" heading / Organization Management / Quick Actions any more (now org metrics cards). Suite needs a rewrite |
| PSOC002 | Verify that the API Token column shows a masked value with a Toggle visibility icon | `organizationconfiguration.spec.ts` | First configuration row has no "Toggle visibility" icon (table changed or empty) |
| PSOC006 | Verify that each configuration row shows only an Edit action (no Delete) | `organizationconfiguration.spec.ts` | First configuration row has no "Edit" action (table changed or empty) |
| PSOC007 | Verify that Edit opens the configuration pre-filled with its existing data | `organizationconfiguration.spec.ts` | Timed out opening Edit on the first configuration row (same cause as PSOC006) |
| PSOH011 | Verify that Create Account POSTs the new account under its parent (mocked) | `organizationhierarchy.spec.ts` | Toast "Account created." never appeared after the mocked POST |
| PSOH013 | Verify that Edit details opens pre-filled and Save Changes PUTs the edit (mocked) | `organizationhierarchy.spec.ts` | Edit PUT now also sends disbursementDescription / disbursementId (new fields not in the expected body) |
| PSSC014 | Verify that the System Catalog modal tracks the selection in its count and Add button | `servicecatalog.spec.ts` | Timed out in the System Catalog selection modal |
| PSOR024 | Verify that "Add Organization" opens /tenants/add with all fields and defaults | `organizations.spec.ts` | Organization Type list has a new "Other" option |
| PSFR014 | Verify that every column sorts ascending then descending, with the matching sort icon | `platformfeereport.spec.ts` | Sorted column header has no "fa-sort-up" icon (sort icon markup changed) |
| TSPR016 | Verify that Date, Amount and Settlement Status sort both ways, and the other columns don't sort | `transactionregister.spec.ts` | Date header still shows the neutral "fa-sort" icon after sorting (no sort-down indicator) |

## ⚠️ Marked as bug but passed (3)

| ID | Test | Spec | Detail |
|---|---|---|---|
| PSAC042 | Verify that a too-short Primary phone is rejected | `accountinformation.spec.ts` | Marked test.fail but passed in both runs — bug looks fixed |
| PSOR034 | Verify that the heading and breadcrumb render when /tenants is opened directly | `organizations.spec.ts` | Marked test.fail but passed in both runs — bug looks fixed |
| PSOR031 | Verify that an incomplete Primary Phone is rejected | `organizations.spec.ts` | Marked test.fail but passed in both runs — bug looks fixed |

## 🐞 Known bugs (test.fail, reproduced) (40)

| ID | Test | Spec | Detail |
|---|---|---|---|
| PSAC055 | Verify that a whitespace-only message is rejected | `accountannouncements.spec.ts` | Known bug: a message of only spaces is accepted and POSTed |
| PSAC041 | Verify that a non-numeric Zip code is rejected | `accountinformation.spec.ts` | Known bug: Zip code accepts letters and any length with no error |
| PSAC011 | Verify that a hard load of /account-setup shows the page title and breadcrumb | `accountsetup.spec.ts` | Known bug: hard load renders an empty page title and breadcrumb |
| PSAUL021 | Verify that Cancel closes the modal without reloading and discards the unapplied edits | `auditlogs.spec.ts` |  |
| PSAUL033 | Verify that the Severity filter counts every matching log, not just the rows already on screen | `auditlogs.spec.ts` |  |
| PSAUL034 | Verify that Entity Type offers every entity type in the period, not only the types on pages already viewed | `auditlogs.spec.ts` |  |
| PSAUL035 | Verify that a request to /api/v1/hangfire-access is logged with Entity Type "Hangfire-access" | `auditlogs.spec.ts` |  |
| PSAR006 | Verify that a Start Date after the End Date is rejected instead of requested | `autopayreport.spec.ts` | Known bug: an inverted date range is sent to the API |
| PSAR011 | Verify that a failed reload doesn't keep showing the previous range's attempts | `autopayreport.spec.ts` | Known bug: the previous range's data stays on screen after a failed load |
| PSCT010 | Verify that a hard load of /contract-templates shows the page title | `contracttemplates.spec.ts` | Known bug: hard load renders an empty page title |
| PSCT026 | Verify that a whitespace-only Name keeps Add Template disabled | `contracttemplates.spec.ts` | Known bug: a Name of only spaces enables Add Template |
| PSCU024 | Verify that a contract search with no match keeps the search box so it can be cleared | `customers.spec.ts` | Known bug: no-match search hides the search box and shows "No contracts linked to this customer yet." |
| PSCU027 | Verify that Unlink contract asks for confirmation before unlinking | `customers.spec.ts` | Known bug: Unlink contract sends DELETE /contracts/{id}/customers/{linkId} with no confirmation |
| PSCU037 | Verify that Reverse charge asks for confirmation before reversing | `customers.spec.ts` | Known bug: Reverse charge sends POST /charges/{id}/reverse with no confirmation |
| PSCU074 | Verify that saving with an empty Email flags the Email field | `customers.spec.ts` | Known bug: empty Email shows no error on Save (other required fields do) |
| PSGC002 | Verify that the mappings load from the API without an error | `chargebackstatusmappings.spec.ts` | Known bug: GET /api/chargeback-status-mappings returns 404 |
| PSGC003 | Verify that the gateway filter lists the system's gateways | `chargebackstatusmappings.spec.ts` | Known bug: GET /api/gateways/gateway returns 404, so no gateways are listed |
| PSGM007 | Verify that leaving Payment Method Type empty says "Payment Method Type is required" | `gatewaypaymentmethods.spec.ts` | Known bug: the message uses the control name ("paymentMethodType is required") |
| PSGP006 | Verify that a code and name of only spaces are rejected | `gatewayproviders.spec.ts` | Known bug: whitespace-only code / name enable Create and are sent as "" |
| PSGG011 | Verify that a failed provider load without an API message shows "Failed to load gateway providers." | `gateways.spec.ts` | Known bug: Angular's technical "Http failure response…" text is shown instead of the fallback |
| PSHY006 | Verify that a failed token request with no message shows "High Yield Savings is unavailable right now. Please… | `highyieldsavings.spec.ts` | Known bug: Angular's technical "Http failure response…" text is shown instead of the fallback |
| PSHY009 | Verify that a non-JSON error page from the token request shows the unavailable message, not the raw page | `highyieldsavings.spec.ts` | Known bug: the raw HTML error page is shown in the alert |
| PSOH012 | Verify that a whitespace-only Name should not be submitted on Create | `organizationhierarchy.spec.ts` |  |
| PSOH014 | Verify that a whitespace-only Name should not be submitted on Edit | `organizationhierarchy.spec.ts` |  |
| PSPF018 | Verify that "Apply To" account options should not show empty "()" codes | `platformfeerules.spec.ts` |  |
| PSSC005 | Verify that a no-match search should not claim no services are defined | `servicecatalog.spec.ts` |  |
| PSSC009 | Verify that whitespace-only Code and Name should not be submitted on Create | `servicecatalog.spec.ts` |  |
| PSSC011 | Verify that a whitespace-only Name should not be submitted on Edit | `servicecatalog.spec.ts` |  |
| PSFR007 | Verify that a one-day range asks for a full 24-hour window | `platformfeereport.spec.ts` | Known bug: ToUtc is the local end of day while FromUtc is UTC midnight |
| PSSA028 | Verify that after a sent invitation the phone number is cleared and not re-sent with the next invitation | `systemadmins.spec.ts` |  |
| PSSA020 | Verify that a rejected invitation shows the API's error message | `systemadmins.spec.ts` |  |
| PSSC011 | Verify that a Code over 50 characters gets a length message | `systemcatalog.spec.ts` |  |
| PSSC012 | Verify that a Description over 1000 characters tells the user why Create does nothing | `systemcatalog.spec.ts` |  |
| PSSC013 | Verify that a Name of only spaces is rejected as "Name is required." | `systemcatalog.spec.ts` |  |
| TSPR006 | Verify that a Start Date after the End Date is rejected instead of requested | `transactionregister.spec.ts` | Known bug: an inverted range is sent to the API with no validation |
| TSPR030 | Verify that searching an amount as displayed ("$1,200.00") finds that transaction | `transactionregister.spec.ts` | Known bug: commas are removed from values but not from the search text |
| TSPR019 | Verify that the Status filter offers every status shown in the table | `transactionregister.spec.ts` | Known bug: Status values come only from transactions that have a gateway status message |
| PSSJ007 | Verify that a job at a fixed hour but repeating minutes shows that hour in local time | `scheduledjobs.spec.ts` | Known bug: Autopay "*/1 10 * * *" is shown unconverted while Next Execution is local (03:00 PM) |
| PSSJ011 | Verify that changing only the minutes keeps the job's UTC hour in the saved cron (mocked) | `scheduledjobs.spec.ts` | Known bug: an edited schedule is saved with the local hour as if it were UTC (job shifts by the offset) |
| PSSJ015 | Verify that Run Now asks for confirmation before running the job | `scheduledjobs.spec.ts` | Known bug: Run Now starts the real job (e.g. Autopay) with no confirmation |

## ⏭️ Skipped (1)

| ID | Test | Spec | Detail |
|---|---|---|---|
| - | manual superadmin-portal login | `manual-login.spec.ts` | Set MANUAL_LOGIN=1 to run the manual login helper |

## Automated but not in any test-case doc (3)

- `tests/superadmin/account-setup/accountsetup.spec.ts`: PSAC006 ✅ Automated, PSAC007 ✅ Automated, PSAC008 ✅ Automated

## In a doc but not automated (4)

PSAD001, PSOP001, PSOS004, PSYA001

## Docs updated

| Doc | Cases | Status |
|---|---|---|
| `Testcases/superadmin/account-services/AccountServicesTestCases.md` | 32 | ✅ 32 |
| `Testcases/superadmin/account-setup/AccountAnnouncementsTestCases.md` | 14 | ✅ 12 🐞 1 ❌ 1 |
| `Testcases/superadmin/account-setup/AccountBrandingTestCases.md` | 14 | ✅ 14 |
| `Testcases/superadmin/account-setup/AccountInformationTestCases.md` | 14 | ✅ 11 🐞 1 ⚠️ 1 ❌ 1 |
| `Testcases/superadmin/account-setup/AccountSetupTestCases.md` | 8 | ✅ 7 🐞 1 |
| `Testcases/superadmin/account-setup/SupportRequestsTestCases.md` | 14 | ✅ 14 |
| `Testcases/superadmin/audit-logs/AuditLogsTestCases.md` | 36 | ✅ 32 🐞 4 |
| `Testcases/superadmin/autopay-report/AutopayReportTestCases.md` | 25 | ✅ 23 🐞 2 |
| `Testcases/superadmin/contract-templates/ContractTemplatesTestCases.md` | 47 | ✅ 45 🐞 2 |
| `Testcases/superadmin/customers/CustomersTestCases.md` | 77 | ✅ 73 🐞 4 |
| `Testcases/superadmin/dashboard/DashboardTestCases.md` | 24 | ✅ 5 ❌ 18 📝 1 |
| `Testcases/superadmin/gateway/ChargebackStatusMappingsTestCases.md` | 4 | ✅ 2 🐞 2 |
| `Testcases/superadmin/gateway/GatewayPaymentMethodsTestCases.md` | 14 | ✅ 13 🐞 1 |
| `Testcases/superadmin/gateway/GatewayProvidersTestCases.md` | 10 | ✅ 9 🐞 1 |
| `Testcases/superadmin/gateway/GatewaysTestCases.md` | 11 | ✅ 10 🐞 1 |
| `Testcases/superadmin/gateway/GatewayTestCases.md` | 4 | ✅ 4 |
| `Testcases/superadmin/gateway/PendingMerchantCredentialsTestCases.md` | 7 | ✅ 7 |
| `Testcases/superadmin/high-yield-savings/HighYieldSavingsTestCases.md` | 9 | ✅ 7 🐞 2 |
| `Testcases/superadmin/lending-options/LendingOptionsTestCases.md` | 2 | ✅ 2 |
| `Testcases/superadmin/LoginTestCases.md` | 7 | ✅ 7 |
| `Testcases/superadmin/organization-setup/OrganizationSetupTestCases.md` | 67 | ✅ 52 🐞 6 ❌ 6 📝 3 |
| `Testcases/superadmin/organization-users/UsersTestCases.md` | 28 | ✅ 28 |
| `Testcases/superadmin/organizations/OrganizationsTestCases.md` | 34 | ✅ 31 ⚠️ 2 ❌ 1 |
| `Testcases/superadmin/platform-fee-report/PlatformFeeReportTestCases.md` | 22 | ✅ 20 🐞 1 ❌ 1 |
| `Testcases/superadmin/support-requests/SystemSupportRequestsTestCases.md` | 32 | ✅ 32 |
| `Testcases/superadmin/system-admins/SystemAdminsTestCases.md` | 28 | ✅ 26 🐞 2 |
| `Testcases/superadmin/system-catalog/SystemCatalogTestCases.md` | 20 | ✅ 17 🐞 3 |
| `Testcases/superadmin/hangfire-dashboard/HangfireDashboardTestCases.md` | 8 | ✅ 8 |
| `Testcases/superadmin/scheduled-jobs/ScheduledJobsTestCases.md` | 17 | ✅ 14 🐞 3 |
| `Testcases/superadmin/terms-of-use/TermsOfUseTestCases.md` | 16 | ✅ 16 |
| `Testcases/superadmin/transaction-register/TransactionRegisterTestCases.md` | 30 | ✅ 26 🐞 3 ❌ 1 |
