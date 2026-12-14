import { test, expect, openApp, walk, isPhone } from './fixtures';

/* Where the screen UI sits. Phone values come from the Mobile design (claude.ai Design "눈사람 마을 · 글래스 도크", Mobile.dc.html). */

test.describe('phone layout (Mobile design)', () => {
  test.beforeEach(async ({ page }) => { test.skip(!isPhone(page), 'phone only'); await openApp(page); });

  test('key guide sits under the title panel, rows stacked, touch wording', async ({ page }) => {
    const title = (await page.locator('#title').boundingBox())!;
    const keys = (await page.locator('#keys').boundingBox())!;
    expect(await page.locator('#keys').evaluate(e => e.parentElement!.id)).toBe('hud-left');
    expect(keys.x).toBe(title.x); // same left edge (space-3)
    expect(keys.y).toBeGreaterThan(title.y + title.height);
    expect(keys.y - (title.y + title.height)).toBeLessThanOrEqual(16);
    await expect(page.locator('#keys .k')).toHaveCount(4);
    await expect(page.locator('#keys')).toContainText('두 손가락');
    // "굴리기" and "드래그" are two key chips
    await expect(page.locator('#keys .k').nth(1).locator('.sv-kbd')).toHaveText(['굴리기', '드래그']);
    // rows are stacked: four rows are taller than one
    expect(keys.height).toBeGreaterThan(80);
    // the help button steps aside while the guide is showing
    await expect(page.locator('#btn-help')).toBeHidden();
  });

  test('photo and sound share the top row with the title; help takes the guide\'s spot once it folds', async ({ page }) => {
    const title = (await page.locator('#title').boundingBox())!;
    const icons = (await page.locator('#hud-icons').boundingBox())!;
    expect(Math.abs(icons.y - title.y)).toBeLessThanOrEqual(2);
    expect(icons.x + icons.width).toBe(390 - 12);
    await walk(page);
    await expect(page.locator('#btn-help')).toBeVisible();
    expect(await page.locator('#btn-help').evaluate(e => e.parentElement!.id)).toBe('hud-left');
    const panel = (await page.locator('#title').boundingBox())!, help = (await page.locator('#btn-help').boundingBox())!;
    expect(help.y - (panel.y + panel.height)).toBeGreaterThanOrEqual(0);
    expect(help.y - (panel.y + panel.height)).toBeLessThanOrEqual(8);
  });

  test('toolbar is the design-system part as is: 64×48 buttons, centred', async ({ page }) => {
    for (const b of await page.locator('#tools .sv-tool').all()) {
      const r = (await b.boundingBox())!;
      expect([r.width, r.height]).toEqual([64, 48]);
    }
    const dock = (await page.locator('#tools').boundingBox())!;
    expect(Math.abs(dock.x + dock.width / 2 - 195)).toBeLessThanOrEqual(1);
  });

  test('roll button floats just above the dock, at the left edge', async ({ page }) => {
    const roll = (await page.locator('#btn-roll').boundingBox())!;
    const dock = (await page.locator('#tools').boundingBox())!;
    expect([roll.x, roll.width, roll.height]).toEqual([12, 68, 68]);
    const gap = dock.y - (roll.y + roll.height);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(8);
  });

  test('no people list on the phone; the panel stays only for the sign-in button', async ({ page }) => {
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('#people')!.hidden = false;
      document.querySelector('#chips')!.innerHTML = '<span class="sv-chip who me"><span>나</span></span>';
    });
    await expect(page.locator('#people')).toBeHidden();
    await page.evaluate(() => { document.querySelector<HTMLElement>('#signin')!.hidden = false; });
    await expect(page.locator('#people')).toBeVisible();
    await expect(page.locator('#chips')).toBeHidden();
    // one short word on the phone too: the sign-in page (/login/) offers Google and email
    expect(await page.locator('#signin').evaluate(e => (e as HTMLElement).innerText.trim())).toBe('로그인');
  });

  test('plaza rows are compact', async ({ page }) => {
    await page.locator('#where').tap();
    await expect(page.locator('#plazas button').first()).toBeVisible();
    // the list re-renders every 0.5 s, so measure every row in one go
    const heights = await page.locator('#plazas').evaluate(l => [...l.querySelectorAll('button')].map(b => b.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(0);
    for (const h of heights) expect(h).toBeLessThanOrEqual(32);
  });
});

test.describe('desktop layout', () => {
  test.beforeEach(async ({ page }) => { test.skip(isPhone(page), 'desktop only'); await openApp(page); });

  test('key guide is one row in the dock, above the tools; no help button', async ({ page }) => {
    expect(await page.locator('#keys').evaluate(e => e.parentElement!.id)).toBe('dock');
    const keys = (await page.locator('#keys').boundingBox())!;
    const tools = (await page.locator('#tools').boundingBox())!;
    expect(keys.y + keys.height).toBeLessThanOrEqual(tools.y);
    expect(keys.height).toBeLessThan(50);
    await expect(page.locator('#keys')).toContainText('누른 채 걸으면 굴리기');
    await expect(page.locator('#btn-help')).toBeHidden();
    await expect(page.locator('#btn-roll')).toBeHidden();
  });

  test('narrowing the window moves the guide under the title, widening brings it back', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.locator('#keys').evaluate(e => e.parentElement!.id)).toBe('hud-left');
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => page.locator('#keys').evaluate(e => e.parentElement!.id)).toBe('dock');
  });
});
