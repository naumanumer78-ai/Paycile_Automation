# Super Admin — System Admins Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 26 · 🐞 Bug: 2
<!-- run-status:end -->

## Test Suite Information
- **Module:** Sys Administration › System Admins (`/system-admins`, page title "System Administrators")
- **Test File:** `tests/superadmin/system-admins/systemadmins.spec.ts`
- **Page Object:** `Pages/superadmin/system-admins/SystemAdminsPage.ts`
- **Locators:** `locators/superadmin/system-admins/SystemAdminsLocators.ts`
- **Total Test Cases:** 28 (PSSA001–PSSA028): 26 passing and 2 known bugs (`test.fail`, PSSA020, PSSA028)
- **Written:** 2026-11-06

## Test Data and Write Policy
- **SystemAdmin is a real, platform-wide role** held in Microsoft External ID. Dev has 30 SystemAdmins: 27 "Linked" and 3 "Azure only".
- **All writes are always mocked** (`interceptWrites`):
  - Send invitation = POST `/api/v1/users/invites/system-admin` `{email, firstName, lastName, displayName, phoneNumber}`
  - Revoke access = DELETE `/api/v1/users/system-admins/{externalUserId}`
  - Decline invite = POST `/api/v1/users/invites/{userInviteId}/decline`
- **Live tests:**
  - read the admin list and the pending invitations;
  - run the email lookup (GET `/api/v1/users/lookup?email=`) with the signed-in account and a random unused address;
  - open the Revoke confirmation and cancel it.
- **Mocked lists:** five admins (blank email, name and login; Azure only; the signed-in user in upper case) and three invites (one belongs to an organization).

## Feature Overview
- **Invite form:**
  - Fields: Email\* (type email, max 254), Display Name (150), First Name (64), Last Name (64), Phone Number (+1 country picker).
  - "Send SystemAdmin invitation" stays disabled while the email is invalid or the phone is incomplete.
  - Empty or malformed email shows "Please enter a valid email address.". A bad phone shows "Enter a valid phone number".
- **Email lookup:** runs 400 ms after typing a valid email. It shows one hint:
  - "Checking Microsoft External ID…"
  - "Already exists in External ID — no new account will be created."
  - "New — an External ID account will be created on invite."
  - "Couldn't verify against External ID." (failed lookup or `lookupSucceeded: false`)
  - "Existing Paycile user — they'll be granted SystemAdmin, with no new email." This also clears Display Name, makes it read-only and explains why.
- **Send:**
  - Trims the values and sends `null` for blanks; the phone is sent as E.164 (e.g. `+12015550123`).
  - Success toast: "SystemAdmin invitation sent. The invitee will receive sign-in credentials by email.", or for `inviteStatus: "Accepted"`: "<email> already had a Paycile account and now has SystemAdmin access. No email was sent."
  - After success it resets the form and reloads both lists.
  - After "Accepted" it re-reads the admin list every 1.5 s (up to 4 retries) until the new admin appears.
  - Failure toast: "Could not send the invitation." (see PSSA020).
- **Current SystemAdmins:**
  - Read from External ID; slow, so it shows a spinner meanwhile.
  - Table: Email, Display Name, Paycile Record, Last Login (Angular "medium", local time), Actions. Blanks show "-".
  - Badges: green "Linked" or grey "Azure only", each with an explanatory tooltip.
  - Empty list: "No SystemAdmins found.". Load error: the API's error, else "Could not read the SystemAdmin list from Microsoft External ID.".
  - Revoke access is disabled on your own row ("You cannot revoke your own access.", case-insensitive) and when only one admin is left ("The last SystemAdmin cannot be removed.").
- **Revoke:**
  - Confirm "Revoke SystemAdmin access": "Revoke SystemAdmin access for <email / display name / this user>? Their other organization or customer access is kept. An existing session may retain SystemAdmin access until its token expires." (Cancel / Revoke access).
  - Success: "SystemAdmin access revoked.", the row is removed locally and the invitations are reloaded.
  - Failure: the API's error, else "Could not revoke SystemAdmin access.".
