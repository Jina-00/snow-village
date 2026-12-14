import { test, expect, openApp, walk, isPhone } from './fixtures';
import type { Page } from '@playwright/test';

/* The feedback card. Solo mode has no server, so ?fb=ok|fail|rate (debug.ts) plays a signed-in person and its answer. */

test.slow(); // many steps in one test, and each waits on software-WebGL frames

const open = async (page: Page, fb = 'ok') => {
  await openApp(page, {}, `&fb=${fb}`);
  await page.locator('#btn-feedback').click();
  await expect(page.locator('#feedback')).toBeVisible();
};
const chip = (page: Page, name: string) => page.getByRole('radio', { name });
const send = (page: Page) => page.locator('#feedback .fb-send');
const fill = async (page: Page, contact = '') => {
  await chip(page, '불편한 점').click();
  await page.locator('#fb-body').fill('눈사람이 저장이 안 돼');
  await page.locator('#fb-contact').fill(contact);
};

test('solo mode has no feedback entry', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#btn-sound')).toBeVisible();
  await expect(page.locator('#btn-feedback')).toHaveCount(0);
  await expect(page.locator('#feedback')).toHaveCount(0);
});

test('the entry is first in the top row', async ({ page }) => {
  await openApp(page, {}, '&fb=ok');
  const btn = page.locator('#hud-icons > :first-child');
  await expect(btn).toHaveId('btn-feedback');
  await expect(btn).toHaveAttribute('aria-label', '의견 보내기');
  await expect(btn).toHaveAttribute('title', '의견 보내기');
  await expect(btn).toHaveAttribute('aria-haspopup', 'dialog');
  // solo mode: the letter, photo and sound (help lives under the title)
  await expect(page.locator('#hud-icons > button')).toHaveCount(3);
  const title = (await page.locator('#title').boundingBox())!, icons = (await page.locator('#hud-icons').boundingBox())!;
  expect(title.x + title.width).toBeLessThanOrEqual(icons.x);
});

test('phone: the guide and the help button take turns under the title', async ({ page }) => {
  test.skip(!isPhone(page), 'phone only');
  await openApp(page, {}, '&fb=ok');
  await expect(page.locator('#keys')).toBeVisible();
  await expect(page.locator('#btn-help')).toBeHidden();
  await page.locator('#keys').tap();
  await expect(page.locator('#keys')).toBeHidden();
  await expect(page.locator('#btn-help')).toBeVisible();
  expect(await page.locator('#btn-help').evaluate(e => e.parentElement!.id)).toBe('hud-left');
  await page.locator('#btn-help').tap();
  await expect(page.locator('#keys')).toBeVisible();
  await expect(page.locator('#btn-help')).toBeHidden();
  await expect(page.locator('#c')).toBeFocused();
  // the erase hint is a state, not a guide: tapping it keeps it
  await page.locator('#tools [data-tool="erase"]').tap();
  await page.locator('#keys').click({ force: true });
  await expect(page.locator('#keys')).toBeVisible();
  await expect(page.locator('#btn-help')).toBeHidden();
});

