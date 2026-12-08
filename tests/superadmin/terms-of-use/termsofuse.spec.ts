import { test, expect } from '../../../fixtures/superadmin/auth';
import { TermsOfUsePage, TermsVersion } from '../../../Pages/superadmin/terms-of-use/TermsOfUsePage';
import { TermsOfUseLocators as L } from '../../../locators/superadmin/terms-of-use/TermsOfUseLocators';

// Terms of Use Management (/terms-of-use-management). Written 2026-11-13.
// A published version is what every internal user / org user / customer must accept, so Publish
// is ALWAYS mocked (interceptWrites; the page object enforces it). Live tests only read the list,
// open versions and open / cancel the form. Expected values come from the page's own API calls.

const space = (s: string) => s.replace(/[  ]/g, ' ');
// Angular "short" date: "11/11/26, 7:05 PM" in the browser's (= runner's) timezone.
const short = (utc: string) => space(new Date(utc).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' }));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const byAudience = (versions: TermsVersion[], audience: string) =>
  versions.filter(v => v.audience === audience).sort((a, b) => b.publishedUtc.localeCompare(a.publishedUtc));
// Next label from the audience's current version: material = next major, otherwise next minor.
const nextLabel = (versions: TermsVersion[], audience: string, material: boolean) => {
  const current = versions.find(v => v.audience === audience && v.isCurrent);
  if (!current) throw new Error(`No current ${audience} version`);
  const [major, minor = '0'] = current.versionLabel.split('.');
  return material ? `${Number(major) + 1}.0` : `${major}.${Number(minor) + 1}`;
};

test.afterEach(async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  await page.closeViewModal();
  await page.removeMocks();
});

// ── Layout & list ───────────────────────────────────────────────────────────

test('PSTU001 - Verify that the page shows its title, breadcrumb, card heading, Publish New Version and the table headers', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  await page.open();
  expect(new URL(sharedPage.url()).pathname).toBe(L.pageUrl);
  await expect(sharedPage.locator(L.pageTitle)).toHaveText(L.heading);
  await expect.poll(() => page.getBreadcrumbItems()).toEqual(L.breadcrumb);
  await expect(sharedPage.locator(L.cardTitle)).toHaveText(L.heading);
  await expect(sharedPage.locator(L.cardHeader).getByRole('button', { name: L.publishNewButton })).toBeEnabled();
  await expect(page.form()).toHaveCount(0);
  expect(await page.getHeaders()).toEqual(L.headers);
});

test('PSTU002 - Verify that versions are grouped by audience (InternalUser, OrganizationUser, Customer), newest first, matching the API', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const versions = await page.open();
  const groups = await page.getGroups();
  const expected = L.audiences.filter(a => versions.some(v => v.audience === a));
  expect(groups.map(g => g.audience)).toEqual(expected);
  for (const g of groups) {
    expect(g.rows.map(r => r.version), g.audience).toEqual(byAudience(versions, g.audience).map(v => v.versionLabel));
  }
});

test('PSTU003 - Verify that each row shows Published and Effective in local time, and Acceptance "Required" or "—"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const versions = await page.open();
  for (const g of await page.getGroups()) {
    const api = byAudience(versions, g.audience);
    g.rows.forEach((r, i) => {
      const v = api[i];
      const label = `${g.audience} v${v.versionLabel} (#${v.termsVersionId})`;
      expect(space(r.published), label).toBe(short(v.publishedUtc));
      expect(space(r.effective), label).toBe(short(v.effectiveUtc));
      expect(r.acceptance, label).toBe(v.requiresAcceptance ? L.acceptance.required : L.acceptance.notRequired);
    });
  }
});

test('PSTU004 - Verify that the API\'s current version of each audience is the only one marked "Current"; activated older ones are "Archived"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const versions = await page.open();
  for (const g of await page.getGroups()) {
    const api = byAudience(versions, g.audience);
    expect(api.filter(v => v.isCurrent), `${g.audience}: exactly one current version`).toHaveLength(1);
    g.rows.forEach((r, i) => {
      const v = api[i];
      if (v.isCurrent) expect(r.status, `${g.audience} v${v.versionLabel}`).toBe(L.status.current);
      else if (v.activatedUtc) expect(r.status, `${g.audience} v${v.versionLabel}`).toBe(L.status.archived);
      else expect(r.status, `${g.audience} v${v.versionLabel} (not yet active)`).not.toBe(L.status.current);
    });
  }
});

// ── View a version ──────────────────────────────────────────────────────────

