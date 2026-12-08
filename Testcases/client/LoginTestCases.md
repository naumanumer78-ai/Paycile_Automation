# Login Test Cases

## Test Suite Information
- **Module:** Login (Customer Portal Authentication)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/login.spec.ts`
- **Page Object:** `Pages/LoginPage.ts`
- **Locators:** `locators/LoginLocators.ts`
- **Total Test Cases:** 8
- **Environments:** Dev (Customer Portal)
- **Page URL:** `https://customerportal.dev.paycile.com`

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCL001 | User should be able to login with a valid registered email and password | P0 | ✅ Automated |
| PCL002 | System should not allow login with an invalid email | P1 | ✅ Automated |
| PCL003 | System should not allow login with an invalid password | P1 | ✅ Automated |
| PCL004 | System should display an error message when invalid credentials are entered | P1 | ✅ Automated |
| PCL005 | System should not allow login with an empty email field | P1 | ✅ Automated |
| PCL006 | System should not allow login with an empty password field | P1 | ✅ Automated |
| PCL007 | System should not allow login with both fields empty | P2 | ✅ Automated |
| PCL008 | Clicking Forgot Password should open the password reset flow | P2 | ✅ Automated |

---

## Feature Overview

The Customer Portal login flow consists of:
1. **Landing page** — at `https://customerportal.dev.paycile.com`, showing a "Login" button
2. **Login modal** — opens when clicking "Login", contains an email input (label: "Email address", no placeholder) and a password input (placeholder: "Enter password"), a "Sign In" submit button, and a "Forgot password?" button
3. **Authentication** — submits credentials; on success redirects to `/dashboard` on the tenant portal domain; on failure the modal stays open and the URL remains on the portal root without `/dashboard`

Login tests use the plain `page` fixture — no shared session or `storageState`. Each test starts a fresh browser context and navigates to the portal from scratch.

### Key Locators

| Element | Locator |
|---------|---------|
| Landing page "Login" button | `getByRole('button', { name: 'Login' })` |
| Email input | `//input[@type='email']` |
| Password input | `placeholder="Enter password"` |
| Sign In submit button | `getByRole('button', { name: 'Sign In' })` |
| Forgot Password button | `getByRole('button', { name: 'Forgot password?' })` |
| Login modal heading | Text `"Welcome Back"` |
| Error message | Text containing `"Invalid"` |

---

## Test Cases

---

### TC PCL001 — User should be able to login with a valid registered email and password

| Field | Detail |
|-------|--------|
| **Test ID** | PCL001 |
| **Scenario** | Successful login with valid credentials |
| **Description** | Verify that entering a valid registered email and correct password logs the user in and redirects to the dashboard |
| **Priority** | P0 |
| **Type** | Functional / Happy Path |

**Pre-conditions:**
- Valid credentials set in `config.credentials`: email (`testsophia@testemail.com`), password (from `TEST_ACCOUNT_PASSWORD` in `.env`)
- The account exists and is active in the Customer Portal

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com`
2. Wait 2 seconds for the landing page to load
3. Click the "Login" button to open the login modal
4. Wait 2 seconds for the modal to appear
5. Enter the valid email (`testsophia@testemail.com`) in the email field
6. Enter the valid password (from `TEST_ACCOUNT_PASSWORD` in `.env`) in the password field
7. Click the "Sign In" submit button
8. Wait 4 seconds for the redirect

**Expected Result:**
- The browser navigates to a URL matching `**/dashboard**`
- The user is logged in successfully

---

### TC PCL002 — System should not allow login with an invalid email

| Field | Detail |
|-------|--------|
| **Test ID** | PCL002 |
| **Scenario** | Login attempt with an unregistered email address |
| **Description** | Verify that entering an email not registered in the Customer Portal prevents login and keeps the user on the portal landing page |
| **Priority** | P1 |
| **Type** | Functional / Negative |

**Pre-conditions:**
- Invalid email set in `config.credentials.invalidEmail` (`notregistered@invalid.com`)

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com`
2. Click "Login" to open the modal
3. Enter the invalid email (`notregistered@invalid.com`) in the email field
4. Enter the valid password in the password field
5. Click "Sign In"
6. Wait 4 seconds

**Expected Result:**
- The browser URL still contains `customerportal.dev.paycile.com`
- The browser URL does **not** contain `/dashboard`
- The user is not redirected; the login modal remains open

---

### TC PCL003 — System should not allow login with an invalid password

| Field | Detail |
|-------|--------|
| **Test ID** | PCL003 |
| **Scenario** | Login attempt with a correct email but wrong password |
| **Description** | Verify that entering a valid registered email with an incorrect password prevents login |
| **Priority** | P1 |
| **Type** | Functional / Negative |

