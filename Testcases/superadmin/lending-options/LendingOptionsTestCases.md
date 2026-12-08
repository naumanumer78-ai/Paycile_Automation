# Super Admin — Lending Options Test Cases

<!-- run-status:start -->
> **Run status (2026-11-18, dev):** ✅ Automated: 2
<!-- run-status:end -->

## Test Suite Information
- **Module:** Lending Options (Super Admin portal, sidebar Banking › Lending Options)
- **Framework:** Playwright with TypeScript
- **Test File:** `tests/superadmin/lending-options/lendingoptions.spec.ts`
- **Page Object:** `Pages/superadmin/lending-options/LendingOptionsPage.ts`
- **Locators:** `locators/superadmin/lending-options/LendingOptionsLocators.ts`
- **Environment:** Dev (`config.superadminPortalUrl`)
- **Total Test Cases:** 2 (PSLO001–PSLO002), both automated and passing (2026-11-06)

## Feature Overview
- **Not a portal page.** It is a sidebar link under **Banking** (with High Yield Account, renamed from High Yield Savings on 2026-11-18).
- **Link:** `href="https://www.unitedcapitalsource.com/bl-app-paycile/"`, `target="_blank"`, `rel="noopener noreferrer"`, `title="Lending Options"`.
- **Clicking it** opens United Capital Source's "Online Business Loan Application - Paycile" in a new tab. The portal tab stays where it was.

## Test Cases
| Status (2026-11-12) | ID | Title | Expected |
| --- | --- | --- | --- |
| ✅ Automated | PSLO001 | Link and section | Banking lists exactly Lending Options, High Yield Account (both links present); the link has the href, `target="_blank"`, `rel="noopener noreferrer"` and title above |
| ✅ Automated | PSLO002 | Opens in a new tab | A new tab opens on the loan application URL with no `window.opener`; the portal tab's URL is unchanged |

## Not Automated
- Anything on the external loan application (third-party site; filling it in would submit a real application).
