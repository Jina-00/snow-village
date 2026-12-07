import type { Page, Locator } from '@playwright/test';
import { test, expect, openApp, ballAhead, isPhone, ME } from './fixtures';

/*
 * Snowball fight (docs/work/20261207-snowball-fight, AC-1 … AC-12). The thrown snowballs live in WebGL,
 * so snowballs.ts mirrors its counters on the canvas when they change:
 * #c[data-sb-thrown] (my throws), [data-sb-flying] (in the air now), [data-sb-hits] (landed on something other than the ground).
 */
const sb = (page: Page, k: 'thrown' | 'flying' | 'hits') => page.locator('#c').evaluate((c, k) => Number((c as HTMLElement).dataset['sb' + k[0].toUpperCase() + k.slice(1)]), k);

/** software WebGL runs a few frames a second and frames advance at most 0.05 s each, so a flight that takes
 *  ~0.7 s of game time can take several seconds on the wall clock: wait generously for it to land */
const LAND = 20_000;
/** remember every value an attribute takes from now on (a short-lived state can fall between two polls) */
async function watch(page: Page, sel: string, attr: string) {
  await page.locator(sel).evaluate((el, attr) => {
    const w = window as unknown as Record<string, string[]>; const seen: string[] = (w['seen:' + attr] = []);
    new MutationObserver(() => seen.push(el.getAttribute(attr) || '')).observe(el, { attributes: true, attributeFilter: [attr] });
  }, attr);
  return () => page.evaluate(attr => (window as unknown as Record<string, string[]>)['seen:' + attr], attr);
}
/** a keydown straight on the canvas (bubbles to window like a real one): for keys Playwright can't type (ㄹ), or a burst within one task */
const keydowns = (page: Page, key: string, times = 1) =>
  page.locator('#c').evaluate((c, [key, times]) => { for (let i = 0; i < (times as number); i++) c.dispatchEvent(new KeyboardEvent('keydown', { key: key as string, bubbles: true })); }, [key, times] as const);

async function throwKey(page: Page, key = 'f') {
  await page.focus('#c');
  await page.keyboard.press(key);
}
/** the stored snowball and the snowman count on the top bar */
async function saved(page: Page) {
  const ball = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('snowman-village-v1') || '{}').e2eball;
    return d && { x: d.x, y: d.y, z: d.z, r: d.r };
  });
  return { ball, count: await page.locator('#count').textContent() };
}
const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
async function tagOf(page: Page): Promise<Locator> {
  const tag = page.locator('.snv-pin .sv-tag', { hasText: '눈덩이' });
  await expect(tag).toBeVisible();
  await expect(tag).not.toHaveClass(/is-hidden/);
  return tag;
}