test('PSTU005 - Verify that clicking a version opens it: "<audience> — v<label>", Published / Effective line and its content', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const versions = await page.open();
  const audience = (await page.getGroups())[0].audience;
  const listed = byAudience(versions, audience)[0];
  const item = await page.openVersion(audience, 0);
  expect(item.termsVersionId).toBe(listed.termsVersionId);

  const modal = page.viewModal();
  await expect(modal.locator('.modal-title')).toContainText(L.viewTitle(audience, listed.versionLabel));
  await expect(modal.locator(`.modal-title ${L.currentBadge}`)).toHaveCount(listed.isCurrent ? 1 : 0);
  expect(space(await modal.locator(L.viewMeta).innerText())).toBe(`Published ${short(listed.publishedUtc)} · Effective ${short(listed.effectiveUtc)}`);
  const shown = (await modal.locator(L.viewContent).innerText()).replace(/\s+/g, ' ').trim();
  expect(shown).toBe(await page.htmlToText(item.contentHtml || ''));
  await expect(modal.getByRole('button', { name: L.closeButton, exact: true })).toBeVisible();
  await expect(modal.getByRole('button', { name: L.editAsNewButton })).toBeVisible();
});

test('PSTU006 - Verify that the current version shows the "Current" badge in its title', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const versions = await page.open();
  const audience = (await page.getGroups())[0].audience;
  const index = byAudience(versions, audience).findIndex(v => v.isCurrent);
  await page.openVersion(audience, index);
  await expect(page.viewModal().locator(`.modal-title ${L.currentBadge}`)).toHaveText(L.status.current);
});

test('PSTU007 - Verify that Close and the X both close the version view', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  await page.open();
  const audience = (await page.getGroups())[0].audience;
  await page.openVersion(audience, 0);
  await page.viewModal().getByRole('button', { name: L.closeButton, exact: true }).click();
  await expect(page.viewModal()).toHaveCount(0);
  await page.openVersion(audience, 0);
  await page.viewModal().locator('.btn-close').click();
  await expect(page.viewModal()).toHaveCount(0);
});

// ── Publish form ────────────────────────────────────────────────────────────

test('PSTU008 - Verify that Publish New Version opens the form (header button hidden) with its labels and help texts', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  await page.open();
  await page.openPublishForm();
  await expect(sharedPage.locator(L.cardHeader).getByRole('button')).toHaveCount(0);
  expect((await page.form().locator('label.form-label').allInnerTexts()).map(t => t.trim())).toEqual(L.labels);
  await expect(page.form().locator('label[for="isMaterialChange"]')).toHaveText(L.materialLabel);
  for (const text of Object.values(L.help)) await expect(page.form().getByText(text, { exact: true })).toBeVisible();
  expect(await page.field('audience').locator('option').allInnerTexts()).toEqual(L.audiences);
  await expect(page.form().getByRole('button', { name: L.cancelButton, exact: true })).toBeEnabled();
  await expect(page.table()).toBeVisible();
});

test('PSTU009 - Verify the form defaults: OrganizationUser, today\'s date, empty content, Material change on, read-only label, Publish disabled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const versions = await page.open();
  await page.openPublishForm();
  await expect(page.field('audience')).toHaveValue(L.defaultAudience);
  await expect(page.field('effective')).toHaveValue(today());
  await expect(page.field('content')).toHaveValue('');
  await expect(page.field('material')).toBeChecked();
  await expect(page.field('versionLabel')).toBeDisabled();
  await expect(page.field('versionLabel')).toHaveValue(nextLabel(versions, L.defaultAudience, true));
  await expect(page.publishButton()).toBeDisabled();
});

test('PSTU010 - Verify that the version label is the next major with Material change on, the next minor with it off, for each audience', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const versions = await page.open();
  await page.openPublishForm();
  for (const audience of L.audiences) {
    await page.field('audience').selectOption(audience);
    await page.field('material').check();
    await expect(page.field('versionLabel'), `${audience} material`).toHaveValue(nextLabel(versions, audience, true));
    await page.field('material').uncheck();
    await expect(page.field('versionLabel'), `${audience} non-material`).toHaveValue(nextLabel(versions, audience, false));
  }
});

