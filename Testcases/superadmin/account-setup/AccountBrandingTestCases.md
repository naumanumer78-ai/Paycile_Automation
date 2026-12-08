# Super Admin — Account Setup › Account Branding Test Cases

<!-- run-status:start -->
> **Run status (2026-11-12, dev):** ✅ Automated: 14
<!-- run-status:end -->

## Test Suite Information
- **Module:** Account Branding (card on the [Account Setup hub](AccountSetupTestCases.md))
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/account-setup/accountbranding.spec.ts`
- **Page Object:** `Pages/superadmin/account-setup/AccountBrandingPage.ts` (extends `AccountSetupPage`)
- **Locators:** `locators/superadmin/account-setup/AccountBrandingLocators.ts`
- **Page URL:** `/account-setup/branding`
- **Total Test Cases:** 14 (PSAC012, PSAC017–PSAC029)
- **Created:** 2026-10-29

## Automation Status

| Status | Count | IDs |
|--------|-------|-----|
| ✅ Automated (passing) | 14 | PSAC012, PSAC017–PSAC029 |

## Test Data and Write Policy
- Org and data rules: see the [hub file](AccountSetupTestCases.md#test-data-and-write-policy-applies-to-all-account-setup-files).
- Expected values come from `/accounts/tree` and `/tenants/organizations/{id}/brandings`. Test containers: "custom" = first container with its own custom branding; "inherited" = a non-root container with no branding record.
- All writes are mocked with `interceptBrandingWrites()`.
- **Writes with no confirmation:** turning **"Use Parent Branding" ON** saves at once (PUT). Never click the toggle unmocked.

## Feature Overview
- **Picker:**
  - Lists every container account. Each button's `title` is its full path.
  - Search filters on the path, ignoring case. No match shows "No container accounts found."
  - A "Set" badge marks containers with their own custom branding, i.e. neither Paycile nor parent branding.
- **Panel when a container is selected:**
  - **Custom container:** "Use Parent Branding" is off. These fields are editable:
    - Domain\* (must start with http:// or https://);
    - Font\*;
    - Logo and Favicon (Choose / Clear);
    - Primary, Secondary, Tertiary and Primary Tint Base colors\*;
    - a Tint Alpha slider with a live `rgba()` result;
    - From Name and From Address (must be a valid email).
  - **Save Branding** is disabled while the form is invalid. It sends a multipart PUT `/tenants/brandings/{brandingId}` and shows "Branding saved."
  - **Inherited container:** the toggle is on, every field is disabled, and there's no Save button.
  - **Root container:** shows "Use Paycile Branding" instead of "Use Parent Branding".
  - **Turning the toggle off** sends nothing, but enables the fields. Save then POSTs `/tenants/brandings`.

## Test Cases

| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSAC012 | Opening state | Helper text, search, one button per container in the tree, "Select a container account to manage branding." |
| ✅ Automated | PSAC017 | Search | "RESID" / "sub" show exactly the containers whose path contains the text |
| ✅ Automated | PSAC018 | No match | "No container accounts found.", no buttons |
| ✅ Automated | PSAC019 | "Set" badge | Only on containers with custom branding (not Paycile / parent) |
| ✅ Automated | PSAC020 | Custom container | Path shown; "Use Parent Branding" off; all fields enabled and equal to the saved branding; tint result = saved `primaryTintColor`; Save Branding shown |
| ✅ Automated | PSAC021 | Inherited container | Toggle on, all fields disabled, no Save |
| ✅ Automated | PSAC022 | Root container | Toggle labelled "Use Paycile Branding"; fields disabled while on |
| ✅ Automated | PSAC023 | Tint result | Base #ff0000 + alpha 0.5 → `rgba(255, 0, 0, 0.5)` |
| ✅ Automated | PSAC024 | Required / email | Empty Domain, Font + bad email → "Domain is required", "Font is required", "Enter a valid email address"; Save disabled; nothing sent |
| ✅ Automated | PSAC025 | Domain scheme | "lakeside.paycile.com" → "Enter a valid URL starting with http:// or https://"; Save disabled |
| ✅ Automated | PSAC026 | Save (mocked) | One multipart PUT `/tenants/brandings/{brandingId}` with AccountId, Font, FromName, TenantDomain, UseParentBranding=false; toast "Branding saved." |
| ✅ Automated | PSAC027 | Toggle on (mocked) | Immediate PUT with UseParentBranding=true, no confirm; fields disabled |
| ✅ Automated | PSAC028 | Toggle off + Save (mocked) | No request on toggle; fields + Save enabled; Save → POST `/tenants/brandings` with AccountId, UseParentBranding=false, UsePaycileBranding=false |
| ✅ Automated | PSAC029 | Unsaved edits | Switch container and back → saved Font shown again, no prompt |

## Observations (not filed as bugs)
- **Unsaved edits are dropped silently** when you switch containers, with no prompt.

## Not Automated
- Real writes of any kind. Logo and favicon uploads.