test.describe('throwing with the keyboard (desktop)', () => {
  test.beforeEach(({ page }) => { test.skip(isPhone(page), 'desktop only'); test.slow(); });

  test('AC-1 F throws one snowball, which comes down again', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('#c')).toHaveAttribute('data-sb-thrown', '0');
    const flown = await watch(page, '#c', 'data-sb-flying');
    await throwKey(page, 'F');
    await expect(page.locator('#c')).toHaveAttribute('data-sb-thrown', '1', { timeout: 1000 });
    await expect(page.locator('#c')).toHaveAttribute('data-sb-flying', '0', { timeout: LAND });
    expect((await flown()).map(Number).some(n => n >= 1)).toBe(true);
  });

  test('AC-2 the Korean layout key ㄹ throws too', async ({ page }) => {
    await openApp(page);
    await page.focus('#c');
    await keydowns(page, 'ㄹ');
    await expect(page.locator('#c')).toHaveAttribute('data-sb-thrown', '1', { timeout: 1000 });
  });

  test('AC-3 a short rest between throws', async ({ page }) => {
    await openApp(page);
    await page.focus('#c');
    await keydowns(page, 'f', 5); // five presses well within 200 ms
    expect(await sb(page, 'thrown')).toBe(1);
    await page.waitForTimeout(700);
    await page.keyboard.press('f');
    await expect(page.locator('#c')).toHaveAttribute('data-sb-thrown', '2', { timeout: 1000 });
  });

  test('AC-4 hitting my snowman only splats: nothing saved changes', async ({ page }) => {
    await openApp(page, ballAhead(ME));
    await expect(page.locator('#count')).toHaveText('1');
    const before = await saved(page);
    expect(before.ball).toBeTruthy();
    await throwKey(page);
    await expect(page.locator('#c')).toHaveAttribute('data-sb-hits', '1', { timeout: LAND });
    await page.waitForTimeout(3000);
    expect(await saved(page)).toEqual(before);
  });

  test("AC-5 hitting someone else's snowman: the same, and no toast", async ({ page }) => {
    await openApp(page, ballAhead('someone-else'));
    await expect(page.locator('#count')).toHaveText('1');
    const before = await saved(page);
    await throwKey(page);
    await expect(page.locator('#c')).toHaveAttribute('data-sb-hits', '1', { timeout: LAND });
    await expect(page.locator('#toast')).toBeHidden();
    await page.waitForTimeout(3000);
    expect(await saved(page)).toEqual(before);
    await expect(page.locator('#toast')).toBeHidden();
  });

  test('AC-6 on open snow it lands on the ground: no hit', async ({ page }) => {
    await openApp(page);
    await throwKey(page);
    await expect(page.locator('#c')).toHaveAttribute('data-sb-thrown', '1', { timeout: 1000 });
    await expect(page.locator('#c')).toHaveAttribute('data-sb-flying', '0', { timeout: LAND });
    await expect(page.locator('#c')).toHaveAttribute('data-sb-hits', '0');
  });

  test('AC-7 no throwing while rolling (Q held)', async ({ page }) => {
    await openApp(page);
    await page.focus('#c');
    await page.keyboard.down('q');
    await page.waitForTimeout(100);
    await page.keyboard.press('f');
    await page.waitForTimeout(300);
    await page.keyboard.up('q');
    expect(await sb(page, 'thrown')).toBe(0);
  });

  test('AC-7 no throwing while holding a snowball (W)', async ({ page }) => {
    await openApp(page, ballAhead(ME, { z: 4.8 })); // within lifting reach (tools/carry.ts REACH)
    await expect(page.locator('#count')).toHaveText('1');
    await page.focus('#c');
    await page.keyboard.press('w');
    expect(await page.locator('#toast').isVisible()).toBe(false); // lifted (a miss would say so in a toast at once)
    await page.keyboard.press('f');
    await page.waitForTimeout(300);
    expect(await sb(page, 'thrown')).toBe(0);
  });

  test('AC-8 f typed into the chat line is a letter, not a throw', async ({ page }) => {
    await openApp(page);
    await page.focus('#c');
    await page.keyboard.press('Enter');
    await expect(page.locator('#chat-input')).toBeFocused();
    await page.keyboard.type('f');
    await expect(page.locator('#chat-input')).toHaveValue('f');
    await page.waitForTimeout(300);
    expect(await sb(page, 'thrown')).toBe(0);
  });

  test('AC-9 no throw button with a mouse', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('#btn-throw')).toBeHidden();
  });

  test('AC-11 the key guide shows F 던지기', async ({ page }) => {
    await openApp(page);
    const row = page.locator('#keys .k', { has: page.locator('.sv-kbd', { hasText: /^F$/ }) });
    await expect(row).toBeVisible();
    await expect(row).toContainText('던지기');
  });

  test('AC-12 F does nothing while my card is open', async ({ page }) => {
    await openApp(page, ballAhead(ME, { name: '눈덩이' }));
    await (await tagOf(page)).click();
    await expect(page.locator('#snowcard')).toBeVisible();
    await page.locator('#snowcard .sv-close').focus();
    await page.keyboard.press('f');
    await page.waitForTimeout(300);
    expect(await sb(page, 'thrown')).toBe(0);
  });
});

test.describe('the throw button (phone)', () => {
  test.beforeEach(({ page }) => { test.skip(!isPhone(page), 'phone only'); test.slow(); });

  test('AC-9 a tap throws; it steps aside while decorating', async ({ page }) => {
    await openApp(page);
    const btn = page.locator('#btn-throw');
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute('aria-label', '눈덩이 던지기');
    const cooling = await watch(page, '#btn-throw', 'data-cooling');
    await btn.tap();
    await expect(page.locator('#c')).toHaveAttribute('data-sb-thrown', '1', { timeout: 1000 });
    await expect(btn).toHaveAttribute('data-cooling', 'false', { timeout: 3000 });
    expect(await cooling()).toContain('true'); // the icon dimmed for the rest in between
    await page.locator('[data-tool="deco"]').tap();
    await expect(btn).toBeHidden();
  });

  test('AC-10 throw sits above roll, neither covers the other or the dock', async ({ page }) => {
    await openApp(page);
    const t = (await page.locator('#btn-throw').boundingBox())!;
    const r = (await page.locator('#btn-roll').boundingBox())!;
    const d = (await page.locator('#dock').boundingBox())!;
    expect(overlap(t, r)).toBe(false);
    expect(overlap(t, d)).toBe(false);
    expect(overlap(r, d)).toBe(false);
    expect([t.x, t.width, t.height]).toEqual([r.x, 68, 68]);
    expect(Math.round(r.y - (t.y + t.height))).toBe(12); // space-3 between them
  });

  test('AC-11 the touch guide stays four rows', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('#keys .k')).toHaveCount(4);
  });

  test('AC-12 no throw button while my card is open', async ({ page }) => {
    await openApp(page, ballAhead(ME, { name: '눈덩이' }));
    await (await tagOf(page)).click();
    await expect(page.locator('#snowcard')).toBeVisible();
    await expect(page.locator('#btn-throw')).toBeHidden();
  });
});
