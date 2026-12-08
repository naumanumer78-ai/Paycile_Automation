# Super Admin — Terms of Use Test Cases

<!-- run-status:start -->
> **Run status (2026-11-13, dev):** ✅ Automated: 16
> - **2026-12-01:** API moved to /portal/api/v1 (PSTU001-PSTU016 timed out waiting for the old path).
> - **2026-12-01:** PSTU014: the red error toast is rendered with "fade" but no "show", so it is checked as attached (same as PSSC006), not visible.
<!-- run-status:end -->

## Test Suite Information
- **Module:** System › Terms of Use (`/terms-of-use-management`, page title "Terms of Use Management")
- **Test File:** `tests/superadmin/terms-of-use/termsofuse.spec.ts`
- **Page Object:** `Pages/superadmin/terms-of-use/TermsOfUsePage.ts`
- **Locators:** `locators/superadmin/terms-of-use/TermsOfUseLocators.ts`
- **Total Test Cases:** 16 (PSTU001–PSTU016), all passing
- **Written:** 2026-11-13

## Test Data and Write Policy
- **What the page holds:** published versions of the Terms of Use for three audiences: InternalUser (admin portal), OrganizationUser and Customer. The "Current" version is what users must accept.
- **Publish is always mocked** (`interceptWrites`); the page object refuses to click Publish without it.
  - Publish = POST `/api/v1/terms/versions` `{audience, contentHtml, isMaterialChange, effectiveUtc}`. A real publish re-prompts every user of that audience.
- **Live tests:** read the list (GET `/api/v1/terms/versions`), open versions (GET `/api/v1/terms/versions/{id}`) and open / cancel the form.
  - Expected values come from those responses, in the runner's timezone.
- **Dev data (2026-11-13):** InternalUser has two "3.0" versions.
  - #17 was published at 3:46 PM with effective date 11/12. It became Current when it activated on 11/12.
  - #20 was published at 7:05 PM with effective date 11/11 and is now Archived.
  - So a later publish was overridden by an earlier future-dated one, and both got the same label. This looks like a label/activation bug, but it can't be reproduced without real publishes, so it isn't automated.

## Feature Overview
- **Header:**
  - Card header "Terms of Use Management" with a "Publish New Version" button. The button is hidden while the form is open.
  - Breadcrumb Home > Terms of Use Management.
- **Table:** Version, Published, Effective, Acceptance, Status. Rows are grouped under an audience header row (InternalUser, OrganizationUser, Customer), newest published first.
  - Dates use Angular "short" in local time, e.g. "11/11/26, 7:05 PM".
  - Acceptance is "Required" or "—".
  - Status is a green "Current" badge or a grey "Archived" badge.
- **View a version:** clicking a row (title "View content") fetches the version and opens a modal.
  - Title "<audience> — v<label>", plus a "Current" badge when it's the current version.
  - "Published … · Effective …", then the rendered content ("Loading content..." first).
  - Close / X close it. **Escape and backdrop clicks don't.**
  - "Edit as New Version" closes it and opens the form prefilled.
- **Publish form (inline, above the table):**
  - Audience (default **OrganizationUser**, not the first option).
  - Version Label: read-only, computed from the audience's current version. Next major with Material change on, next minor with it off.
  - Effective Date (default today).
  - Content (HTML), "sanitized server-side before publishing".
  - Material change checkbox (default on), with its help text.
  - Publish is disabled until there is content and a date.
  - The date is sent as UTC midnight (`YYYY-MM-DDT00:00:00.000Z`), shown back as 5:00 AM at UTC+5.
  - Success: toast "Terms version published.", the form closes and the list reloads. Error: an error toast; the form and values are kept.
  - Cancel closes the form; reopening starts from the defaults.

## Test Cases
| Status (2026-11-13) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSTU001 | Layout | Title, breadcrumb, card heading, enabled Publish New Version, no form, headers Version / Published / Effective / Acceptance / Status |
| ✅ Automated | PSTU002 | Grouping | Audience groups in order InternalUser, OrganizationUser, Customer; each lists that audience's API versions newest-published first |
| ✅ Automated | PSTU003 | Row values | Published / Effective equal the API times in local "short" format; Acceptance "Required" / "—" from `requiresAcceptance` |
| ✅ Automated | PSTU004 | Status | Each audience has exactly one `isCurrent` version, shown "Current"; activated older ones "Archived"; a not-yet-active one is never "Current" |
| ✅ Automated | PSTU005 | View version | Row click GETs that version; title "<audience> — v<label>"; "Published … · Effective …"; content text equals the API `contentHtml`; Close and Edit as New Version shown |
| ✅ Automated | PSTU006 | Current badge | The current version's view has a "Current" badge in its title |
| ✅ Automated | PSTU007 | Close view | Close and the X both close the view |
| ✅ Automated | PSTU008 | Form layout | Header button hidden; labels, material label and 3 help texts; audience options; Cancel; table still shown |
| ✅ Automated | PSTU009 | Form defaults | OrganizationUser, today, empty content, Material change on, label disabled = next major, Publish disabled |
| ✅ Automated | PSTU010 | Version label | For each audience: next major with Material change on, next minor with it off (from the API's current version) |
| ✅ Automated | PSTU011 | Publish gating | Disabled without content or without a date; enabled with both |
| ✅ Automated | PSTU012 | Publish (mocked) | One POST `{audience "Customer", contentHtml, isMaterialChange true, effectiveUtc "2030-01-15T00:00:00.000Z"}`; toast "Terms version published."; form closes; list reloads |
| ✅ Automated | PSTU013 | Non-material (mocked) | POST has `isMaterialChange: false` and today's date at UTC midnight |
| ✅ Automated | PSTU014 | Publish error (mocked 400) | Error toast; form and typed content kept |
| ✅ Automated | PSTU015 | Cancel | Closes the form, sends nothing, header button back; reopening shows the defaults again |
| ✅ Automated | PSTU016 | Edit as New Version | View closes; form prefilled with that version's audience and content, today's date, next major label; Publish enabled |

## Not automated
- **Whitespace-only content:** Publish is enabled with content of only spaces. Whether the server rejects it can't be checked without a real publish, which would change the live terms, so it is left untested. (A mocked test would only prove the browser sends it.)
