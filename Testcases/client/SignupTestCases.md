# Signup Test Cases

## Test Suite Information
- **Module:** Signup (Customer Portal Registration)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/signup.spec.ts`
- **Page Object:** `Pages/SignupPage.ts`
- **Locators:** `locators/SignupLocators.ts`
- **Total Test Cases:** 8
- **Environments:** Dev (Customer Portal)
- **Page URL:** `https://customerportal.dev.paycile.com/signup`

---

## Automation Status

| Test ID | Test Name | Priority | Status |
|---------|-----------|----------|--------|
| PCC001 | User should be able to sign up with a valid email from Admin Portal | P0 | ✅ Automated |
| PCC002 | User should be able to select a valid property during signup | P1 | ✅ Automated |
| PCC003 | System should allow signup when a valid password is entered | P1 | ✅ Automated |
| PCC004 | System should accept a valid verification code (e.g., 111111) during signup | P1 | ✅ Automated |
| PCC005 | User should be successfully registered after providing valid details | P0 | ✅ Automated |
| PCC006 | System should not allow signup with an email not in Admin Portal | P1 | ✅ Automated |
| PCC007 | System should display an error message for an invalid verification code | P1 | ✅ Automated |
| PCC008 | System should not allow signup with empty required fields | P1 | ✅ Automated |

---

## Feature Overview

The Customer Portal signup flow consists of two steps:
1. **Signup form** — at `/signup`, the user enters their email (must exist in Admin Portal), selects a property from a dropdown, and enters a password, then clicks "Sign Up"
2. **OTP verification** — after submitting, a 6-digit verification code is sent; the user enters it and clicks "Verify" to complete registration and be redirected away from `/signup`

Signup tests do **not** use the `sharedPage` auth fixture — each test uses a plain `page` fixture and navigates to `/signup` directly, so no pre-existing session is required.

### Key Locators

| Element | Locator |
|---------|---------|
| Email input | `placeholder="Email"` |
| Property dropdown | `//*[@role="combobox" or @role="listbox" or local-name()="select"]` |
| Password input | `placeholder="Password"` |
| OTP input | `//input[@maxlength="6" or contains(@placeholder,"code") or contains(@placeholder,"OTP") or contains(@placeholder,"verification")]` |
| Sign Up button | `getByRole('button', { name: 'Sign Up' })` |
| Verify button | `getByRole('button', { name: 'Verify' })` |
| Error message | `//p[contains(@class,"error")] \| //span[contains(@class,"error")] \| //div[contains(@class,"error")]` |

---

## Test Cases

---

### TC PCC001 — User should be able to sign up with a valid email from Admin Portal

| Field | Detail |
|-------|--------|
| **Test ID** | PCC001 |
| **Scenario** | Valid email entry on the signup form |
| **Description** | Verify that entering an email address that exists in the Admin Portal is accepted and the signup page remains active |
| **Priority** | P0 |
| **Type** | Functional / Happy Path |

**Pre-conditions:**
- Valid email is set in `config.credentials.validEmail` (`testsophia@testemail.com`)
- The email exists in the Admin Portal tenant list

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com/signup`
2. Wait 2 seconds for the page to load
3. Enter the valid email (`testsophia@testemail.com`) in the Email field
4. Wait 1 second

**Expected Result:**
- The browser URL still contains `customerportal.dev.paycile.com`
- No immediate error is shown; the form proceeds to show further fields (property dropdown, password)

---

### TC PCC002 — User should be able to select a valid property during signup

| Field | Detail |
|-------|--------|
| **Test ID** | PCC002 |
| **Scenario** | Property selection on the signup form |
| **Description** | Verify that after entering a valid email, a property selection dropdown or combobox is visible and selectable |
| **Priority** | P1 |
| **Type** | Functional / Happy Path |

**Pre-conditions:**
- Valid email is set in `config.credentials.validEmail`
- The email exists in the Admin Portal and is associated with at least one property

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com/signup`
2. Wait 2 seconds for the page to load
3. Enter the valid email in the Email field
4. Wait 1 second
5. Wait for a combobox, listbox, or select element to appear

**Expected Result:**
- A property selection control (`@role="combobox"`, `@role="listbox"`, or `<select>`) is visible on the page
- The browser URL still contains `customerportal.dev.paycile.com`

---

### TC PCC003 — System should allow signup when a valid password is entered

| Field | Detail |
|-------|--------|
| **Test ID** | PCC003 |
| **Scenario** | Valid password entry on the signup form |
| **Description** | Verify that entering a valid password in the Password field is accepted by the form |
| **Priority** | P1 |
| **Type** | Functional / Input Validation |

