import { test, expect } from './fixtures';

const URL = '/village/?off=grain,snow,stars,halos,glow&pr=1';

test('the guide shows once: five cards, then the village', async ({ page }) => {
  test.slow(); // two loads of the village in software WebGL
  await page.goto(URL);
  const guide = page.getByRole('dialog', { name: '마을 안내' });
  await expect(guide).toBeVisible();
  await expect(guide).toContainText('1 / 5');
  await expect(guide.getByRole('button', { name: '이전 장' })).toHaveCount(0);
  await expect(page.locator('#app')).toHaveAttribute('inert', '');
  await expect(guide).toBeFocused();

  await page.keyboard.press('ArrowRight');
  await expect(guide).toContainText('2 / 5');
  await page.keyboard.press('ArrowLeft');
  await expect(guide).toContainText('1 / 5');
  for (let i = 0; i < 4; i++) await guide.getByRole('button', { name: '다음 장' }).click();
  await expect(guide).toContainText('5 / 5');
  await expect(guide.getByRole('button', { name: '건너뛰기' })).toHaveCount(0);

  await guide.getByRole('button', { name: '마을 둘러보기' }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.locator('#app')).not.toHaveAttribute('inert', '');

  await page.reload();
  await page.waitForFunction(() => !!document.querySelector('#keys .k'));
  await expect(guide).toHaveCount(0);
});

test('Esc skips it and it stays away', async ({ page }) => {
  await page.goto(URL);
  const guide = page.getByRole('dialog', { name: '마을 안내' });
  await expect(guide).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guide).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('snowman-guide-v1'))).toBe('full');
});
