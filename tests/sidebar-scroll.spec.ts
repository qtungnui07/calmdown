import { test, expect } from '@playwright/test';

test('a short desktop sidebar stays scrollable without Windows scrollbar arrows', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 620 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();

  const sidebar = page.getByRole('complementary', { name: 'Cove', exact: true });
  await expect(sidebar).toBeVisible();
  const before = await sidebar.evaluate((element) => {
    const style = getComputedStyle(element);
    const webkit = new Map<string, CSSStyleDeclaration>();
    for (const sheet of document.styleSheets) {
      if (sheet.href && new URL(sheet.href, location.href).origin !== location.origin) continue;
      for (const rule of sheet.cssRules) {
        if (rule instanceof CSSStyleRule && rule.selectorText.includes('.sidebar::-webkit-scrollbar')) {
          webkit.set(rule.selectorText, rule.style);
        }
      }
    }
    return {
      scrollable: element.scrollHeight > element.clientHeight,
      width: style.scrollbarWidth,
      color: style.scrollbarColor,
      gutter: style.scrollbarGutter,
      overflowX: style.overflowX,
      track: webkit.get('.sidebar::-webkit-scrollbar-track')?.backgroundColor,
      thumb: webkit.get('.sidebar::-webkit-scrollbar-thumb')?.borderRadius,
      scrollbarWidth: webkit.get('.sidebar::-webkit-scrollbar')?.width,
      arrowButtons: webkit.get('.sidebar::-webkit-scrollbar-button')?.display,
    };
  });
  expect(before).toMatchObject({
    scrollable: true,
    width: 'thin',
    color: 'rgb(201, 211, 194) rgba(0, 0, 0, 0)',
    gutter: 'stable',
    overflowX: 'hidden',
    track: 'transparent',
    thumb: '999px',
    scrollbarWidth: '6px',
    arrowButtons: 'none',
  });

  const preference = page.getByRole('combobox', { name: 'Chế độ chuyển động' });
  await sidebar.focus();
  await expect(sidebar).toBeFocused();
  await page.keyboard.press('End');
  await expect.poll(() => sidebar.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await preference.focus();
  await expect(preference).toBeInViewport();
  await preference.selectOption('allow');
  await expect(preference).toHaveValue('allow');

  await sidebar.evaluate((element) => { element.scrollTop = 0; });
  await page.mouse.move(120, 300);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => sidebar.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await preference.focus();
  await expect(preference).toBeInViewport();
  const image = testInfo.outputPath('short-desktop-sidebar.png');
  await sidebar.screenshot({ path: image });
  await testInfo.attach('short-desktop-sidebar', { path: image, contentType: 'image/png' });
});