test('the card: chips, fields, and when 보내기 is on', async ({ page }) => {
  await open(page);
  await expect(page.locator('#feedback')).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#feedback .sv-fine')).toHaveCount(0);
  await expect(page.getByRole('radiogroup', { name: '의견 종류' })).toBeVisible();
  await expect(page.locator('#feedback .sv-label')).toHaveText(['내용', '답장 받을 연락처 (선택)']);
  await expect(chip(page, '불편한 점')).toBeFocused();
  await expect(page.locator('#feedback [aria-checked="true"]')).toHaveCount(0);
  await expect(page.locator('#fb-contact')).toHaveValue('');
  await expect(page.locator('#fb-body')).toHaveAttribute('placeholder', '하고 싶은 이야기를 적어줘');
  await expect(send(page)).toBeDisabled();

  await chip(page, '바라는 점').click();
  await expect(page.locator('#feedback [aria-checked="true"]')).toHaveText('바라는 점');
  await expect(page.locator('#fb-body')).toHaveAttribute('placeholder', '있으면 좋겠는 걸 알려줘');
  await page.locator('#fb-body').fill('   ');
  await expect(send(page)).toBeDisabled();
  await page.locator('#fb-body').fill('장식이 더 있으면 좋겠어');
  await expect(send(page)).toBeEnabled(); // the contact is optional

  // arrows move between the chips and pick
  await chip(page, '바라는 점').focus();
  await page.keyboard.press('ArrowRight');
  await expect(chip(page, '하고 싶은 말')).toBeFocused();
  await expect(chip(page, '하고 싶은 말')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(chip(page, '불편한 점')).toHaveAttribute('aria-checked', 'true');

  // the whole sheet fits, button included
  const card = (await page.locator('#feedback').boundingBox())!, button = (await send(page).boundingBox())!;
  expect(card.y).toBeGreaterThanOrEqual(0);
  expect(button.y + button.height).toBeLessThanOrEqual(page.viewportSize()!.height);
});

test('Tab stays in the card; Esc, ✕ and the scrim close it and give the scene the focus', async ({ page }) => {
  await open(page);
  await fill(page);
  await chip(page, '불편한 점').focus();
  for (const next of ['#fb-body', '#fb-contact', '.fb-legal', '.fb-send', '.sv-close', '[data-kind="bug"]']) {
    await page.keyboard.press('Tab');
    await expect(page.locator(`#feedback ${next}`)).toBeFocused();
  }
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#feedback .sv-close')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(send(page)).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('#feedback')).toBeHidden();
  await expect(page.locator('#c')).toBeFocused();
  await page.locator('#btn-feedback').click();
  await page.locator('#feedback .sv-close').click();
  await expect(page.locator('#feedback')).toBeHidden();
  await page.locator('#btn-feedback').click();
  await page.waitForTimeout(600); // a click right after opening is ignored
  await page.mouse.click(5, 5);
  await expect(page.locator('#feedback')).toBeHidden();
});

test('typing in the card never reaches the village', async ({ page }) => {
  await openApp(page, {}, '&fb=ok');
  await page.locator('#where').click(); // walking would close this list, and fold the phone guide
  await page.locator('#btn-feedback').click();
  for (const field of ['#fb-body', '#fb-contact']) {
    await page.locator(field).click();
    await page.keyboard.type('qwe34mpgf');
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(500);
    await page.keyboard.up('ArrowUp');
    await expect(page.locator(field)).toHaveValue('qwe34mpgf');
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#plazas')).toBeVisible();
  await expect(page.locator('#btn-sound')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#tools [aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator('#chat')).toBeHidden();
  await expect(page.locator('#snowcard')).toBeHidden();
  await expect(page.locator('#toast')).toBeHidden();
  if (isPhone(page)) await expect(page.locator('#btn-help')).toHaveAttribute('aria-expanded', 'true');
});

test('limits, and Enter never sends from a field', async ({ page }) => {
  await open(page);
  await chip(page, '불편한 점').click();
  await page.locator('#fb-body').fill('가'.repeat(1100));
  await expect(page.locator('#fb-count')).toHaveText('1000/1000');
  await page.locator('#fb-body').fill('첫 줄');
  await page.locator('#fb-body').press('Enter');
  await expect(page.locator('#fb-body')).toHaveValue('첫 줄\n');
  await page.locator('#fb-contact').fill('a'.repeat(120));
  await expect(page.locator('#fb-contact')).toHaveValue('a'.repeat(100));
  await page.locator('#fb-contact').press('Enter');
  await page.waitForTimeout(600);
  await expect(page.locator('#feedback')).toBeVisible();
  await expect(send(page)).toHaveText('보내기');
});

test('the draft survives closing; sending empties it', async ({ page }) => {
  await open(page);
  await fill(page, 'snow@example.com');
  await page.keyboard.press('Escape');
  await page.locator('#btn-feedback').click();
  await expect(chip(page, '불편한 점')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#fb-body')).toHaveValue('눈사람이 저장이 안 돼');
  await expect(page.locator('#fb-contact')).toHaveValue('snow@example.com');

  // read inside the page: the pretend answer takes only 0.3 s, less than a slow runner's round trip
  const sending = await send(page).evaluate(async (b: HTMLElement) => {
    b.click(); await new Promise(r => setTimeout(r, 30));
    return [b.textContent, b.getAttribute('aria-disabled')];
  });
  expect(sending).toEqual(['보내는 중…', 'true']);
  await expect(page.locator('#feedback')).toBeHidden();
  await expect(page.locator('#toast')).toHaveText('보냈어! 적어 준 연락처로 답장할게.');
  await page.locator('#btn-feedback').click();
  await expect(page.locator('#fb-body')).toHaveValue('');
  await expect(page.locator('#fb-contact')).toHaveValue('');
  await expect(page.locator('#feedback [aria-checked="true"]')).toHaveCount(0);

  await fill(page);
  await send(page).click();
  await expect(page.locator('#toast')).toHaveText('보냈어! 고마워.');
});

for (const [fb, message] of [['fail', '지금은 보낼 수 없어. 잠시 뒤에 다시 해줘.'], ['rate', '조금 쉬었다가 다시 보내줘.']]) {
  test(`?fb=${fb} keeps what was written and says why`, async ({ page }) => {
    await open(page, fb);
    await fill(page, 'snow@example.com');
    await send(page).click();
    await expect(page.getByRole('alert')).toHaveText(message);
    await expect(page.locator('#fb-body')).toHaveValue('눈사람이 저장이 안 돼');
    await expect(page.locator('#fb-contact')).toHaveValue('snow@example.com');
    await expect(send(page)).toBeEnabled();
    await expect(send(page)).toBeFocused();
    await page.locator('#fb-body').press('End');
    await page.keyboard.type('.');
    await expect(page.locator('#fb-error')).toBeHidden();
  });
}

test('closed while sending: a failure shows as a toast and the draft stays', async ({ page }) => {
  await open(page, 'fail');
  await fill(page);
  // close before the 0.3 s answer arrives, in one go
  await send(page).evaluate(async (b: HTMLElement) => {
    b.click(); await new Promise(r => setTimeout(r, 30));
    b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
  await expect(page.locator('#feedback')).toBeHidden();
  await expect(page.locator('#toast')).toHaveText('지금은 보낼 수 없어. 잠시 뒤에 다시 해줘.');
  await page.locator('#btn-feedback').click();
  await expect(page.locator('#fb-body')).toHaveValue('눈사람이 저장이 안 돼');
});

test('walking still works after the card closes', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Escape');
  await page.locator('#where').click();
  await walk(page);
  await expect(page.locator('#plazas')).toBeHidden();
});

// one test per width: five plazas each is already slow on software WebGL
for (const width of [320, 360, 361, 375, 389]) {
  test(`phone ${width}px: the title drops 눈사람 N and never covers the feedback button`, async ({ page }) => {
    test.skip(!isPhone(page), 'phone only');
    await openApp(page, {}, '&fb=ok');
    await expect(page.locator('#title .meta')).toBeVisible(); // 390 keeps the count
    // solo mode has no sign-out button: stand one in, so the row is as wide as for someone signed in (four icons)
    await page.evaluate(() => {
      const b = document.querySelector('#btn-sound')!.cloneNode(true) as HTMLElement;
      b.id = 'e2e-signout'; document.querySelector('#hud-icons')!.append(b);
    });
    await expect(page.locator('#hud-icons > button')).toHaveCount(4);
    await page.setViewportSize({ width, height: 700 });
    await expect(page.locator('#title .meta')).toBeHidden();
    await expect(page.locator('#count')).toHaveCount(1);
    for (const name of ['눈꽃 광장', '삼나무 광장', '고드름 광장', '별빛 광장', '토끼 광장']) {
      await page.locator('#where').dispatchEvent('click');
      await page.locator('#plazas button', { hasText: name }).dispatchEvent('click');
      await expect(page.locator('#where-name')).toHaveText(name);
      const m = await page.evaluate(() => {
        const title = document.querySelector('#title')!.getBoundingClientRect(), b = document.querySelector('#btn-feedback')!.getBoundingClientRect();
        const x = b.x + b.width / 2, y = b.y + b.height / 2;
        return { gap: b.x - title.right, x, y, hit: !!document.elementFromPoint(x, y)!.closest('#btn-feedback') };
      });
      expect(m.gap, name).toBeGreaterThanOrEqual(0);
      expect(m.hit, name).toBe(true);
      await page.touchscreen.tap(m.x, m.y);
      await expect(page.locator('#feedback')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#feedback')).toBeHidden();
    }
  });
}
