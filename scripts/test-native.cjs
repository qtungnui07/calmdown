void (async () => {

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cove-native-test-'));
const output = path.resolve('test-results-native');
fs.mkdirSync(output, { recursive: true });
const today = new Date();
const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const timestamp = new Date().toISOString();
const legacy = { version: 1, tasks: [{ id: 'preserved-task', title: 'Việc được giữ từ Nhịp', details: 'Dữ liệu cũ vẫn còn.', dueDate: dateKey, dueTime: '10:00', priority: 'medium', category: 'Công việc', reminder: 0, completed: false, createdAt: timestamp, completedAt: null }], notes: [{ id: 'preserved-note', title: 'Ghi chú được giữ lại', body: 'Cove không làm mất dữ liệu khi chuyển sang Rust.', color: 'cream', pinned: true, createdAt: timestamp, updatedAt: timestamp }] };
fs.mkdirSync(path.join(root, 'legacy'), { recursive: true });
const originalExport = path.join(root, 'legacy', 'cove-legacy-export.json');
const raw = JSON.stringify(legacy);
fs.writeFileSync(originalExport, raw);

const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => {
    const address = server.address();
    server.close((error) => error ? reject(error) : resolve(address.port));
  });
});

const connect = async (port) => {
  let lastError;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { return await chromium.connectOverCDP(`http://127.0.0.1:${port}`); }
    catch (error) { lastError = error; await new Promise((resolve) => setTimeout(resolve, 150)); }
  }
  throw lastError;
};

