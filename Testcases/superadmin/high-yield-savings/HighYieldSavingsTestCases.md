# Super Admin — High Yield Account Test Cases

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 7 · 🐞 Bug: 2
<!-- run-status:end -->

> **Renamed 2026-11-18:** the page is now **High Yield Account** (sidebar link, title, breadcrumb, spinner and messages). The route is still `/high-yield-savings` and the file names are unchanged. All 7 automated cases pass after the rename, and the 2 known bugs still reproduce.

## Test Suite Information
- **Module:** High Yield Account (Super Admin portal, sidebar Banking › High Yield Account)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/high-yield-savings/highyieldsavings.spec.ts`
- **Page Object:** `Pages/superadmin/high-yield-savings/HighYieldSavingsPage.ts`
- **Locators:** `locators/superadmin/high-yield-savings/HighYieldSavingsLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl`)
- **Page URL:** `/high-yield-savings`
- **Total Test Cases:** 9 (PSHY001–PSHY009)
- **Written:** 2026-11-06

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 7 | PSHY001–PSHY005, PSHY007, PSHY008 |
| 🐞 Automated as known bug (`test.fail`) | 2 | PSHY006, PSHY009 |

## Test Data and Safety
- **The iframe is a live bank account.** The page embeds FinOpti's banking app for the signed-in user (on dev: a business account with real-looking balances).
  - Its buttons (Transfer Funds, Manage Auto Transfers, Send Email, Open New Paycile Account) act on that account.
  - **Tests only read the iframe and never click inside it.**
- **Error paths are mocked.** They answer `POST /api/v1/finopti/embed-token` with a mocked response or block the SDK script.
- **The token is never logged.** The embed-token response holds a live access token and the user's name, email and phone, so tests only check its shape.

## Feature Overview
- **Header:** title "High Yield Account", breadcrumb Home > High Yield Account.
- **Loading:**
  1. `POST /api/v1/finopti/embed-token` returns `{ accessToken, tokenType: "Bearer", expiresInSeconds: 900, email, firstName, lastName, phone }`.
  2. Load the SDK `https://minjs.finopti.co/sdk.min.js`. It is loaded once per page load and reused across visits.
  3. Mount `iframe[title="Finopti embed"]` with `src=https://paycile.finopti.co/embedded/session?parentOrigin=<portal origin>`, `sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-storage-access-by-user-activation"` and `referrerpolicy="no-referrer"`.
- **Spinner:** "Loading High Yield Account..." shows until the embed reports LOADED.
- **Leaving the page** unmounts the embed. Coming back requests a new token and mounts again.
- **Errors:** a red `.alert-danger` replaces the embed (`.finopti-embed-container` gets `d-none`). Its message is chosen in this order:
  1. a string error body;
  2. `error.error`, `error.message`;
  3. the HTTP error's own `message`;
  4. the fallback "High Yield Account is unavailable right now. Please try again shortly.".
- **The fallback is also used** when the token response has no `accessToken`, or the SDK fails to load.
- **From source, not testable on dev:**
  - When the embed reports ERROR, the page fetches a new token. If that fails, a toast says "High Yield Account lost connection. Please refresh the page.".
  - A build flag (`enableHighYieldSavings`) replaces the page with "High Yield Account is coming soon.". It is on for dev.

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSHY001 | Route and header | Sidebar link → `/high-yield-savings`; title and breadcrumb Home > High Yield Account |
| ✅ Automated | PSHY002 | Token, SDK and iframe | After a fresh load: POST embed-token 200 with a string `accessToken` and type Bearer; the SDK loads (200); one iframe with the FinOpti session URL, this portal as `parentOrigin`, the sandbox list and `no-referrer`; no error alert |
| ✅ Automated | PSHY003 | Embedded dashboard (read-only) | Inside the iframe "Total Balance" and "Paycile Balance" are visible; the loading spinner disappears |
| ✅ Automated | PSHY004 | Re-entry | Leaving and returning makes a new token request and still shows exactly one iframe |
| ✅ Automated | PSHY005 | Token error with message (mocked 503) | The alert shows the API's `error`; the embed container is hidden; no iframe |
| 🐞 Bug | PSHY006 🐞 | Token error without message (mocked 500 `{}`) | **Expected:** "High Yield Account is unavailable right now. Please try again shortly.". **Actual:** "Http failure response for https://portal-api.dev.paycile.com/api/v1/finopti/embed-token: 500 Internal Server Error" |
| ✅ Automated | PSHY007 | No access token (mocked 200) | Unavailable message; no iframe |
| ✅ Automated | PSHY008 | SDK blocked | After a fresh load with the SDK request aborted: unavailable message; no iframe |
| 🐞 Bug | PSHY009 🐞 | HTML error page (mocked 502 text/html) | **Expected:** the unavailable message. **Actual:** the raw `<html><body><h1>502 Bad Gateway</h1></body></html>` is shown in the alert |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSHY006 | An HTTP error without an API message shows Angular's technical "Http failure response for … 500 Internal Server Error" (including the API URL) instead of the friendly fallback, which is never reached for HTTP errors | 2026-11-06 |
| PSHY009 | A non-JSON error body, such as a proxy's HTML 502 page, is shown raw in the alert | 2026-11-06 |

## Observations
- The embedded app keeps hidden copies of its labels (other layouts), so locators inside the iframe must pick the visible one.
- The embed-token response carries the user's phone number and email to the browser along with the token.

## Not Automated
- Anything inside the FinOpti app (live bank account: transfers, auto transfers, opening accounts, verification email).
- The ERROR → refresh-token → "lost connection" toast path (needs FinOpti to fail mid-session).
- The "coming soon" state (build-time flag, on for dev).
