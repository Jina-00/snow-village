import { test as base, expect, type Page } from '@playwright/test';

/** this browser's solo-mode id (persist.ts ensureMe reads it from localStorage 'snowman-me') */
export const ME = 'local-e2e-tester';

type Item = { kind: 'ball'; x: number; y: number; z: number; on: null; by: string; r: number; a: number; name?: string; msg?: string };
/** one big snowball a few steps in front of where the villager starts (player.ts: x 2, z 6, facing −z) */
export const ballAhead = (by: string, extra: Partial<Item> = {}): Record<string, Item> =>
  ({ e2eball: { kind: 'ball', x: 2, y: 0.6, z: 3.5, on: null, by, r: 0.6, a: 0, ...extra } });

/** every test fails if the page logs a console error or throws */
export const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await use(errors);
    expect(errors, 'console errors').toEqual([]);
  }, { auto: true }],
});
export { expect };

/**
 * Open the app in solo mode with a known id and (optionally) a village already in localStorage.
 * Heavy visual extras are switched off (debug.ts ?off=) so software WebGL keeps up; the layout is unchanged.
 */
export async function openApp(page: Page, items: Record<string, Item> = {}, query = '') {
  await page.addInitScript(([me, village]) => {
    if (sessionStorage.getItem('e2e-seeded')) return; // seed once, keep what the app saves after that
    sessionStorage.setItem('e2e-seeded', '1');
    localStorage.setItem('snowman-me', me);
    localStorage.setItem('snowman-village-v1', village);
    localStorage.setItem('snowman-guide-v1', 'full'); // the first-visit guide has its own spec (guide.spec.ts)
  }, [ME, JSON.stringify(items)] as const);
  await page.goto('/village/?off=grain,snow,stars,halos,glow&pr=1' + query);
  await page.waitForFunction(() => {
    const c = document.querySelector<HTMLCanvasElement>('#c');
    return !!c && c.width > 0 && !!document.querySelector('#keys .k');
  });
}

/** walk forward with the arrow key until the villager has really moved */
export async function walk(page: Page, ms = 500) {
  await page.focus('#c');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(ms);
  await page.keyboard.up('ArrowUp');
}

/** walk by touch: a real finger (CDP touch events) goes down on the snow and drags up the screen (input.ts virtual stick) */
export async function touchWalk(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const at = (y: number) => [{ x: 195, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(600) });
  for (let i = 1; i <= 15; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(600 - i * 8) });
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(300);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

/** click with the mouse on desktop, tap with a finger on the phone */
export async function press(page: Page, x: number, y: number) {
  if (page.viewportSize()!.width <= 560) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

export const isPhone = (page: Page) => page.viewportSize()!.width <= 560;
