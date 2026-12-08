# Super Admin — Organization Users Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 28
> - **2026-12-01:** Invite form: Display Name and Phone Number fields removed (PSUS003, PSUS004, PSUS008, PSUS009 updated; PSUS011, PSUS012 skipped). The invite now sends displayName = "First Last" (PSUS013).
> - **2026-12-01:** Table: Phone column removed; Display Name column now shows "First Last", falling back to the display name (PSUS014, PSUS015). Role is column 4, so the inline editor moved (PSUS016, PSUS019-PSUS022).
> - **2026-12-01:** PSUS026: expiry text compared with normalised spaces (Intl uses a narrow no-break space before AM/PM).
<!-- run-status:end -->

## Test Suite Information
- **Module:** Organization Users (Super Admin portal, org-scoped; sidebar ORG MANAGEMENT › Organization Users)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/organization-users/users.spec.ts`
- **Page Object:** `Pages/superadmin/organization-users/UsersPage.ts`
- **Locators:** `locators/superadmin/organization-users/UsersLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl`)
- **Page URL:** `/users`
- **Total Test Cases:** 28 (PSUS001–PSUS028)
- **Rewritten:** 2026-11-04 for the redesigned page. The July 2026 suite (old PSUS001–007: "Add user" form, Insurance Agent / Property Manager roles, "Delete user" dialog) was replaced; those IDs now mean the tests below.

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated | 28 | PSUS001–PSUS028 |

## Test Data and Write Policy
- **Org:** `config.superadminOrgs.readOnlyOrg` = **"Nauman Umer Property"** (organizationId 9 on dev), which has real members.
- **Expected values come from the API calls the page makes on open:**
  - `GET /tenants/organizations/{orgId}/organization-users` — memberships (organizationUserId, userId, roleId, isActive)
  - `GET /users` — every platform user (joined to memberships by userId)
  - `GET /tenants/roles/assignable` — role names and descriptions
  - `GET /users/invites?status=Sent` — pending invites for **all** orgs; the page shows only this org's
  - `GET /users/lookup?email=` — called when the Email field is left
- **Nothing real is written.** `interceptWrites()` records every non-GET call and returns a fake success. Every one of these is a real external change:
  - Send Invite creates a Microsoft External ID account and emails a set-password link.
  - Inline Save changes a member's role or membership.
  - Remove User deletes the membership.
  - Decline invalidates an emailed link.
- **Pending Invitations rows come from a mocked GET** (`mockPendingInvites()`), because the org normally has none.
- **Writes with no confirmation:** inline Save (including unchecking Active Membership) and Send Invite. Remove and Decline have confirm dialogs.
- **The logged-in admin's own row** (`config.superadminAccounts.superadmin.email`) has both actions disabled. Tests pick another active member for edit and remove.

## Feature Overview
- **Header:** the page title is "Users" although the sidebar link says "Organization Users". Breadcrumb: Home > Users.
- **Invite user to organization:**
  - Helper text: "We create the account in Microsoft External ID and email a set-password link. The link is valid for 7 days."
  - Fields: Email \* (type email, max 254), Display Name (150), First Name (64), Last Name (64), Phone Number (country picker, default +1, formatted (xxx) xxx-xxxx, sent as E.164), Role \* (assignable roles, placeholder "Select a role").
  - The info icon next to Role opens a "What each role grants" popover listing each role's description.
  - After the email is entered, a lookup marks it "New — an External ID account will be created on invite." or "Existing Paycile user — they'll just be added to this organization." For an existing user, Display Name is locked, with a note that it's managed in Microsoft External ID.
  - Errors: "Please enter a valid email address.", "Please select a role.", "Enter a valid phone number".
  - Send Invite is enabled only with a valid email and a role. It POSTs `/users/invites` `{email, firstName, lastName, displayName, phoneNumber, organizationId, roleId}`, shows "Invitation sent. The invitee will receive sign-in credentials by email." and resets the form.
- **Organization Users table:**
  - Columns: Email, Display Name, Phone, User Status, Role, Membership, Last Login, Created, Actions. Empty values show "-". Dates show as MM/DD/YYYY hh:mm:ss AM/PM in local time.
  - A Role cell's info icon shows that role's description on hover.
  - Actions: "Edit Assignment" and "Remove from Organization" icon buttons. On your own row both are disabled, with the tooltips "You can't modify your own role or permissions." and "You can't remove your own account from the organization."
  - **Edit Assignment** edits inline in the Role cell: a role select, an "Active Membership" checkbox, and Save / Cancel icons. Save PUTs `/tenants/organization-users/{organizationUserId}` `{organizationId, userId, roleId, isActive}` and shows "Organization user updated successfully."
  - **Remove from Organization** opens "Confirm Remove" ("Are you sure you want to remove <email> from this organization?" plus "This removes the organization membership only. The platform user account is not deleted."). Remove User sends DELETE `/tenants/organization-users/{organizationUserId}` and shows "User <email> removed from organization successfully."
- **Pending Invitations:**
  - Columns: Email, Role, Expires (e.g. "Nov 10, 2026, 1:00:00 PM", local time), Actions ("Decline invite").
  - When there are none: "No pending invitations."
  - Decline opens "Decline invitation" ("Decline the invitation to <email>? The link in their email will stop working.") with Cancel / Decline. Decline POSTs `/users/invites/{userInviteId}/decline` and shows "Invitation declined. The link is no longer valid."

## Test Cases

### Layout
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSUS001 | Route and header | Sidebar "Organization Users" → `/users`; title "Users"; breadcrumb Home > Users |
| ✅ Automated | PSUS002 | Sections | h5 headings in order: Invite user to organization, Organization Users, Pending Invitations; invite helper text |

### Invite form
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSUS003 | Fields | Email \*, Display Name, First Name, Last Name, Phone Number, Role \*; Email type=email with placeholder "user@example.com"; phone placeholder "Enter mobile number"; country +1; Send Invite disabled |
| ✅ Automated | PSUS004 | Max lengths | email 254, displayName 150, firstName 64, lastName 64 |
| ✅ Automated | PSUS005 | Role options | "Select a role" (disabled, selected) + assignable role names from the API, in order |
| ✅ Automated | PSUS006 | Role info popover | "What each role grants" with each role's name and description from the API |
| ✅ Automated | PSUS007 | Validation | Bad email + touched role → "Please enter a valid email address.", "Please select a role."; Send disabled; nothing sent |
| ✅ Automated | PSUS008 | New email | Lookup `existsInExternalId=false, existsInPaycile=false`; "New — an External ID account will be created on invite."; Display Name editable |
| ✅ Automated | PSUS009 | Existing user email | Lookup `existsInPaycile=true`; "Existing Paycile user — they'll just be added to this organization."; Display Name read-only (and empty) with the External ID note |
| ✅ Automated | PSUS010 | Minimum to send | Email alone keeps Send disabled; email + role enables it; no errors |
| ✅ Automated | PSUS011 | Phone | "123" → "Enter a valid phone number", Send disabled; "2025550143" → "(202) 555-0143", no errors, Send enabled |
| ✅ Automated | PSUS012 | Country picker | Search "Pakistan" and pick it → selector shows +92 |
| ✅ Automated | PSUS013 | Send (mocked) | One POST `/users/invites` = `{email, firstName, lastName, displayName, phoneNumber: "+12025550143", organizationId, roleId}`; toast "Invitation sent…"; form reset |

### Organization Users table
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSUS014 | Columns | Email, Display Name, Phone, User Status, Role, Membership, Last Login, Created, Actions |
| ✅ Automated | PSUS015 | Rows match API | One row per membership; each row's values equal the joined API data (Display Name falls back to "First Last", then "-"; local date format) |
| ✅ Automated | PSUS016 | Role description | Hovering a Role cell's info icon shows that role's description |
| ✅ Automated | PSUS017 | Own row | Edit and Remove disabled, with tooltips "You can't modify your own role or permissions." / "You can't remove your own account from the organization." |
| ✅ Automated | PSUS018 | Other rows | Edit Assignment and Remove from Organization enabled on every other member |

### Inline edit
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSUS019 | Edit mode | Role select (all assignable roles, current one selected), Active Membership checked, Save and Cancel; the row's Edit button hidden, Remove kept |
| ✅ Automated | PSUS020 | Cancel | Changed role is discarded; cell shows the original role; nothing sent |
| ✅ Automated | PSUS021 | Save role (mocked) | One PUT `/tenants/organization-users/{id}` = `{organizationId, userId, roleId: <new>, isActive: true}`; toast "Organization user updated successfully." |
| ✅ Automated | PSUS022 | Deactivate membership (mocked) | Uncheck + Save → PUT with `isActive: false`, no confirm dialog; same toast |

### Remove from Organization
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSUS023 | Confirm + Cancel / X | "Confirm Remove" with the user's email and the membership-only note; Cancel and X close it; row kept; nothing sent |
| ✅ Automated | PSUS024 | Remove (mocked) | One DELETE `/tenants/organization-users/{id}`; toast "User <email> removed from organization successfully."; modal closes |

### Pending Invitations
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSUS025 | Empty | Mocked empty list → "No pending invitations.", no rows |
| ✅ Automated | PSUS026 | Org filter + row | Mocked invites for this org, another org and no org → only this org's row: email, role name, expiry, "Decline invite"; columns Email/Role/Expires/Actions |
| ✅ Automated | PSUS027 | Decline + Cancel | "Decline invitation" with the email; Cancel closes; row kept; nothing sent |
| ✅ Automated | PSUS028 | Decline (mocked) | One POST `/users/invites/{id}/decline`; toast "Invitation declined. The link is no longer valid." |

## Observations (not filed as bugs)
- **Inviting an existing member:** an email that already belongs to this org is still labelled "Existing Paycile user — they'll just be added to this organization." and Send Invite is enabled. The UI doesn't warn that the user is already a member; not submitted, so the server's response is unknown.
- **Existing user's Display Name is read-only but empty:** it is locked with `readonly` (not `disabled`) and doesn't show the user's current display name, even though the note says it's managed in External ID.
- **Display Name column fallback:** users with no display name show "First Last" from their profile; "-" only when all three are empty.
- **Inline Save with no changes still sends a PUT** with the unchanged values.
- **Deactivating a membership has no confirmation**, unlike Remove.
- **Edit Assignment on one row doesn't lock the other rows' Edit buttons**, so several rows can be in edit mode at once.
- **Pending invites without an organization** (`organizationId: null`, e.g. a real invite seen on 2026-11-04) are hidden from every org's list.

## Not Automated
- Real invites, edits, removals or declines (see Write Policy). The 2026-10-29 manual run sent and accepted one real invite on Automation QA Org.
- Inactive memberships / inactive users in the table (none exist on the org).
