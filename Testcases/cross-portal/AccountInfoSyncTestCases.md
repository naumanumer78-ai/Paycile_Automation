# Cross-Portal Account Information Sync Test Cases

## Test Suite Information
- **Module:** Cross-portal — Admin portal Account Setup › Account Information → Customer portal Account Info
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/cross-portal/account-info-sync.spec.ts`
- **Fixture:** `fixtures/cross-portal/auth.ts` (`adminPage` + `clientPage`)
- **Page Objects:** `Pages/superadmin/account-setup/AccountInformationPage.ts` (fillInfo / pickTimeZone / saveInfo), `Pages/client/account-info/AccountInfoPage.ts`, `Pages/cross-portal/CrossPortalTarget.ts`
- **Project:** `cross-portal` (1 worker) — `npx playwright test --project=cross-portal`
- **Total Test Cases:** 2 (serial)
- **Environment:** Dev — admin `nauman@paycile.com`, customer `config.credentials` (TestCustomer@yopmail.com)
- **Last verified live:** 2026-11-23

> **REAL WRITES.** XPACI001 saves new values on the customer's account. For TestCustomer that is
> Nauman Umer Property › Commercial (account 36). `afterAll` types the original values back into
> the same form and saves them. It then checks that every field it changed was saved back exactly.
> Tax id and country are never touched.

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| XPACI001 | Admin can update an account's information in Account Setup › Account Information | P0 | ✅ Automated |
| XPACI002 | Account information saved in the admin portal shows on the customer portal's Account Info page | P0 | ✅ Automated |

---

## Test Cases

### XPACI001 — Admin updates Account Information
**Steps:**
1. Admin portal: switch to the org, then open Account Setup › Account Information. Select the customer's account and record the original values.
2. Set new values for Contact name, Email, Phone, Website, Address 1/2, City, State (TX), Zip and Notes. All values are unique per run. Set Time zone to Central Time (Chicago).
3. Click Save.
4. Reopen the page and select the account again.

**Expected:**
- Step 3: the PUT to `/accounts/{id}/information` contains the new values. Phone is sent as `+1XXXXXXXXXX` and the time zone as `America/Chicago`. The toast says "Account information saved."
- Step 4: the GET and the form show the new values.

### XPACI002 — Customer sees the new Account Information
**Steps:**
1. Customer portal: select the account.
2. Go to Account Info.

**Expected:**
- Primary Contact, Primary Email (`mailto:` link), Primary Phone (`+1…`, `tel:` link), Website URL and Notes equal the admin values.
- Time Zone shows the IANA id `America/Chicago`.
- Address reads `address1, address2, city, state, zip, country` and links to a Google Maps search.
- The header's account pill shows the same address.

### Clean-up (afterAll)
Admin portal: reopen the account, type the original values back, pick the original time zone, and click Save. Every changed field must be saved back with its original value. If the account had no saved information before the run, the test values stay, because saved information can't be deleted from the UI. The run logs a warning in that case.
