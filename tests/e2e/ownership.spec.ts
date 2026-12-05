import type { Page } from '@playwright/test';
import { test, expect, openApp, ballAhead, press, ME } from './fixtures';

/*
 * Clicking a snowman: mine opens its card, someone else's does nothing (no card, no toast).
 * The same ball is placed at the same spot in both cases, so a click on "mine" that opens the card
 * proves the same point really lands on the ball when it is someone else's.
 */

/** the snowball's name tag once it is on screen */
async function tagOf(page: Page) {
  const tag = page.locator('.snv-pin .sv-tag', { hasText: '눈덩이' });
  await expect(tag).toBeVisible();
  await expect(tag).not.toHaveClass(/is-hidden/);
  return tag;
}
/** a point on the ball itself: just below the pin that holds the tag over its top */
async function ballPoint(page: Page) {
  const pin = (await page.locator('.snv-pin', { has: page.locator('.sv-tag', { hasText: '눈덩이' }) }).boundingBox())!;
  return { x: pin.x + pin.width / 2, y: pin.y + pin.height + 30 };
}

test.describe('my snowman', () => {
  test.beforeEach(async ({ page }) => { await openApp(page, ballAhead(ME, { name: '눈덩이' })); });

  test('a click on the ball opens my card', async ({ page }) => {
    await tagOf(page);
    const p = await ballPoint(page);
    await press(page, p.x, p.y);
    await expect(page.locator('#snowcard')).toBeVisible();
    // and it stays open: on a phone the tap's trailing click lands on the scrim and must not close it
    await page.waitForTimeout(700);
    await expect(page.locator('#snowcard')).toBeVisible();
    await expect(page.locator('#sc-name')).toHaveValue('눈덩이');
  });

  test('a click on the name tag opens my card', async ({ page }) => {
    await (await tagOf(page)).click();
    await expect(page.locator('#snowcard')).toBeVisible();
  });
});

test.describe("someone else's snowman", () => {
  test.beforeEach(async ({ page }) => { await openApp(page, ballAhead('someone-else', { name: '눈덩이', msg: '안녕' })); });

  test('a click on the ball shows nothing', async ({ page }) => {
    await tagOf(page);
    const p = await ballPoint(page);
    await press(page, p.x, p.y);
    await page.waitForTimeout(500);
    await expect(page.locator('#snowcard')).toBeHidden();
    await expect(page.locator('#toast')).toBeHidden();
  });

  test('its name tag is only a label: not clickable, and a click there shows nothing', async ({ page }) => {
    const tag = await tagOf(page);
    await expect(tag).toHaveClass(/is-static/);
    expect(await tag.evaluate(e => getComputedStyle(e).pointerEvents)).toBe('none');
    const r = (await tag.boundingBox())!;
    await press(page, r.x + r.width / 2, r.y + r.height / 2);
    await page.waitForTimeout(500);
    await expect(page.locator('#snowcard')).toBeHidden();
    await expect(page.locator('#toast')).toBeHidden();
  });

  test('E beside it does not open its card', async ({ page }) => {
    await tagOf(page);
    await page.focus('#c');
    await page.keyboard.press('e');
    await expect(page.locator('#snowcard')).toBeHidden();
  });
});
