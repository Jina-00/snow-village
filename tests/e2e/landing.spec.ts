import { test, expect } from './fixtures';

/*
 * Onboarding (/ → /login/ → nickname), in solo mode (no Supabase keys, as playwright.config.ts runs it):
 * there are no accounts, so every button on the sign-in card leads into the village. The nickname step
 * shows only after a first social sign-up; here it is opened with the dev-only ?step=nick switch.
 * Real Google/Kakao sign-in needs a Supabase project and is checked by hand (docs/work/20261208-onboarding-redesign).
 */

const noSideScroll = () => document.documentElement.scrollWidth <= innerWidth;

test('landing asks "나랑 눈사람 만들래?" and the button brings up the sign-in card', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: '나랑 눈사람 만들래?' })).toBeAttached();
  // the lettering and the snowman pictures stand on the landing
  await expect(page.locator('.ob-art-text')).toBeVisible();
  await expect(page.locator('.ob-art-snowman')).toBeVisible();
  const start = page.locator('#landing-start');
  await expect(start).toBeVisible();
  // titles and buttons in HS산토끼체
  expect(await start.evaluate(el => getComputedStyle(el).fontFamily)).toContain('HSSanTokki');
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(noSideScroll)).toBe(true);

  await start.click();
  await expect(page).toHaveURL(/\/login\/$/);
  await expect(page.locator('main.ob')).toHaveAttribute('data-step', 'login');
  await expect(page.getByRole('heading', { level: 1, name: '마을에 들어가기' })).toBeVisible();
  // the card stands alone: no snowman on the sign-in step
  await expect(page.locator('.ob-art')).toHaveCount(0);
  for (const id of ['#auth-google', '#auth-kakao']) await expect(page.locator(id)).toBeVisible();
  await expect(page.locator('#auth-guest')).toHaveText('그냥 둘러볼게!');
  expect(await page.evaluate(noSideScroll)).toBe(true);

  // ← goes back to the landing, and so does the browser's back button
  await page.getByRole('button', { name: '처음으로' }).click();
  await expect(page.locator('main.ob')).toHaveAttribute('data-step', 'landing');
  await expect(page).toHaveURL(/\/$/);
});

test('a signed-out browser that has seen the landing before still gets it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#landing-start')).toBeVisible();
  // the landing is no longer skipped on a second visit (src/landing/main.tsx): only a signed-in browser moves on
  await page.goto('/');
  await expect(page.locator('#landing-start')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  // /login/ opens too
  await page.goto('/login/');
  await expect(page.locator('main.ob')).toHaveAttribute('data-step', 'login');
});

test('"그냥 둘러볼게!" enters the village', async ({ page }) => {
  await page.goto('/login/');
  await page.locator('#auth-guest').click();
  await page.waitForURL('**/village/');
  await page.waitForFunction(() => !!document.querySelector('#keys .k'));
});

test('nickname: 2–10 characters, Hangul, Latin letters and digits', async ({ page }) => {
  await page.goto('/login/?step=nick');
  const input = page.locator('#nick-input'), go = page.locator('#nick-submit'), help = page.locator('#nick-help');
  await expect(page.getByRole('heading', { level: 1, name: '이름이 뭐야?' })).toBeVisible();
  await expect(input).toBeFocused();
  await expect(go).toBeDisabled();
  await input.fill('눈');
  await expect(go).toBeDisabled();
  await expect(help).toContainText('1/10');
  await input.fill('눈송이');
  await expect(go).toBeEnabled();
  await expect(help).toContainText('3/10');
  await input.fill('눈송이!!');
  await expect(go).toBeDisabled();
  await expect(help).toContainText('한글, 영문, 숫자만');
  await input.fill('snow12345678');
  await expect(input).toHaveValue('snow123456'); // maxlength 10
  await expect(go).toBeEnabled();
});

test('reduced motion: the snow and the snowman stand still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const anim = await page.evaluate(() => ({
    flake: getComputedStyle(document.querySelector('.ob-flake')!).animationName,
    snowman: getComputedStyle(document.querySelector('.ob-art-snowman')!).animationName,
  }));
  expect(anim).toEqual({ flake: 'none', snowman: 'none' });
});

test('the village has no sign-in or sign-out button in solo mode', async ({ page }) => {
  await page.goto('/village/?off=grain,snow,stars,halos,glow&pr=1');
  await page.waitForFunction(() => !!document.querySelector('#keys .k'));
  await expect(page.locator('#signin')).toBeHidden();
  await expect(page.locator('#btn-signout')).toHaveCount(0);
});

test('the sign-in card links to the privacy page', async ({ page }) => {
  await page.goto('/login/');
  const link = page.getByRole('link', { name: '개인정보 처리방침' });
  await expect(link).toHaveAttribute('href', '/privacy/');
  await page.goto('/privacy/');
  await expect(page.getByRole('heading', { level: 1, name: '개인정보 처리방침' })).toBeVisible();
});
