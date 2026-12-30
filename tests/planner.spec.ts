import { test, expect } from '@playwright/test';

const sidebar = (page: import('@playwright/test').Page) => page.locator('.sidebar');
const taskDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('tasks can be created, completed, edited, deleted and persisted', async ({ page }, testInfo) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => pageErrors.push(error));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
  await expect(page.locator('.today-task-list')).toContainText('Hoàn thiện bản trình bày dự án');
  await page.screenshot({ path: testInfo.outputPath('dashboard-desktop.png'), fullPage: true });

  await sidebar(page).getByRole('button', { name: /Thêm việc mới/ }).click();
  await page.getByPlaceholder('Bạn muốn hoàn thành việc gì?').fill('Hoàn thành kế hoạch tuần mới');
  await page.getByPlaceholder('Thêm một chút chi tiết (không bắt buộc)').fill('Ba mục tiêu ưu tiên, không nhiều hơn.');
  await page.locator('input[type="date"]').fill(taskDate());
  await page.locator('input[type="time"]').fill('14:30');
  await page.getByRole('button', { name: 'Quan trọng', exact: true }).click();
  await page.getByRole('button', { name: 'Thêm vào ngày của tôi' }).click();

  await expect(page.locator('.today-task-list')).toContainText('Hoàn thành kế hoạch tuần mới');
  await page.getByRole('button', { name: 'Hoàn thành: Hoàn thành kế hoạch tuần mới' }).click();
  await expect(page.getByRole('status')).toContainText('Một việc đã xong');
  await sidebar(page).getByRole('button', { name: /Đã hoàn thành/ }).click();
  await expect(page.getByText('Hoàn thành kế hoạch tuần mới', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mở lại: Hoàn thành kế hoạch tuần mới' }).click();
  await expect(page.getByRole('status')).toContainText('Đã đưa việc trở lại danh sách');

  await sidebar(page).getByRole('button', { name: /Việc của tôi/ }).click();
  await page.locator('.task-main').filter({ hasText: 'Hoàn thành kế hoạch tuần mới' }).click();
  await page.getByPlaceholder('Bạn muốn hoàn thành việc gì?').fill('Kế hoạch tuần mới — đã chỉnh sửa');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await page.reload();
  await sidebar(page).getByRole('button', { name: /Việc của tôi/ }).click();
  await expect(page.getByText('Kế hoạch tuần mới — đã chỉnh sửa', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Xóa: Kế hoạch tuần mới — đã chỉnh sửa' }).click();
  await page.getByRole('button', { name: 'Xóa', exact: true }).click();
  await expect(page.getByText('Kế hoạch tuần mới — đã chỉnh sửa', { exact: true })).not.toBeVisible();
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(page.getByText('Kế hoạch tuần mới — đã chỉnh sửa', { exact: true })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('notes are searchable, pinnable and saved locally', async ({ page }) => {
  await page.goto('/');
  await sidebar(page).getByRole('button', { name: 'Ghi chú', exact: true }).click();
  await page.getByRole('button', { name: 'Ghi chú mới' }).click();
  await page.getByPlaceholder('Ghi chú này về điều gì?').fill('Chuyến đi Đà Lạt');
  await page.getByPlaceholder('Viết điều bạn đang nghĩ...').fill('Mang áo ấm\nDậy sớm ngắm sương');
  await page.getByRole('button', { name: 'Chọn màu lavender' }).click();
  await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
  await expect(page.getByRole('heading', { name: 'Chuyến đi Đà Lạt' })).toBeVisible();
  await page.getByRole('article').filter({ hasText: 'Chuyến đi Đà Lạt' }).getByRole('button', { name: 'Ghim ghi chú', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bỏ ghim ghi chú', exact: true })).toHaveCount(2);
  const search = page.getByRole('textbox', { name: 'Tìm việc cần làm hoặc ghi chú' });
  await search.fill('không có ghi chú này');
  await expect(page.getByRole('heading', { name: 'Chuyến đi Đà Lạt' })).toHaveCount(0);
  await search.fill('ngam suong');
  await expect(page.getByRole('heading', { name: 'Chuyến đi Đà Lạt' })).toBeVisible();
  await page.reload();
  await sidebar(page).getByRole('button', { name: 'Ghi chú', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sổ ghi chú' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Tìm việc cần làm hoặc ghi chú' }).fill('da lat');
  await expect(page.getByRole('heading', { name: 'Chuyến đi Đà Lạt' })).toBeVisible();
});

test('Cove keeps motion gentle and honors reduced motion preferences', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page).toHaveTitle('Cove — Your day, in one calm place.');
  await expect(page.locator('.brand-name')).toHaveText('cove.');
  await expect(page.locator('.cove-horizon')).toHaveCSS('animation-name', 'cove-sun-float');
  await expect(page.locator('.cove-water g')).toHaveCSS('animation-name', 'cove-water-drift');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(async () => page.locator('.cove-horizon').evaluate((element) => parseFloat(getComputedStyle(element).animationDuration))).toBeLessThanOrEqual(0.00001);
  await expect.poll(async () => page.locator('.view-transition').evaluate((element) => parseFloat(getComputedStyle(element).animationDuration))).toBeLessThanOrEqual(0.00001);
});

test('calendar navigation and mobile creation work without horizontal overflow', async ({ page }, testInfo) => {
  await page.goto('/');
  await sidebar(page).getByRole('button', { name: 'Lịch', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Lịch của tôi' })).toBeVisible();
  await expect(page.locator('.full-calendar-grid .calendar-day')).toHaveCount(42);
  await page.getByRole('button', { name: 'Tháng sau', exact: true }).last().click();
  await expect(page.locator('.calendar-toolbar h2')).toBeVisible();
  await page.getByRole('button', { name: 'Hôm nay', exact: true }).click();
  await expect(page.locator('.calendar-day.selected')).toHaveClass(/is-today/);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Thêm công việc', exact: true }).click();
  await page.getByPlaceholder('Bạn muốn hoàn thành việc gì?').fill('Việc nhỏ trên điện thoại');
  await page.locator('input[type="date"]').fill(taskDate());
  await page.getByRole('button', { name: 'Thêm vào ngày của tôi' }).click();
  await expect(page.locator('.agenda-content')).toContainText('Việc nhỏ trên điện thoại');
  await page.getByRole('button', { name: 'Tổng quan', exact: true }).last().click();
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('dashboard-mobile.png'), fullPage: true });
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasOverflow).toBe(false);
});
