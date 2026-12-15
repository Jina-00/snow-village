import { test, expect } from '@playwright/test';
// iOS Safari zooms into inputs under 16px and never zooms back out
test('inputs are 16px on touch screens', async ({ page, isMobile }) => {
  await page.goto('/village/');
  const sizes = await page.evaluate(() => {
    const probe = (cls: string, id = '') => { const e = document.createElement('input'); e.className = cls; if (id) e.id = id; document.body.append(e); const s = getComputedStyle(e).fontSize; e.remove(); return s; };
    const chat = document.querySelector('#chat input'); return { field: probe('sv-field'), chat: chat ? getComputedStyle(chat).fontSize : null };
  });
  const want = isMobile ? '16px' : '15px';
  expect(sizes.field).toBe(want);
  if (sizes.chat) expect(sizes.chat).toBe(isMobile ? '16px' : '14px');
});