- **Pending SystemAdmin invitations:**
  - GET `/api/v1/users/invites?status=Sent`, keeping only invites with no organization.
  - Table: Email, Status (grey badge), Expires (medium date), "Decline invite". Empty or failed load: "No pending SystemAdmin invitations.".
  - Decline confirm "Decline SystemAdmin invitation": "Decline the invitation to <email>? Their invite link will stop working and their SystemAdmin access will be revoked." (Cancel / Decline).
  - Success: "Invitation declined. The link is no longer valid." and both lists reload. Failure: the API's error, else "Could not decline the invitation.".

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSSA001 | Layout | Title and breadcrumb Home > System Administrators; intro; labels; maxlengths; +1; Send disabled; both section headings and the External ID note |
| ✅ Automated | PSSA002 | Live admin list | Rows match the API one-for-one: email / name or "-", Linked / Azure only, medium date or "-", "Revoke access" |
| ✅ Automated | PSSA003 | Live own row | Own row disabled with "You cannot revoke your own access."; every other row enabled, title "Revoke SystemAdmin access" |
| ✅ Automated | PSSA004 | Badges (mocked) | "Linked" = `badge bg-success`, "Azure only" = `badge bg-secondary`, each with its tooltip |
| ✅ Automated | PSSA005 | Blanks (mocked) | "-" for a missing email, name and login; an upper-case own email is still detected |
| ✅ Automated | PSSA006 | Last admin (mocked) | One admin: Revoke disabled, "The last SystemAdmin cannot be removed." |
| ✅ Automated | PSSA007 | Empty (mocked) | "No SystemAdmins found."; no table |
| ✅ Automated | PSSA008 | Load error (mocked) | The API's error in red; with no message, the External ID fallback |
| ✅ Automated | PSSA009 | Loading (mocked 4 s delay) | Spinner and no table, then the table |
| ✅ Automated | PSSA010 | Live invitations | Request has `status=Sent`; live rows or "No pending SystemAdmin invitations." |
| ✅ Automated | PSSA011 | Invitations (mocked) | Organization invite hidden; headers; grey status badge; medium expiry; "Decline invite" |
| ✅ Automated | PSSA012 | Invitations error (mocked) | Shows the empty text, no toast |
| ✅ Automated | PSSA013 | Email validation | Empty, "not-an-email", "name@" and "@example.com" all show the error; Send disabled; no lookup sent |
| ✅ Automated | PSSA014 | Live lookup | Own email: existing-user hint, Display Name cleared and read-only with note. New random email: "New —" hint, Display Name editable |
| ✅ Automated | PSSA015 | Lookup hints (mocked) | "Checking…" then "Already exists in External ID…"; `lookupSucceeded: false` and a 500 both show "Couldn't verify…"; Send stays enabled |
| ✅ Automated | PSSA016 | Phone | "123" shows "Enter a valid phone number" and disables Send; "2015550123" becomes "(201) 555-0123" and enables it |
| ✅ Automated | PSSA017 | Send (mocked) | One POST `{email, firstName "Quinn", lastName null, displayName "QA Admin", phoneNumber "+12015550123"}`; "sent" toast; text fields cleared; both lists reloaded once |
| ✅ Automated | PSSA018 | Existing user (mocked "Accepted") | "already had a Paycile account" toast; displayName sent as null; admin list re-read until the user appears (4 GETs), then stops |
| ✅ Automated | PSSA019 | Polling limit (mocked) | The user never appears: 6 admin GETs in total (load, reload, 4 retries), then the list stops |
| 🐞 Bug | PSSA020 🐞 | Invite error message | **Expected:** the API's error ("A pending invitation already exists for this email."). **Actual:** always "Could not send the invitation." |
| ✅ Automated | PSSA021 | Invite failure (mocked 500) | "Could not send the invitation."; values kept; Send enabled |
| ✅ Automated | PSSA022 | Live Revoke cancel | Confirm title, message and buttons; Cancel sends nothing and the admin stays |
| ✅ Automated | PSSA023 | Revoke (mocked) | One DELETE `/system-admins/ext-alpha`; toast; row removed; invitations reloaded, admins not |
| ✅ Automated | PSSA024 | Revoke wording (mocked) | No email: names the display name; neither: "this user"; nothing sent |
| ✅ Automated | PSSA025 | Revoke error (mocked) | The API's error, then the fallback; row stays, button back to "Revoke access" |
| ✅ Automated | PSSA026 | Decline (mocked) | Confirm text; Cancel sends nothing; Decline posts `/invites/701/decline` once; toast; both lists reloaded |
| ✅ Automated | PSSA027 | Decline error (mocked) | The API's error, then the fallback; invitation stays |
| 🐞 Bug | PSSA028 🐞 | Phone after send | **Expected:** the phone box is cleared and the next invitation sends `phoneNumber: null`. **Actual:** the box still shows "(201) 555-0123" and the next invitation sends "+12015550123" |

## Known Bugs
| ID | Bug | Found |
|----|-----|-------|
| PSSA020 | `sendInvite()` reads `error.message`, but the API returns its message in `error` (the page's Revoke / Decline toasts read `error.error`). Every rejected invitation shows only "Could not send the invitation.", hiding the reason | 2026-11-06 |
| PSSA028 | After a successful invite the form is reset but the phone box keeps the old number. Send reads the box, so the **next invitee is sent the previous invitee's phone number** unless the user notices and clears it | 2026-11-06 |

## Observations (not automated)
- The lookup returns `existsInExternalId: false` for accounts that are SystemAdmins in External ID (e.g. the signed-in user). The UI isn't affected, because `existsInPaycile` takes priority.
- Nothing warns that an email is already a SystemAdmin; inviting one is allowed.
- The email error says "valid email address" even when the field is just empty.
- The Organization Users page uses the same phone reset code, so it may have the PSSA028 bug as well. Not checked there.

## Not Automated
- Real invite, revoke or decline: they grant or remove platform-wide admin rights.
- Access by a non-SystemAdmin (the route requires the SystemAdmin role).
