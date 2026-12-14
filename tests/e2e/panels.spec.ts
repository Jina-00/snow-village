import { test, expect, openApp, walk, touchWalk, isPhone } from './fixtures';

/* What folds away once you start walking: the usage guide (phone), the plaza list and the decorate tool. */

test.describe('usage guide on the phone', () => {
  test.beforeEach(async ({ page }) => { test.skip(!isPhone(page), 'phone only'); await openApp(page); });

  test('is open on arrival and folds when you walk by touch', async ({ page }) => {
    await expect(page.locator('#keys')).toBeVisible();
    await expect(page.locator('#btn-help')).toHaveAttribute('aria-expanded', 'true');
    await touchWalk(page);
    await expect(page.locator('#keys')).toBeHidden();
    await expect(page.locator('#btn-help')).toHaveAttribute('aria-expanded', 'false');
  });

  test('the help button opens and closes it', async ({ page }) => {
    await walk(page);
    await expect(page.locator('#keys')).toBeHidden();
    await page.locator('#btn-help').tap();
    await expect(page.locator('#keys')).toBeVisible();
    await expect(page.locator('#btn-help')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#btn-help')).toBeHidden(); // it steps aside while the guide shows
    await page.locator('#keys').tap(); // so the guide itself folds it
    await expect(page.locator('#keys')).toBeHidden();
    await expect(page.locator('#btn-help')).toBeVisible();
  });

  test('from a tool, help goes back to walking and shows the guide', async ({ page }) => {
    await walk(page);
    await page.locator('#tools [data-tool="deco"]').tap();
    await expect(page.locator('#tray')).toBeVisible();
    await page.locator('#btn-help').tap();
    await expect(page.locator('#tray')).toBeHidden();
    await expect(page.locator('#tools [data-tool="deco"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#keys')).toBeVisible();
  });

  test('the erase hint still shows while the guide is folded', async ({ page }) => {
    await walk(page);
    await page.locator('#tools [data-tool="erase"]').tap();
    await expect(page.locator('#keys')).toBeVisible();
    await expect(page.locator('#keys')).toContainText('지울 것을 탭해줘');
  });
});

test('walking ends decorating', async ({ page }) => {
  await openApp(page);
  const deco = page.locator('#tools [data-tool="deco"]');
  await deco.click();
  await expect(page.locator('#tray')).toBeVisible();
  if (isPhone(page)) await touchWalk(page); else await walk(page);
  await expect(deco).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#tray')).toBeHidden();
});

test('desktop: the key guide stays after walking', async ({ page }) => {
  test.skip(isPhone(page), 'desktop only');
  await openApp(page);
  await walk(page);
  await expect(page.locator('#keys')).toBeVisible();
});

test.describe('plaza list', () => {
  test.beforeEach(async ({ page }) => { await openApp(page); });

  test('opens from the place chip and closes when you walk', async ({ page }) => {
    await page.locator('#where').click();
    await expect(page.locator('#plazas')).toBeVisible();
    await expect(page.locator('#where')).toHaveAttribute('aria-expanded', 'true');
    await walk(page);
    await expect(page.locator('#plazas')).toBeHidden();
    await expect(page.locator('#where')).toHaveAttribute('aria-expanded', 'false');
  });

  test('G toggles it', async ({ page }) => {
    await page.focus('#c');
    await page.keyboard.press('g');
    await expect(page.locator('#plazas')).toBeVisible();
    await page.keyboard.press('g');
    await expect(page.locator('#plazas')).toBeHidden();
  });

  test('on the phone it opens over the key guide', async ({ page }) => {
    test.skip(!isPhone(page), 'phone only');
    await page.locator('#where').tap();
    const hit = await page.evaluate(() => {
      const r = document.querySelector('#plazas button:nth-child(2)')!.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('#plazas') !== null;
    });
    expect(hit).toBe(true);
  });
});
