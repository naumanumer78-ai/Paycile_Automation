# Super Admin Login Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 7
<!-- run-status:end -->

## Test Suite Information
- **Module:** Login (Super Admin / Finance Portal Authentication)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/login.spec.ts`
- **Page Object:** `Pages/superadmin/LoginPage.ts`
- **Locators:** `locators/superadmin/LoginLocators.ts`
- **Total Test Cases:** 7
- **Environments:** Dev (Finance Portal)
- **Page URL:** `https://financeportal.dev.paycile.com`

---

## Automation Status

| Status (2026-11-12) | Test ID | Test Name | Priority |
| --- | --- | --- | --- |
| ✅ Automated | PSAL001 | Super admin should be able to login with valid credentials | P0 |
| ✅ Automated | PSAL002 | System should not allow login with an invalid email | P1 |
| ✅ Automated | PSAL003 | System should not allow login with an invalid password | P1 |
| ✅ Automated | PSAL004 | System should display an error message when an invalid email is entered | P1 |
| ✅ Automated | PSAL005 | System should not allow login with an empty email field | P1 |
| ✅ Automated | PSAL006 | System should not allow login with an empty password field | P1 |
| ✅ Automated | PSAL007 | System should not allow login with both fields empty | P2 |

---

## Feature Overview

The Finance Portal (Super Admin) login flow is delegated entirely to Microsoft Entra CIAM:
1. **Landing page** — at `https://financeportal.dev.paycile.com`, showing a "Sign in with Microsoft" button
2. **CIAM redirect** — clicking the button redirects (~5s) to the Microsoft-hosted sign-in page, which asks for the email address, then the password, on separate screens
3. **Email screen** — an "Email address" input followed by a "Next" button
4. **Password screen** — a "Password" input followed by a "Sign in" submit button
5. **"Stay signed in?" prompt** — after a successful password submit, Microsoft asks to stay signed in; the flow clicks "No"
6. **Authentication result** — on success, the browser redirects back to the Finance Portal at `/dashboard`; on failure, the browser remains on the Microsoft CIAM domain (not `/dashboard`)

Login tests use the plain `page` fixture — no shared session or `storageState`. Each test starts a fresh browser context and navigates to the portal from scratch.

### Key Locators

| Element | Locator |
|---------|---------|
| Landing page "Sign in with Microsoft" button | `waitForButton('Sign in with Microsoft')` |
| Email input (CIAM) | placeholder `"Email address"` |
| Next button (CIAM) | `waitForButton('Next')` |
| Password input (CIAM) | placeholder `"Password"` |
| Sign in submit button (CIAM) | `waitForButton('Sign in')` |
| "Stay signed in?" — No button | `waitForButton('No')` |
| Error message | text containing `"We couldn't find an account with this email address"` |

---

## Test Cases

---

### TC PSAL001 — Super admin should be able to login with valid credentials

| Field | Detail |
|-------|--------|
| **Test ID** | PSAL001 |
| **Scenario** | Successful login with valid credentials via Microsoft CIAM |
| **Description** | Verify that entering a valid registered email and correct password on the Microsoft CIAM screens logs the super admin in and redirects to the Finance Portal dashboard |
| **Priority** | P0 |
| **Type** | Functional / Happy Path |

**Pre-conditions:**
- Valid credentials set in `config.superadminCredentials`: email (`nauman@paycile.com`), password (from `TEST_ACCOUNT_PASSWORD` in `.env`)
- The account exists and is active in Microsoft Entra CIAM

**Testing Steps:**
1. Navigate to `https://financeportal.dev.paycile.com`
2. Wait 2 seconds for the landing page to load
3. Click "Sign in with Microsoft"
4. Wait 5 seconds for the CIAM redirect to load
5. Enter the valid email (`nauman@paycile.com`) in the Email address field
6. Click "Next"
7. Wait 3 seconds
8. Enter the valid password (from `TEST_ACCOUNT_PASSWORD` in `.env`) in the Password field
9. Click "Sign in"
10. Wait 4 seconds
11. Click "No" on the "Stay signed in?" prompt
12. Wait 2 seconds

**Expected Result:**
- The browser navigates to a URL matching `**/dashboard**`
- The super admin is logged in successfully

---

### TC PSAL002 — System should not allow login with an invalid email

| Field | Detail |
|-------|--------|
| **Test ID** | PSAL002 |
| **Scenario** | Login attempt with an unregistered email address |
| **Description** | Verify that entering an email not registered in Microsoft CIAM prevents login and keeps the browser off the dashboard |
| **Priority** | P1 |
| **Type** | Functional / Negative |

**Pre-conditions:**
- Invalid email set in `config.superadminCredentials.invalidEmail` (`notregistered@invalid.com`)

**Testing Steps:**
1. Navigate to `https://financeportal.dev.paycile.com`
2. Click "Sign in with Microsoft"
3. Enter the invalid email (`notregistered@invalid.com`) in the Email address field
4. Click "Next"

**Expected Result:**
- The browser URL does **not** contain `/dashboard`
- The user is not redirected; the CIAM email screen shows an error

---

### TC PSAL003 — System should not allow login with an invalid password

