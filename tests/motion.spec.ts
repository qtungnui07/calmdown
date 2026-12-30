import { test, expect } from '@playwright/test';

const sidebar = (page: import('@playwright/test').Page) => page.locator('.sidebar');

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});


test('dashboard has a visible motion replay and preserves reduced motion', async ({ page }, testInfo) => {
  const reactKeyWarnings: string[] = [];
  page.on('console', message => {
    if (message.text().includes('two children with the same key')) reactKeyWarnings.push(message.text());
  });
  await page.goto('/');
  const replay = page.getByRole('button', { name: 'Xem lại chuyển động', exact: true });
  await expect(page.locator('.calm-scene')).toHaveCount(1);
  await expect(replay).toBeVisible();
  await replay.click();
  await expect(replay).toBeFocused();
  await expect(page.locator('.welcome-card')).toHaveCSS('animation-name', /cove-welcome-reveal/);
  await expect(page.locator('.ring-value')).toHaveCSS('animation-name', 'cove-ring-fill');
  const scene = page.locator('.calm-scene');
  const box = await scene.boundingBox();
  if (!box) throw new Error('The dashboard scene is not rendered');
  const before = await page.screenshot({ path: testInfo.outputPath('scene-before.png'), clip: box });
  await page.waitForTimeout(550);
  const after = await page.screenshot({ path: testInfo.outputPath('scene-after.png'), clip: box });
  expect(before.equals(after), 'Rendered scene pixels must change, not only computed CSS').toBe(false);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(replay).toBeDisabled();
  await expect.poll(() => page.evaluate(() => document.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running').length)).toBe(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(replay).toBeEnabled();
  await replay.click();
  await expect(replay).toBeFocused();
  await expect(page.locator('.calm-scene')).toHaveCount(1);
  expect(reactKeyWarnings).toEqual([]);
});

test('dialogs, popovers and task feedback animate and restore focus', async ({ page }, testInfo) => {
  await page.goto('/');
  const addTask = sidebar(page).getByRole('button', { name: /Thêm việc mới/ });
  await addTask.click();
  const backdrop = page.locator('.modal-backdrop');
  const modalExitObserved = backdrop.evaluate((element) => new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (!element.classList.contains('is-closing')) return;
      observer.disconnect();
      resolve(true);
    });
    observer.observe(element, { attributes: true, attributeFilter: ['class'] });
    window.setTimeout(() => { observer.disconnect(); resolve(false); }, 2000);
  }));
  await expect(backdrop).toBeVisible();
  await expect(page.locator('.modal')).toHaveCSS('animation-name', 'cove-modal-pop');
  await page.keyboard.press('Escape');
  expect(await modalExitObserved).toBe(true);
  await expect(page.locator('.modal')).toHaveCSS('animation-name', 'cove-modal-out');
  await expect(backdrop).toHaveCount(0);
  await expect(addTask).toBeFocused();

  const bell = page.getByRole('button', { name: 'Nhắc việc', exact: true });
  await bell.click();
  await expect(page.locator('.reminders-popover')).toBeVisible();
  await expect(page.locator('.reminders-popover')).toHaveCSS('animation-name', 'popover-in');
  const exitObserved = page.locator('.reminders-popover').evaluate((popover) => new Promise((resolve) => {
    if (popover.classList.contains('is-closing')) { resolve(true); return; }
    const observer = new MutationObserver(() => {
      if (!popover.classList.contains('is-closing')) return;
      observer.disconnect();
      resolve(true);
    });
    observer.observe(popover, { attributes: true, attributeFilter: ['class'] });
    window.setTimeout(() => { observer.disconnect(); resolve(false); }, 2000);
  }));
  await bell.click();
  await expect(page.locator('.reminders-popover')).toHaveCount(0);
  expect(await exitObserved).toBe(true);

  await sidebar(page).getByRole('button', { name: /Việc của tôi/ }).click();
  await page.getByRole('tab', { name: /Tất cả/ }).click();
  await page.getByRole('button', { name: 'Hoàn thành: Hoàn thiện bản trình bày dự án', exact: true }).click();
  await expect(page.locator('.toast.is-completion')).toBeVisible();
  await expect(page.locator('.task-item.is-completing')).toHaveCount(1);
  await expect(page.locator('.task-item.is-completing .task-check')).toHaveCSS('animation-name', 'cove-task-pop');
  await sidebar(page).getByRole('button', { name: 'Tổng quan', exact: true }).click();
  const ring = page.locator('.progress-ring');
  await expect.poll(async () => {
    const accessible = await ring.getAttribute('aria-label');
    const visible = await ring.locator('strong').innerText();
    return visible === accessible?.replace('Đã hoàn thành ', '');
  }).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('animated-dashboard.png'), fullPage: true });
});

test('calendar and mobile menu transitions preserve navigation and reduce accessibly', async ({ page }, testInfo) => {
  await page.goto('/');
  await sidebar(page).getByRole('button', { name: 'Lịch', exact: true }).click();
  const month = page.locator('.calendar-toolbar h2');
  const previousMonth = await month.innerText();
  await page.getByRole('button', { name: 'Tháng sau', exact: true }).click();
  await expect(month).not.toHaveText(previousMonth);
  await expect(page.locator('.full-calendar-grid')).toHaveCSS('animation-name', 'cove-rise');
  await page.locator('.calendar-day:not(.other-month):not(.selected)').first().click();
  await expect(page.locator('.agenda-content')).toHaveCSS('animation-name', 'cove-rise');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click();
  const drawer = page.locator('.sidebar');
  const overlay = page.locator('.sidebar-overlay');
  await expect(drawer).toHaveClass(/sidebar-mobile-open/);
  await expect(overlay).toHaveCSS('visibility', 'visible');
  await expect(page.getByRole('button', { name: 'Đóng menu', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Đóng menu', exact: true }).click();
  await expect(drawer).not.toHaveClass(/sidebar-mobile-open/);
  await expect(overlay).not.toHaveClass(/is-open/);
  await expect(drawer).toHaveAttribute('inert', '');
  await expect(page.getByRole('button', { name: 'Mở menu', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Tổng quan', exact: true }).last().click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(async () => page.locator('.view-transition').evaluate((element) => parseFloat(getComputedStyle(element).animationDuration))).toBeLessThanOrEqual(0.00001);
  await page.screenshot({ path: testInfo.outputPath('animated-mobile.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