const launch = async () => {
  const executable = path.resolve(process.env.COVE_TEST_EXECUTABLE || 'src-tauri/target/release/cove-app.exe');
  assert.ok(fs.existsSync(executable), 'Build the Rust app first.');
  const port = await freePort();
  const child = spawn(executable, ['--remote-debugging-port', String(port)], {
    cwd: path.dirname(executable),
    env: { ...process.env, COVE_TEST_DATA_DIR: root, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port} --remote-debugging-address=127.0.0.1` },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const nativeLog = [];
  child.stdout.on('data', (data) => nativeLog.push(data.toString()));
  child.stderr.on('data', (data) => nativeLog.push(data.toString()));
  return { child, port, nativeLog };
};

const stopInstance = async (current) => {
  if (!current || current.child.exitCode !== null || current.child.signalCode !== null) return;
  await new Promise((resolve, reject) => {
    let timer;
    const finish = () => { clearTimeout(timer); resolve(); };
    // A normal window-close request lets WebView flush its local storage.
    const stop = spawn('taskkill', ['/PID', String(current.child.pid)], { stdio: 'ignore' });
    stop.once('error', reject);
    stop.once('exit', () => {
      if (current.child.exitCode !== null || current.child.signalCode !== null) finish();
      else current.child.once('exit', finish);
    });
    timer = setTimeout(() => {
      const force = spawn('taskkill', ['/PID', String(current.child.pid), '/T', '/F'], { stdio: 'ignore' });
      force.once('exit', finish);
      force.once('error', reject);
    }, 7000);
  });
};

const { cleanTestProfile } = require('./native-test-profile.cjs');

const firstPage = async (current) => {
  const context = current.contexts()[0];
  const existing = context.pages()[0];
  return existing || context.waitForEvent('page', { timeout: 30000 });
};

let instance;
let browser;
const errors = [];
let testError;
try {
  instance = await launch();
  browser = await connect(instance.port);
  const page = await firstPage(browser);
  console.log('Native pages:', await Promise.all(browser.contexts().flatMap((context) => context.pages()).map(async (p) => ({ url: p.url(), title: await p.title() }))));
  await page.setViewportSize({ width: 1440, height: 1600 });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.screenshot({ path: path.join(output, 'native-initial.png') });
  await page.getByRole('heading', { name: 'Tổng quan', exact: true }).waitFor({ timeout: 30000 });
  assert.equal(await page.evaluate(() => window.process), undefined, 'Node must not be exposed to the webview.');
  assert.equal(await page.evaluate(() => typeof window.require), 'undefined');
  assert.equal(await page.evaluate(() => location.hostname), 'tauri.localhost', 'Desktop must load embedded production assets, not the development server.');
  const runtime = await page.evaluate(() => window.coveDesktop.getRuntimeInfo());
  assert.equal(runtime.version, '1.1.0');
  assert.equal(runtime.engine, 'Rust + WebView2');
  assert.equal(await page.locator('.window-titlebar').count(), 1, 'Native window must use integrated titlebar.');
  assert.equal(await page.locator('.window-titlebar').evaluate((element) => element.hasAttribute('data-tauri-drag-region')), true, 'Native titlebar must be draggable.');
  assert.equal(await page.getByRole('button', { name: 'Thu gọn Cove', exact: true }).count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Phóng to cửa sổ', exact: true }).or(page.getByRole('button', { name: 'Khôi phục cửa sổ', exact: true })).count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Đóng Cove', exact: true }).count(), 1);
  const motionPreference = page.getByRole('combobox', { name: 'Chế độ chuyển động', exact: true });
  assert.equal(await motionPreference.inputValue(), 'system');
  await motionPreference.selectOption('allow');
  await page.waitForFunction(() => document.documentElement.dataset.coveMotion === 'allow');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.coveMotion), 'allow');
  assert.equal(await page.evaluate(() => localStorage.getItem('cove-motion-preference-v1')), 'allow');
  await motionPreference.selectOption('reduce');
  await page.waitForFunction(() => document.documentElement.dataset.coveMotion === 'reduce');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.coveMotion), 'reduce');
  await page.getByText('Việc được giữ từ Nhịp', { exact: true }).waitFor();
  await page.locator('.sidebar').getByRole('button', { name: /Thêm việc mới/ }).click();
  await page.getByPlaceholder('Bạn muốn hoàn thành việc gì?').fill('Việc trong app Rust');
  await page.getByRole('button', { name: 'Thêm vào ngày của tôi', exact: true }).click();
  await page.getByText('Việc trong app Rust', { exact: true }).waitFor();
  const savedBeforeClose = await page.evaluate(() => JSON.parse(localStorage.getItem('nhip-planner-v1') || 'null'));
  console.log('Native regression: planner fixture data preserved; no task/note content logged.');
  assert.ok(savedBeforeClose?.tasks?.some((task) => task.title === 'Việc trong app Rust'), 'Task must be in localStorage before closing.');
  await page.locator('.sidebar').getByRole('button', { name: /Ghi chú/ }).click();
  await page.getByText('Ghi chú được giữ lại', { exact: true }).waitFor();
  await page.screenshot({ path: path.join(output, 'desktop.png'), fullPage: true });
  await page.locator('.global-search input').fill('không có ghi chú nào như vậy');
  await page.getByRole('heading', { name: 'Sổ ghi chú', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Chưa thấy ghi chú phù hợp', exact: true }).waitFor();
  await page.locator('.global-search input').fill('');
  await stopInstance(instance);
  // End this test-owned process tree without adding a close command to the app's ACL.
  await browser.close().catch(() => undefined);
  instance = null;
  browser = null;
  assert.equal(fs.readFileSync(originalExport, 'utf8'), raw, 'The import must never change its source data.');

  instance = await launch();
  browser = await connect(instance.port);
  const reopened = await firstPage(browser);
  reopened.on('pageerror', (error) => errors.push(error.message));
  await reopened.setViewportSize({ width: 390, height: 844 });
  await reopened.locator('.mobile-bottom-nav button').filter({ hasText: /Công việc|Việc của tôi/ }).click();
  await reopened.getByRole('heading', { name: 'Việc của tôi', exact: true }).waitFor();
  const savedAfterReopen = await reopened.evaluate(() => JSON.parse(localStorage.getItem('nhip-planner-v1') || 'null'));
  assert.equal(await reopened.evaluate(() => localStorage.getItem('cove-motion-preference-v1')), 'reduce');
  assert.equal(await reopened.evaluate(() => document.documentElement.dataset.coveMotion), 'reduce');
  assert.equal(await reopened.locator('.window-titlebar').count(), 1);
  console.log('Native regression: planner persistence passed; no task/note content logged.');
  await reopened.getByText('Việc trong app Rust', { exact: true }).waitFor();
  await reopened.getByText('Việc được giữ từ Nhịp', { exact: true }).waitFor();
  assert.equal(await reopened.evaluate(() => localStorage.getItem('nhip-planner-v1') !== null), true);
  const overflow = await reopened.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.equal(overflow, 0, 'No horizontal overflow on mobile.');
  await reopened.screenshot({ path: path.join(output, 'mobile.png'), fullPage: true });
  assert.deepEqual(errors, [], 'No native console errors.');
  console.log(JSON.stringify({ runtime, importedTasks: 1, dataPersisted: true, motionPreferencePersisted: true, integratedTitlebar: true, sourcePreserved: true, nodeExposed: false, mobileOverflow: 0, consoleErrors: errors.length }, null, 2));
} catch (error) {
  console.error('Native test failure before cleanup:', error);
  testError = error;
} finally {
  if (browser) await browser.close().catch(() => undefined);
  if (instance) await stopInstance(instance);
  if (instance && instance.nativeLog.length) console.error(instance.nativeLog.join(''));
  cleanTestProfile(root);
}
if (testError) throw testError;
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

