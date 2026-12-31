import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';

const preference = (page: import('@playwright/test').Page) => page.getByRole('combobox', { name: 'Chế độ chuyển động' });
const animationState = (page: import('@playwright/test').Page) => page.locator('.cove-water g').evaluate((element) => {
  const animation = getComputedStyle(element);
  return { name: animation.animationName, duration: parseFloat(animation.animationDuration), iterations: animation.animationIterationCount };
});

async function sceneScreenshot(page: import('@playwright/test').Page) {
  return page.locator('.welcome-art').screenshot();
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
});

test('the explicit Cove opt-in visibly moves the scene and explicit reduction stops it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await expect(preference(page)).toHaveValue('system');
  await expect(page.locator('html')).toHaveAttribute('data-cove-motion', 'system');
  await expect(page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).resolves.toBe(true);
  await expect.poll(() => animationState(page)).toMatchObject({ name: 'cove-water-drift', duration: 0.00001, iterations: '1' });
  await expect(page.getByRole('button', { name: 'Xem lại chuyển động' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Thu gọn Cove' })).toHaveCount(0);

  await preference(page).selectOption('allow');
  await expect(page.locator('html')).toHaveAttribute('data-cove-motion', 'allow');
  await expect.poll(() => animationState(page)).toMatchObject({ name: 'cove-water-drift', duration: 3.8, iterations: 'infinite' });
  await expect(page.getByRole('button', { name: 'Xem lại chuyển động' })).toBeEnabled();
  const before = await sceneScreenshot(page);
  await page.waitForTimeout(700);
  const after = await sceneScreenshot(page);
  expect(before.equals(after), 'Allowing motion must change rendered scene pixels even with system reduction enabled').toBe(false);
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'The OS browser signal must remain unchanged').toBe(true);

  await preference(page).selectOption('reduce');
  await expect.poll(() => animationState(page)).toMatchObject({ duration: 0.00001, iterations: '1' });
  await expect(page.getByRole('button', { name: 'Xem lại chuyển động' })).toBeDisabled();
  const reducedBefore = await sceneScreenshot(page);
  await page.waitForTimeout(700);
  expect(reducedBefore.equals(await sceneScreenshot(page)), 'Explicit reduction must stop the moving scene').toBe(true);

  await page.reload();
  await expect(preference(page)).toHaveValue('reduce');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(() => preference(page).inputValue()).toBe('reduce');
  await expect.poll(() => animationState(page)).toMatchObject({ duration: 0.00001, iterations: '1' });
  expect(errors).toEqual([]);
});

test('preference persists independently of planner data and remains accessible in the mobile drawer', async ({ page }) => {
  const original = await page.evaluate(() => localStorage.getItem('nhip-planner-v1'));
  expect(original).not.toBeNull();
  await preference(page).selectOption('allow');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cove-motion-preference-v1'))).toBe('allow');
  await page.reload();
  await expect(preference(page)).toHaveValue('allow');
  await expect(page.getByRole('button', { name: 'Xem lại chuyển động' })).toBeEnabled();
  expect(await page.evaluate(() => localStorage.getItem('nhip-planner-v1'))).toBe(original);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await preference(page).focus();
  await expect(preference(page)).toBeFocused();
  await preference(page).selectOption('reduce');
  await expect(page.locator('html')).toHaveAttribute('data-cove-motion', 'reduce');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('nhip-planner-v1'))).toBe(original);
  expect(await page.evaluate(() => localStorage.getItem('cove-motion-preference-v1'))).toBe('reduce');
  await test.info().attach('cove-preference-persistence', { body: JSON.stringify({ savedMode: 'reduce', plannerDataSHA256: createHash('sha256').update(original!).digest('hex') }), contentType: 'application/json' });
});
