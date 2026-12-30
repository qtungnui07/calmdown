import { test, expect } from '@playwright/test';

const sidebar = (page: import('@playwright/test').Page) => page.locator('.sidebar');

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

test('dialogs, popovers and task feedback animate and restore focus', async ({ page }, testInfo) => {
  await page.goto('/');
  const addTask = sidebar(page).getByRole('button', { name: /Thêm việc mới/ });
  await addTask.click();
  const backdrop = page.locator('.modal-backdrop');
  await expect(backdrop).toBeVisible();
  await expect(page.locator('.modal')).toHaveCSS('animation-name', 'cove-modal-pop');
  await page.keyboard.press('Escape');
  await expect(backdrop).toHaveClass(/is-closing/);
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