**Pre-conditions:**
- Valid credentials set in `config.credentials`: email (`testsophia@testemail.com`), password (from `TEST_ACCOUNT_PASSWORD` in `.env`)

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com/signup`
2. Wait 2 seconds for the page to load
3. Enter the valid email in the Email field
4. Wait 1 second
5. Enter the valid password (from `TEST_ACCOUNT_PASSWORD` in `.env`) in the Password field

**Expected Result:**
- The browser URL still contains `customerportal.dev.paycile.com`
- No validation error is shown on the password field

---

### TC PCC004 — System should accept a valid verification code (e.g., 111111) during signup

| Field | Detail |
|-------|--------|
| **Test ID** | PCC004 |
| **Scenario** | Valid OTP entry during signup verification |
| **Description** | Verify that entering the valid 6-digit OTP (`111111`) in the verification code field is accepted |
| **Priority** | P1 |
| **Type** | Functional / Input Validation |

**Pre-conditions:**
- Valid credentials and OTP set in `config.credentials`: email, password, validOtp (`111111`)

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com/signup`
2. Wait 2 seconds for the page to load
3. Enter the valid email in the Email field
4. Wait 1 second
5. Enter the valid password in the Password field
6. Click the "Sign Up" button
7. Wait 2 seconds for the OTP screen to appear
8. Enter the valid OTP (`111111`) in the verification code field

**Expected Result:**
- The OTP field accepts the input
- The browser URL still contains `customerportal.dev.paycile.com`

---

### TC PCC005 — User should be successfully registered after providing valid details

| Field | Detail |
|-------|--------|
| **Test ID** | PCC005 |
| **Scenario** | Complete signup with valid email, password, and OTP |
| **Description** | Verify that completing the full signup flow with valid credentials results in successful registration and a redirect away from `/signup` |
| **Priority** | P0 |
| **Type** | Functional / End-to-End |

**Pre-conditions:**
- Valid credentials set in `config.credentials`
- The email exists in the Admin Portal

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com/signup`
2. Wait 2 seconds for the page to load
3. Enter the valid email in the Email field
4. Wait 1 second
5. Enter the valid password in the Password field
6. Click the "Sign Up" button
7. Wait 2 seconds for the OTP screen to appear
8. Enter the valid OTP (`111111`) in the verification code field
9. Click the "Verify" button
10. Wait 3 seconds

**Expected Result:**
- The browser URL does **not** contain `/signup`
- The user is redirected to the dashboard or home page, indicating successful registration

---

### TC PCC006 — System should not allow signup with an email not in Admin Portal

| Field | Detail |
|-------|--------|
| **Test ID** | PCC006 |
| **Scenario** | Signup attempt with an unregistered email |
| **Description** | Verify that entering an email that does not exist in the Admin Portal prevents form submission and keeps the user on the signup page |
| **Priority** | P1 |
| **Type** | Functional / Negative |

**Pre-conditions:**
- Invalid email set in `config.credentials.invalidEmail` (`notregistered@invalid.com`)

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com/signup`
2. Wait 2 seconds for the page to load
3. Enter the invalid email (`notregistered@invalid.com`) in the Email field
4. Wait 1 second
5. Enter the valid password in the Password field
6. Click the "Sign Up" button
7. Wait 2 seconds

**Expected Result:**
- The browser URL still contains `/signup`
- The user is not redirected; an error is displayed (e.g., "Email not found")

---

### TC PCC007 — System should display an error message for an invalid verification code

| Field | Detail |
|-------|--------|
| **Test ID** | PCC007 |
| **Scenario** | OTP verification with an invalid code |
| **Description** | Verify that entering an incorrect OTP shows an error message containing "Invalid" |
| **Priority** | P1 |
| **Type** | Functional / Negative |

**Pre-conditions:**
- Valid credentials set in `config.credentials`
- Invalid OTP set in `config.credentials.invalidOtp` (`000000`)

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com/signup`
2. Wait 2 seconds for the page to load
3. Enter the valid email in the Email field
4. Wait 1 second
5. Enter the valid password in the Password field
6. Click the "Sign Up" button
7. Wait 2 seconds for the OTP screen
8. Enter the invalid OTP (`000000`) in the verification code field
9. Click the "Verify" button
10. Wait 2 seconds

**Expected Result:**
- An error message containing the text "Invalid" is displayed on screen

---

### TC PCC008 — System should not allow signup with empty required fields

| Field | Detail |
|-------|--------|
| **Test ID** | PCC008 |
| **Scenario** | Signup form submitted with all fields empty |
| **Description** | Verify that clicking "Sign Up" without entering any data keeps the user on the signup page |
| **Priority** | P1 |
| **Type** | Functional / Validation |

**Pre-conditions:**
- No data entered in any field

**Testing Steps:**
1. Navigate to `https://customerportal.dev.paycile.com/signup`
2. Wait 2 seconds for the page to load
3. Click the "Sign Up" button without entering any data
4. Wait 2 seconds

**Expected Result:**
- The browser URL still contains `/signup`
- The form is not submitted; validation errors or browser-native required-field warnings are shown

---

## Notes

- **No auth fixture**: Signup tests use the plain `page` fixture (not `sharedPage`) because signup is a pre-authentication flow.
- **OTP code**: The test OTP `111111` is a hardcoded dev/staging bypass code set in `config.credentials.validOtp`. It is not a real OTP received by email.
- **Property dropdown**: The property selection control varies by implementation (`<select>`, combobox, listbox). The locator covers all three variants.
- **Email existence requirement**: PCC001–PCC005 require `testsophia@testemail.com` to be present in the Admin Portal. If the email is removed from Admin Portal, these tests will fail.
- **Registration side-effect**: PCC005 actually registers the user. Running it repeatedly on the same email may fail once the user is already registered. Consider using a unique email per run or resetting the account between runs.