| Field | Detail |
|-------|--------|
| **Test ID** | PSAL003 |
| **Scenario** | Login attempt with a correct email but wrong password |
| **Description** | Verify that entering a valid registered email with an incorrect password prevents login |
| **Priority** | P1 |
| **Type** | Functional / Negative |

**Pre-conditions:**
- Valid email set in `config.superadminCredentials.validEmail`
- Invalid password set in `config.superadminCredentials.invalidPassword` (`WrongPassword@123`)

**Testing Steps:**
1. Navigate to `https://financeportal.dev.paycile.com`
2. Click "Sign in with Microsoft"
3. Enter the valid email in the Email address field
4. Click "Next"
5. Enter the invalid password (`WrongPassword@123`) in the Password field
6. Click "Sign in"

**Expected Result:**
- The browser URL does **not** contain `/dashboard`
- The CIAM password screen remains displayed with an error

---

### TC PSAL004 — System should display an error message when an invalid email is entered

| Field | Detail |
|-------|--------|
| **Test ID** | PSAL004 |
| **Scenario** | Error message displayed on invalid email submission |
| **Description** | Verify that entering an unregistered email shows a CIAM error message containing "We couldn't find an account" |
| **Priority** | P1 |
| **Type** | Functional / Negative |

**Pre-conditions:**
- Invalid email set in `config.superadminCredentials.invalidEmail` (`notregistered@invalid.com`)

**Testing Steps:**
1. Navigate to `https://financeportal.dev.paycile.com`
2. Click "Sign in with Microsoft"
3. Enter the invalid email (`notregistered@invalid.com`) in the Email address field
4. Click "Next"

**Expected Result:**
- An error message containing the text "We couldn't find an account" is displayed on the CIAM page

---

### TC PSAL005 — System should not allow login with an empty email field

| Field | Detail |
|-------|--------|
| **Test ID** | PSAL005 |
| **Scenario** | CIAM email screen submitted with the email field left empty |
| **Description** | Verify that clicking "Next" with no email entered prevents progression to the password screen |
| **Priority** | P1 |
| **Type** | Functional / Validation |

**Pre-conditions:**
- None

**Testing Steps:**
1. Navigate to `https://financeportal.dev.paycile.com`
2. Click "Sign in with Microsoft"
3. Leave the Email address field empty
4. Click "Next"

**Expected Result:**
- The browser URL does **not** contain `/dashboard`
- The form is not submitted; the CIAM email screen remains displayed

---

### TC PSAL006 — System should not allow login with an empty password field

| Field | Detail |
|-------|--------|
| **Test ID** | PSAL006 |
| **Scenario** | CIAM password screen submitted with the password field left empty |
| **Description** | Verify that clicking "Sign in" with no password entered prevents login |
| **Priority** | P1 |
| **Type** | Functional / Validation |

**Pre-conditions:**
- Valid email set in `config.superadminCredentials.validEmail`

**Testing Steps:**
1. Navigate to `https://financeportal.dev.paycile.com`
2. Click "Sign in with Microsoft"
3. Enter the valid email in the Email address field
4. Click "Next"
5. Leave the Password field empty
6. Click "Sign in"

**Expected Result:**
- The browser URL does **not** contain `/dashboard`
- The form is not submitted; the CIAM password screen remains displayed

---

### TC PSAL007 — System should not allow login with both email and password fields empty

| Field | Detail |
|-------|--------|
| **Test ID** | PSAL007 |
| **Scenario** | CIAM email screen submitted with no email at all |
| **Description** | Verify that clicking "Next" without entering any credentials prevents login |
| **Priority** | P2 |
| **Type** | Functional / Validation |

**Pre-conditions:**
- No data entered in any field

**Testing Steps:**
1. Navigate to `https://financeportal.dev.paycile.com`
2. Click "Sign in with Microsoft"
3. Leave the Email address field empty
4. Click "Next"

**Expected Result:**
- The browser URL does **not** contain `/dashboard`
- The form is not submitted

---

## Notes

- **No auth fixture**: Login tests use the plain `page` fixture (not `sharedPage`). Each test navigates to the portal fresh with no pre-existing session — this is intentional since these tests verify the login mechanism itself.
- **Delegated auth**: Unlike the Customer Portal, the Finance Portal has no in-app email/password form. All credential entry happens on the Microsoft-hosted CIAM domain after clicking "Sign in with Microsoft".
- **Two-screen flow**: CIAM splits email and password entry across two separate screens connected by a "Next" button, mirroring the client portal's login flow.
- **"Stay signed in?" prompt**: Only appears after a successful password submission. `handleStaySignedIn()` clicks "No" to avoid persisting a long-lived session cookie between test runs.
- **5-second wait after clicking "Sign in with Microsoft"**: `clickSignInWithMicrosoft()` waits 5 seconds for the CIAM redirect to fully load before interacting with the email field.
- **Verification of failure**: `verifyStillOnLoginPage()` checks that the current URL does not contain `/dashboard`. This is the single source of truth for "login was rejected", since the failure page may remain on either the CIAM domain or bounce back to the portal depending on the failure type.
- **Reused auth flow**: `loginWithValidCredentials()` and `loginIfNotAlreadyAuthenticated()` in `SuperAdminLoginPage` wrap PSAL001's steps for reuse by the `sharedPage` fixture (see `fixtures/superadmin/auth.ts`), which backs the Dashboard test suite.
