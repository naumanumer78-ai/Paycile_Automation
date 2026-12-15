# Super Admin — Account Setup Test Cases (Hub)

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 8 (PSAC011 bug fixed, `test.fail()` removed)
> - **2026-12-01:** PSAC003/PSAC004: the Support Requests card heading now carries an unread-count badge ("Support Requests 3"); the card title is read without it.
> - **2026-12-15:** ✅ PSAC011 fixed again in the app: a hard load shows the title and breadcrumb (3 of 3). `test.fail()` removed; it's a normal test again. The same fix covers Organizations PSOR034 and Contract Templates PSCT010.
> - **2026-12-01:** 🐞 PSAC011 regressed: a hard load of /account-setup leaves the page title empty again (3 of 3 runs). Back to `test.fail()`.
<!-- run-status:end -->

## Test Suite Information
- **Module:** Account Setup hub (Super Admin portal, org-scoped; sidebar ACCT MANAGEMENT › Account Setup)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/account-setup/accountsetup.spec.ts`
- **Page Object:** `Pages/superadmin/account-setup/AccountSetupPage.ts` (also the base class for the four sub-page objects)
- **Locators:** `locators/superadmin/account-setup/AccountSetupLocators.ts` (hub + what the sub-pages share)
- **Environment:** Dev (`config.superadminPortalUrl` = `https://kind-sea-082dc180f.7.azurestaticapps.net`)
- **Page URL:** `/account-setup`
- **Total Test Cases:** 11 (PSAC001–PSAC011)
- **Created:** 2026-10-29

## Sub-pages
Each sub-page has its own spec, page object, locators and test-case file in the same `account-setup` folders:

| Sub-page | URL | Test cases | Spec | IDs |
|----------|-----|------------|------|-----|
| Account Branding | `/account-setup/branding` | [AccountBrandingTestCases.md](AccountBrandingTestCases.md) | `accountbranding.spec.ts` | PSAC012, PSAC017–029 |
| Account Information | `/account-setup/account-information` | [AccountInformationTestCases.md](AccountInformationTestCases.md) | `accountinformation.spec.ts` | PSAC013, PSAC030–042 |
| Announcements | `/account-setup/announcements` | [AccountAnnouncementsTestCases.md](AccountAnnouncementsTestCases.md) | `accountannouncements.spec.ts` | PSAC014, PSAC043–055 |
| Support Requests | `/account-setup/support-requests` | [SupportRequestsTestCases.md](SupportRequestsTestCases.md) | `supportrequests.spec.ts` | PSAC015–016, PSAC056–067 |

Test IDs were kept when the suite was split into these files, so they are not contiguous per file.

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 11 | PSAC001–PSAC011 |

Last run 2026-10-29 (before the split into separate files): 67/67 as expected across all Account Setup tests.

## Test Data and Write Policy (applies to all Account Setup files)
- **Org:** `config.superadminOrgs.readOnlyOrg` = **"Nauman Umer Property"**. The user chose it on 2026-10-29 because it has real accounts, branding, account information, announcements and support requests.
- **Test data comes from the API.** Expected values come from the responses the page itself makes (`/accounts/tree` and each sub-page's own calls).
- **Test accounts are picked from that data**, so the suite survives data changes.
- **Nothing writes.** Every save, create, update, delete, assign and chat is answered by a mock (`AccountSetupPage.interceptWrites()`, wrapped by each sub-page's `intercept…Writes()`) that records the request and returns a fake success.
- **Shared page:** a modal left open by one test blocks the sidebar for the next. `openHub()` closes any open modal first.

## Feature Overview
- Page title "Account Setup", breadcrumb Home > Account Setup, and a banner "<Org> - Account Setup" with the subtitle "Configure account settings and business rules for your organization".
- Four cards, each a `div[role=button]` with aria-label "Navigate to <name> setup", a "Configure" hint and a "Setup" badge.
- The cards open their sub-pages. Each sub-page's breadcrumb is Home > Account Setup > <leaf>.
- A hard load used to leave the title and breadcrumb empty (PSAC011); fixed by 2026-11-18.

## Test Cases

| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAC001 | Hub layout | Title "Account Setup", breadcrumb Home > Account Setup, banner "Nauman Umer Property - Account Setup" + subtitle |
| ✅ Automated | PSAC002 | Sidebar route | URL path `/account-setup` |
| ✅ Automated | PSAC003 | Four cards in order | Account Branding, Account Information, Announcements, Support Requests |
| ✅ Automated | PSAC004 | Card content | Each card: heading, description, "Configure", "Setup" |
| ✅ Automated | PSAC005–008 | Card navigation | Branding → `/account-setup/branding` "Account Branding" / Branding; Account Information → `/account-setup/account-information`; Announcements → `/account-setup/announcements` titled **"Account Announcements"**; Support Requests → `/account-setup/support-requests`; breadcrumb Home > Account Setup > leaf |
| ✅ Automated | PSAC009 | Breadcrumb back | "Account Setup" breadcrumb link returns to the hub |
| ✅ Automated | PSAC010 | Keyboard | Focus a card + Enter opens it |
| ✅ Automated (bug fixed) | PSAC011 | Hard load | Title and breadcrumb shown after a hard load of `/account-setup`. Was empty on 2026-10-29; passes 2026-11-18, `test.fail()` removed; regressed 2026-12-01; fixed again 2026-12-15 |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| ~~PSAC011~~ | ~~Hard load of `/account-setup` leaves the page title and breadcrumb empty~~ — fixed (passes 2026-11-18), regressed 2026-12-01, fixed again 2026-12-15 | 2026-10-29 |

## Observations (not filed as bugs)
- **Title mismatch:** the Announcements page title reads "Account Announcements", but its card reads "Announcements".