test('PSTU011 - Verify that Publish needs content and an effective date', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  await page.open();
  await page.openPublishForm();
  await expect(page.publishButton()).toBeDisabled();
  await page.field('content').fill('<p>Automation check</p>');
  await expect(page.publishButton()).toBeEnabled();
  await page.field('effective').fill('');
  await expect(page.publishButton()).toBeDisabled();
  await page.field('effective').fill(today());
  await expect(page.publishButton()).toBeEnabled();
  await page.field('content').fill('');
  await expect(page.publishButton()).toBeDisabled();
});

test('PSTU012 - Verify that Publish posts audience, content, material flag and the date as UTC midnight, then shows "Terms version published." and reloads (mocked)', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const writes = await page.interceptWrites();
  await page.open();
  const listCalls = page.countListCalls();
  await page.openPublishForm();
  await page.field('audience').selectOption('Customer');
  await page.field('effective').fill('2030-01-15');
  await page.field('content').fill('<p>Automation check</p>');
  await page.publish();
  await page.verifyToast(L.msg.published);
  await expect(page.form()).toHaveCount(0);
  expect(writes).toEqual([{ method: 'POST', path: L.api.list, body: { audience: 'Customer', contentHtml: '<p>Automation check</p>', isMaterialChange: true, effectiveUtc: '2030-01-15T00:00:00.000Z' } }]);
  await expect.poll(listCalls).toBeGreaterThan(0);
});

test('PSTU013 - Verify that a non-material version is posted with isMaterialChange false (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const writes = await page.interceptWrites();
  await page.open();
  await page.openPublishForm();
  await page.field('audience').selectOption('InternalUser');
  await page.field('material').uncheck();
  await page.field('content').fill('<p>Typo fix</p>');
  await page.publish();
  await page.verifyToast(L.msg.published);
  expect(writes).toHaveLength(1);
  expect(writes[0].body).toMatchObject({ audience: 'InternalUser', isMaterialChange: false, effectiveUtc: `${today()}T00:00:00.000Z` });
});

test('PSTU014 - Verify that a failed publish tells the user and keeps the form (mocked)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const writes = await page.interceptWrites(() => ({ status: 400, error: 'Content is required.' }));
  await page.open();
  await page.openPublishForm();
  await page.field('content').fill('<p>Automation check</p>');
  await page.publish();
  await expect.poll(() => writes.length).toBe(1);
  const error = /fail|error|could not|required/i;
  // The red error toast is rendered with Bootstrap's "fade" class but no "show", so Playwright counts
  // it as hidden (same as PSSC006); check it is attached and carries the API's message.
  await expect(sharedPage.locator(L.toast).filter({ hasText: error }).or(page.form().locator('.alert-danger, .text-danger').filter({ hasText: error })).first())
    .toBeAttached({ timeout: 10000 });
  await expect(page.form()).toHaveCount(1);
  await expect(page.field('content')).toHaveValue('<p>Automation check</p>');
});

test('PSTU015 - Verify that Cancel closes the form without posting, and reopening starts from the defaults', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const writes = await page.interceptWrites();
  await page.open();
  await page.openPublishForm();
  await page.field('audience').selectOption('Customer');
  await page.field('content').fill('<p>Discard me</p>');
  await page.field('material').uncheck();
  await page.form().getByRole('button', { name: L.cancelButton, exact: true }).click();
  await expect(page.form()).toHaveCount(0);
  await expect(sharedPage.locator(L.cardHeader).getByRole('button', { name: L.publishNewButton })).toBeVisible();

  await page.openPublishForm();
  await expect(page.field('audience')).toHaveValue(L.defaultAudience);
  await expect(page.field('content')).toHaveValue('');
  await expect(page.field('material')).toBeChecked();
  expect(writes).toEqual([]);
});

test('PSTU016 - Verify that "Edit as New Version" closes the view and prefills the form with that version\'s audience and content', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = new TermsOfUsePage(sharedPage);
  const versions = await page.open();
  const audience = (await page.getGroups()).at(-1)!.audience;
  const index = byAudience(versions, audience).findIndex(v => v.isCurrent);
  const item = await page.openVersion(audience, index);
  await page.viewModal().getByRole('button', { name: L.editAsNewButton }).click();
  await expect(page.viewModal()).toHaveCount(0);
  await expect(page.form()).toBeVisible();
  await expect(page.field('audience')).toHaveValue(audience);
  await expect(page.field('content')).toHaveValue(item.contentHtml || '');
  await expect(page.field('effective')).toHaveValue(today());
  await expect(page.field('material')).toBeChecked();
  await expect(page.field('versionLabel')).toHaveValue(nextLabel(versions, audience, true));
  await expect(page.publishButton()).toBeEnabled();
});