**Pre-conditions:**
- Valid email set in `config.credentials.validEmail`
- Invalid password set in `config.credentials.invalidPassword` (`WrongPassword@123`)

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com`
2. Click "Login" to open the modal
3. Enter the valid email in the email field
4. Enter the invalid password (`WrongPassword@123`) in the password field
5. Click "Sign In"
6. Wait 4 seconds

**Expected Result:**
- The browser URL still contains `customerportal.dev.paycile.com`
- The browser URL does **not** contain `/dashboard`
- The login modal remains open

---

### TC PCL004 — System should display an error message when invalid credentials are entered

| Field | Detail |
|-------|--------|
| **Test ID** | PCL004 |
| **Scenario** | Error message displayed on invalid credential submission |
| **Description** | Verify that entering both an invalid email and invalid password shows an error message containing "Invalid" |
| **Priority** | P1 |
| **Type** | Functional / Negative |

**Pre-conditions:**
- Invalid email set in `config.credentials.invalidEmail` (`notregistered@invalid.com`)
- Invalid password set in `config.credentials.invalidPassword` (`WrongPassword@123`)

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com`
2. Click "Login" to open the modal
3. Enter the invalid email (`notregistered@invalid.com`) in the email field
4. Enter the invalid password (`WrongPassword@123`) in the password field
5. Click "Sign In"
6. Wait 4 seconds

**Expected Result:**
- An error message containing the text "Invalid" is displayed on the page (e.g., "Invalid email or password")

---

### TC PCL005 — System should not allow login with an empty email field

| Field | Detail |
|-------|--------|
| **Test ID** | PCL005 |
| **Scenario** | Login form submitted with email field left empty |
| **Description** | Verify that leaving the email field empty prevents login and keeps the user on the portal landing page |
| **Priority** | P1 |
| **Type** | Functional / Validation |

**Pre-conditions:**
- Valid password set in `config.credentials.validPassword`

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com`
2. Click "Login" to open the modal
3. Leave the email field empty
4. Enter the valid password in the password field
5. Click "Sign In"
6. Wait 4 seconds

**Expected Result:**
- The browser URL still contains `customerportal.dev.paycile.com`
- The browser URL does **not** contain `/dashboard`
- The form is not submitted

---

### TC PCL006 — System should not allow login with an empty password field

| Field | Detail |
|-------|--------|
| **Test ID** | PCL006 |
| **Scenario** | Login form submitted with password field left empty |
| **Description** | Verify that leaving the password field empty prevents login and keeps the user on the portal landing page |
| **Priority** | P1 |
| **Type** | Functional / Validation |

**Pre-conditions:**
- Valid email set in `config.credentials.validEmail`

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com`
2. Click "Login" to open the modal
3. Enter the valid email in the email field
4. Leave the password field empty
5. Click "Sign In"
6. Wait 4 seconds

**Expected Result:**
- The browser URL still contains `customerportal.dev.paycile.com`
- The browser URL does **not** contain `/dashboard`
- The form is not submitted

---

### TC PCL007 — System should not allow login with both email and password fields empty

| Field | Detail |
|-------|--------|
| **Test ID** | PCL007 |
| **Scenario** | Login form submitted with both fields empty |
| **Description** | Verify that clicking "Sign In" without entering any credentials prevents login |
| **Priority** | P2 |
| **Type** | Functional / Validation |

**Pre-conditions:**
- No data entered in any field

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com`
2. Click "Login" to open the modal
3. Leave both the email and password fields empty
4. Click "Sign In"
5. Wait 4 seconds

**Expected Result:**
- The browser URL still contains `customerportal.dev.paycile.com`
- The browser URL does **not** contain `/dashboard`
- The form is not submitted

---

### TC PCL008 — Clicking Forgot Password should open the password reset flow

| Field | Detail |
|-------|--------|
| **Test ID** | PCL008 |
| **Scenario** | Forgot Password button interaction |
| **Description** | Verify that clicking the "Forgot password?" button inside the login modal initiates the password reset flow |
| **Priority** | P2 |
| **Type** | Functional / Navigation |

**Pre-conditions:**
- None (no credentials needed)

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com`
2. Click "Login", then "Continue"
3. Enter the valid customer email and click "Next"
4. Click "Forgot password?"
5. Do **not** click "Email code to …" (it sends a real email)

**Expected Result (re-verified 2026-11-18):**
- The browser moves to the CIAM login host (`paycileidentity.ciamlogin.com`) with `acma_recovery=1` in the URL
- A "Verify your identity" step is shown with an "Email code to <customer email>" option and a "Cancel" button

---

## Notes

- **No auth fixture**: Login tests use the plain `page` fixture (not `sharedPage`). Each test navigates to the portal fresh with no pre-existing session — this is intentional since these tests verify the login mechanism itself.
- **Login is a modal**: There is no separate `/login` route. The login form appears as a modal overlay on the landing page after clicking the "Login" button. The modal heading is "Welcome Back".
- **Email field has no placeholder**: The email input uses `type="email"` and has the label "Email address" but no placeholder text. The locator `//input[@type='email']` is used rather than a placeholder-based selector.
- **Submit button text**: The submit button inside the modal is "Sign In" (sentence case). The landing page button is "Login". These are distinct elements.
- **Forgot password is a button**: `clickForgotPassword()` uses `getByRole('button', { name: 'Forgot password?' })`. It is not an anchor/link.
- **Verification of failure**: `verifyStillOnLoginPage()` checks that the URL contains `customerportal.dev.paycile.com` AND does not contain `/dashboard`. This is the single source of truth for "login was rejected".
- **Post-login domain**: After a successful login (PCL001), the app redirects to the tenant portal at a `/dashboard` path. `verifyLoginSuccess()` uses `waitingForURL('**/dashboard**')` to confirm this redirect.
- **4-second wait after Sign In**: `clickLogin()` waits 4 seconds after clicking "Sign In" to allow the authentication response and any redirect to complete before assertions run.
